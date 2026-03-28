#!/usr/bin/env bun
/**
 * Production Data Migration Script
 *
 * Migrates data from FastAPI PostgreSQL (old schema) to Bun/Drizzle PostgreSQL (new schema).
 *
 * - Source DB is READ-ONLY (only SELECT queries)
 * - Target DB gets TRUNCATED before migration
 * - Run `drizzle-kit push` on target first to create schema
 *
 * Usage:
 *   SOURCE_DATABASE_URL="postgres://..." \
 *   TARGET_DATABASE_URL="postgres://..." \
 *   bun run scripts/migrate-data.ts
 *
 *   # Dry run (count rows only):
 *   SOURCE_DATABASE_URL="postgres://..." \
 *   TARGET_DATABASE_URL="postgres://..." \
 *   bun run scripts/migrate-data.ts --dry-run
 *
 * Key transformations:
 *   - User IDs: INTEGER -> UUID (mapping preserved in userIdMap)
 *   - Auth: passwords migrated as-is to auth_accounts table (BetterAuth format)
 *   - Enums: text values normalized to match pgEnum values
 */
import postgres from 'postgres'

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------
const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')

const SOURCE_URL = process.env.SOURCE_DATABASE_URL
if (!SOURCE_URL) throw new Error('SOURCE_DATABASE_URL env var is required')

const TARGET_URL = process.env.TARGET_DATABASE_URL ?? process.env.DATABASE_URL
if (!TARGET_URL) throw new Error('TARGET_DATABASE_URL or DATABASE_URL env var is required')

// ---------------------------------------------------------------------------
// Connections
// ---------------------------------------------------------------------------
const src = postgres(SOURCE_URL, { max: 3, idle_timeout: 30, connect_timeout: 15 })
const tgt = postgres(TARGET_URL, { max: 3, idle_timeout: 30, connect_timeout: 15 })

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const stats = { migrated: 0, failed: 0, skipped: 0, tables: [] as string[] }
const failures: { table: string; error: string }[] = []

function log(msg: string) {
  console.log(`[migrate] ${msg}`)
}

function stripAccents(s: string | null | undefined): string | null {
  if (!s) return s as null
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

async function tableExists(sql: ReturnType<typeof postgres>, table: string): Promise<boolean> {
  const r = await sql`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = ${table}
    ) AS ok
  `
  return r[0]?.ok === true
}

async function countRows(sql: ReturnType<typeof postgres>, table: string): Promise<number> {
  const r = await sql.unsafe(`SELECT COUNT(*)::int AS c FROM "${table}"`)
  return r[0]?.c ?? 0
}

function safeJsonb(val: unknown): unknown {
  if (val === null || val === undefined) return null
  if (typeof val === 'object') return JSON.stringify(val)
  if (typeof val === 'string') {
    try {
      JSON.parse(val)
      return val
    } catch {
      return JSON.stringify({ raw: val })
    }
  }
  return JSON.stringify(val)
}

// Map old integer user IDs → new UUIDs
const userIdMap = new Map<number, string>()

// Map old client IDs → new client IDs (handles CNPJ dedup)
const clientIdRemap = new Map<number, number>()

// Set of client IDs skipped due to CNPJ dedup (populated in migrateClients)
let clientSkippedIds = new Set<number>()

// ---------------------------------------------------------------------------
// Truncation (FK-safe order — children first)
// ---------------------------------------------------------------------------
const TABLES_TO_TRUNCATE = [
  'activity_logs', 'dead_letter_queue', 'domain_events', 'system_logs',
  'comments', 'dashboard_routes', 'dashboard_contracts', 'dashboard_waste_types',
  'dashboard_client_locations', 'user_permission_groups', 'permission_group_permissions',
  'sessions', 'auth_accounts', 'verification',
  'account_attachments', 'accounts', 'installments',
  'transaction_attachments', 'transactions',
  'account_categories', 'cost_centers', 'bank_accounts', 'payment_methods',
  'incident_attachments', 'incidents',
  'measurement_attachments', 'measurements',
  'contract_attachments', 'contracts',
  'supplier_contract_attachments', 'supplier_attachments',
  'supplier_contracts', 'supplier_extra_contacts', 'suppliers',
  'client_attachments', 'client_extra_contacts', 'clients',
  'operations',
  'vehicle_attachments', 'vehicles',
  'driver_attachments', 'drivers',
  'implement_attachments', 'implements',
  'supply_attachments', 'supplies',
  'users',
  'permission_group_permissions', 'user_permission_groups',
  'permission_groups', 'permissions',
]

async function truncateTarget() {
  log('Truncating target tables...')
  // Use TRUNCATE CASCADE on all tables at once for speed
  const existing: string[] = []
  for (const t of TABLES_TO_TRUNCATE) {
    if (await tableExists(tgt, t)) existing.push(t)
  }
  if (existing.length > 0) {
    const list = existing.map((t) => `"${t}"`).join(', ')
    await tgt.unsafe(`TRUNCATE TABLE ${list} CASCADE`)
  }
  log(`  Truncated ${existing.length} tables`)
}

// ---------------------------------------------------------------------------
// Generic batch insert helper
// ---------------------------------------------------------------------------
async function batchInsert(
  table: string,
  rows: Record<string, unknown>[],
  batchSize = 200,
): Promise<number> {
  if (rows.length === 0) return 0
  const cols = Object.keys(rows[0])
  let inserted = 0
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize)
    const placeholders = batch
      .map((_, bi) => {
        const offset = bi * cols.length
        return `(${cols.map((_, ci) => `$${offset + ci + 1}`).join(', ')})`
      })
      .join(', ')
    const values = batch.flatMap((row) => cols.map((c) => row[c] ?? null))
    const colList = cols.map((c) => `"${c}"`).join(', ')
    await tgt.unsafe(`INSERT INTO "${table}" (${colList}) VALUES ${placeholders}`, values)
    inserted += batch.length
  }
  return inserted
}

// ---------------------------------------------------------------------------
// Migration functions per table/group
// ---------------------------------------------------------------------------

async function migratePermissions() {
  log('Migrating permissions...')
  const rows = await src`SELECT * FROM permissions ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped = rows.map((r: any) => ({
    id: r.id, code: r.code, name: r.name ?? r.code, module: r.module, description: r.description ?? null,
  }))
  const n = await batchInsert('permissions', mapped)
  log(`  permissions: ${n} rows`)
  stats.tables.push('permissions')
}

async function migratePermissionGroups() {
  log('Migrating permission_groups...')
  const rows = await src`SELECT * FROM permission_groups ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped = rows.map((r: any) => ({
    id: r.id, name: r.name, description: r.description ?? null, active: true,
  }))
  const n = await batchInsert('permission_groups', mapped)
  log(`  permission_groups: ${n} rows`)
  stats.tables.push('permission_groups')
}

async function migratePermissionGroupPermissions() {
  log('Migrating permission_group_permissions...')
  const rows = await src`SELECT permission_group_id, permission_id FROM permission_group_permissions`
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped = rows.map((r: any) => ({
    permission_group_id: r.permission_group_id,
    permission_id: r.permission_id,
  }))
  const n = await batchInsert('permission_group_permissions', mapped)
  log(`  permission_group_permissions: ${n} rows`)
  stats.tables.push('permission_group_permissions')
}

async function migrateClients() {
  log('Migrating clients...')
  // Order by id DESC so that the latest (active) row wins in dedup
  const rows = await src`SELECT * FROM clients ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validStatuses = ['Ativo', 'Inativo']

  // Deduplicate by CNPJ: prefer 'Ativo' status, then latest id
  const cnpjSeen = new Map<string, any>() // cnpj → best row
  let dupeCount = 0
  for (const r of rows as any[]) {
    const cnpj = r.cnpj?.trim() || null
    if (cnpj && cnpjSeen.has(cnpj)) {
      const existing = cnpjSeen.get(cnpj)
      // Prefer Ativo over Inativo; if same status, prefer latest id
      if (r.status === 'Ativo' && existing.status !== 'Ativo') {
        clientIdRemap.set(existing.id, r.id)
        cnpjSeen.set(cnpj, r)
      } else {
        clientIdRemap.set(r.id, existing.id)
      }
      dupeCount++
    } else if (cnpj) {
      cnpjSeen.set(cnpj, r)
    }
  }
  if (dupeCount > 0) log(`  Deduplicated ${dupeCount} duplicate CNPJs`)

  // Build set of IDs to skip (remapped to another client)
  clientSkippedIds = new Set(clientIdRemap.keys())

  const mapped = (rows as any[])
    .filter((r) => !clientSkippedIds.has(r.id))
    .map((r: any) => ({
      id: r.id,
      razao_social: r.razao_social ?? null,
      cnpj: r.cnpj?.trim() || null,
      inscricao_estadual: r.inscricao_estadual ?? null,
      endereco: r.endereco ?? null,
      numero: r.numero ?? null,
      bairro: r.bairro ?? null,
      cidade: r.cidade ?? null,
      estado: r.estado ?? null,
      cep: r.cep ?? null,
      email: r.email ?? null,
      telefone: r.telefone ?? null,
      observacoes: r.observacoes ?? null,
      status: validStatuses.includes(r.status) ? r.status : 'Ativo',
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    }))
  const n = await batchInsert('clients', mapped)
  log(`  clients: ${n} rows`)
  stats.tables.push('clients')
}

async function migrateClientExtraContacts() {
  log('Migrating client_extra_contacts...')
  if (!(await tableExists(src, 'client_extra_contacts'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM client_extra_contacts ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validTypes = ['phone', 'email', 'whatsapp']
  const mapped = rows
    .filter((r: any) => !clientSkippedIds.has(r.client_id))
    .map((r: any) => ({
      id: r.id,
      client_id: clientIdRemap.get(r.client_id) ?? r.client_id,
      contact_type: validTypes.includes(r.contact_type) ? r.contact_type : 'phone',
      value: r.value,
    }))
  const n = await batchInsert('client_extra_contacts', mapped)
  log(`  client_extra_contacts: ${n} rows`)
  stats.tables.push('client_extra_contacts')
}

async function migrateAttachments(srcTable: string, tgtTable: string, fkCol: string) {
  log(`Migrating ${tgtTable}...`)
  if (!(await tableExists(src, srcTable))) { log('  (not in source)'); return }
  const rows = await src.unsafe(`SELECT * FROM "${srcTable}" ORDER BY id`)
  if (rows.length === 0) { log('  (empty)'); return }
  // Filter out attachments belonging to deduped clients
  const isClientAttachment = fkCol === 'client_id'
  const filtered = isClientAttachment
    ? rows.filter((r: any) => !clientSkippedIds.has(r[fkCol]))
    : rows
  const mapped = filtered.map((r: any) => {
    let fkValue = r[fkCol] ?? r.fornecedor_id ?? null
    if (isClientAttachment) fkValue = clientIdRemap.get(fkValue) ?? fkValue
    return {
      id: r.id,
      [fkCol]: fkValue,
      filename: r.filename,
      original_filename: r.original_filename ?? r.filename,
      file_path: r.file_path,
      file_size: r.file_size ?? null,
      content_type: r.content_type ?? null,
      uploaded_at: r.uploaded_at ?? new Date(),
    }
  })
  const n = await batchInsert(tgtTable, mapped)
  log(`  ${tgtTable}: ${n} rows`)
  stats.tables.push(tgtTable)
}

async function migrateDrivers() {
  log('Migrating drivers...')
  const rows = await src`SELECT * FROM drivers ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validLaudo = ['Aprovado', 'Reprovado', 'Pendente']
  const validStatus = ['Ativo', 'Inativo']
  const mapped = rows.map((r: any) => {
    let laudo: string | null = r.laudo_toxicologico ?? null
    if (laudo) {
      laudo = stripAccents(laudo)
      if (!validLaudo.includes(laudo!)) laudo = 'Pendente'
    }
    let status = stripAccents(r.status ?? 'Ativo') ?? 'Ativo'
    if (!validStatus.includes(status)) status = 'Ativo'
    return {
      id: r.id,
      nome: r.nome,
      cpf: r.cpf ?? null,
      email: r.email ?? null,
      password: r.hashed_password ?? r.password ?? null,
      telefone: r.telefone ?? null,
      rua: r.rua ?? null,
      numero: r.numero ?? null,
      cidade: r.cidade ?? null,
      estado: r.estado ?? null,
      cep: r.cep ?? null,
      cnh: r.cnh ?? null,
      num_cnh: r.num_cnh ?? r.numcnh ?? null,
      vencimento_cnh: r.vencimento_cnh ?? null,
      laudo_toxicologico: laudo,
      vencimento_laudo: r.vencimento_laudo ?? null,
      mopp: r.mopp ?? null,
      vencimento_mopp: r.vencimento_mopp ?? null,
      observacoes: r.observacoes ?? null,
      status,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    }
  })
  const n = await batchInsert('drivers', mapped)
  log(`  drivers: ${n} rows`)
  stats.tables.push('drivers')
}

async function migrateVehicles() {
  log('Migrating vehicles...')
  const rows = await src`SELECT * FROM vehicles ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validIpva = ['Pago', 'Pendente', 'Isento', 'Parcelado']
  const validAntt = ['Pago', 'Pendente', 'Isento', 'Parcelado']
  const validTacografo = ['Pago', 'Pendente', 'Isento', 'Parcelado']
  const validStatus = ['Ativo', 'Inativo']
  const mapped = rows.map((r: any) => {
    let statusIpva = stripAccents(r.status_ipva ?? 'Pendente') ?? 'Pendente'
    if (!validIpva.includes(statusIpva)) statusIpva = 'Pendente'
    let statusAntt = r.status_antt ? stripAccents(r.status_antt) : null
    if (statusAntt && !validAntt.includes(statusAntt)) statusAntt = 'Pendente'
    let statusTacografo = r.status_tacografo ? stripAccents(r.status_tacografo) : null
    if (statusTacografo && !validTacografo.includes(statusTacografo)) statusTacografo = 'Pendente'
    let status = stripAccents(r.status ?? 'Ativo') ?? 'Ativo'
    if (!validStatus.includes(status)) status = 'Ativo'
    return {
      id: r.id,
      tipo: r.marca || 'Caminhão',
      categoria: 'Pesado',
      montadora: r.montadora ?? null,
      modelo: r.modelo || 'N/A',
      ano: r.ano ?? null,
      ano_modelo: null,
      placa: r.placa,
      chassi: r.chassi || `CHASSI-${r.id}`,
      renavam: r.renavam ?? null,
      status_ipva: statusIpva,
      status_antt: statusAntt,
      status_tacografo: statusTacografo,
      data_vencimento_ipva: r.data_vencimento ?? null,
      data_vencimento_antt: r.data_vencimento2 ?? null,
      data_vencimento_tacografo: r.data_vencimento3 ?? null,
      observacoes: r.observacoes ?? null,
      deleted_at: null,
      status,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    }
  })
  const n = await batchInsert('vehicles', mapped)
  log(`  vehicles: ${n} rows`)
  stats.tables.push('vehicles')
}

async function migrateImplements() {
  log('Migrating implements...')
  const rows = await src`SELECT * FROM implements ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validIpva = ['Pago', 'Pendente', 'Isento', 'Parcelado']
  const validAntt = ['Pago', 'Pendente', 'Isento', 'Parcelado']
  const mapped = rows.map((r: any) => {
    let statusIpva = stripAccents(r.status_ipva ?? 'Pendente') ?? 'Pendente'
    if (!validIpva.includes(statusIpva)) statusIpva = 'Pendente'
    let statusAntt = stripAccents(r.status_antt ?? 'Pendente') ?? 'Pendente'
    if (!validAntt.includes(statusAntt)) statusAntt = 'Pendente'
    return {
      id: r.id,
      modelo: r.modelo ?? null,
      montadora: r.montadora ?? null,
      tipo: r.tipo ?? null,
      placa: r.placa ?? null,
      chassi: r.chassi ?? null,
      renavam: r.renavam ?? null,
      ano: r.ano ?? null,
      status_ipva: statusIpva,
      status_antt: statusAntt,
      data_vencimento_ipva: r.data_vencimento ?? null,
      data_vencimento_antt: r.data_vencimento2 ?? null,
      veiculo_id: r.veiculo_id ?? null,
      observacoes: r.observacoes ?? null,
      status: r.status ?? 'Ativo',
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    }
  })
  const n = await batchInsert('implements', mapped)
  log(`  implements: ${n} rows`)
  stats.tables.push('implements')
}

async function migrateSupplies() {
  log('Migrating supplies...')
  const rows = await src`SELECT * FROM supplies ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validStatus = ['Ativo', 'Inativo']
  const mapped = rows.map((r: any) => {
    let status = stripAccents(r.status ?? 'Ativo') ?? 'Ativo'
    if (!validStatus.includes(status)) status = 'Ativo'
    return {
      id: r.id,
      fornecedor: r.fornecedor ?? null,
      data_hora: r.data_hora ?? null,
      placa: r.placa ?? null,
      motorista: r.motorista ?? null,
      km: r.km ?? null,
      cliente: r.cliente ?? null,
      cost_center_id: r.cost_center_id ?? null,
      anexos: r.anexos ?? null,
      observacoes: r.observacoes ?? null,
      status,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    }
  })
  const n = await batchInsert('supplies', mapped)
  log(`  supplies: ${n} rows`)
  stats.tables.push('supplies')
}

async function migrateSuppliers() {
  log('Migrating suppliers (from fornecedores)...')
  if (!(await tableExists(src, 'fornecedores'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM fornecedores ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validTipoPessoa = ['Juridica', 'Fisica']
  const validTipoConta = ['Corrente', 'Poupanca']
  const mapped = rows.map((r: any) => {
    let tipoPessoa = stripAccents(r.tipo_pessoa ?? 'Juridica') ?? 'Juridica'
    if (!validTipoPessoa.includes(tipoPessoa)) tipoPessoa = 'Juridica'
    let tipoConta = stripAccents(r.tipo_conta ?? 'Corrente') ?? 'Corrente'
    if (!validTipoConta.includes(tipoConta)) tipoConta = 'Corrente'
    return {
      id: r.id,
      razao_social: r.razao_social,
      nome_fantasia: r.nome_fantasia ?? null,
      documento: r.documento ?? null,
      tipo_pessoa: tipoPessoa,
      inscricao_estadual: r.inscricao_estadual ?? null,
      inscricao_municipal: r.inscricao_municipal ?? null,
      email: r.email ?? null,
      telefone: r.telefone ?? null,
      celular: r.celular ?? null,
      contato_responsavel: r.contato_responsavel ?? null,
      endereco: r.endereco ?? null,
      numero: r.numero ?? null,
      complemento: r.complemento ?? null,
      bairro: r.bairro ?? null,
      cidade: r.cidade ?? null,
      estado: r.estado ?? null,
      cep: r.cep ?? null,
      banco: r.banco ?? null,
      agencia: r.agencia ?? null,
      conta: r.conta ?? null,
      tipo_conta: tipoConta,
      pix: r.pix ?? null,
      categoria: r.categoria ?? null,
      observacoes: r.observacoes ?? null,
      status: r.status ?? 'Ativo',
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    }
  })
  const n = await batchInsert('suppliers', mapped)
  log(`  suppliers: ${n} rows`)
  stats.tables.push('suppliers')
}

async function migrateSupplierExtraContacts() {
  log('Migrating supplier_extra_contacts (from fornecedor_extra_contacts)...')
  if (!(await tableExists(src, 'fornecedor_extra_contacts'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM fornecedor_extra_contacts ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validTypes = ['phone', 'email', 'whatsapp']
  const mapped = rows.map((r: any) => ({
    id: r.id,
    supplier_id: r.fornecedor_id,
    contact_type: validTypes.includes(r.contact_type) ? r.contact_type : 'phone',
    value: r.value,
  }))
  const n = await batchInsert('supplier_extra_contacts', mapped)
  log(`  supplier_extra_contacts: ${n} rows`)
  stats.tables.push('supplier_extra_contacts')
}

async function migrateSupplierAttachments() {
  log('Migrating supplier_attachments (from fornecedor_attachments)...')
  if (!(await tableExists(src, 'fornecedor_attachments'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM fornecedor_attachments ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped = rows.map((r: any) => ({
    id: r.id,
    supplier_id: r.fornecedor_id,
    filename: r.filename,
    original_filename: r.original_filename ?? r.filename,
    file_path: r.file_path,
    file_size: r.file_size ?? null,
    content_type: r.content_type ?? null,
    uploaded_at: r.uploaded_at ?? new Date(),
  }))
  const n = await batchInsert('supplier_attachments', mapped)
  log(`  supplier_attachments: ${n} rows`)
  stats.tables.push('supplier_attachments')
}

async function migrateSupplierContracts() {
  log('Migrating supplier_contracts (from fornecedor_contracts)...')
  if (!(await tableExists(src, 'fornecedor_contracts'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM fornecedor_contracts ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validStatus = ['Ativo', 'Inativo', 'Suspenso', 'Encerrado']
  const mapped = rows.map((r: any) => ({
    id: r.id,
    supplier_id: r.fornecedor_id,
    title: r.title,
    description: r.description ?? null,
    contract_value: r.contract_value ?? null,
    start_date: r.start_date,
    end_date: r.end_date,
    status: validStatus.includes(r.status) ? r.status : 'Ativo',
    observations: r.observations ?? null,
    created_at: r.created_at ?? new Date(),
    updated_at: r.updated_at ?? new Date(),
  }))
  const n = await batchInsert('supplier_contracts', mapped)
  log(`  supplier_contracts: ${n} rows`)
  stats.tables.push('supplier_contracts')
}

async function migrateSupplierContractAttachments() {
  log('Migrating supplier_contract_attachments (from fornecedor_contract_attachments)...')
  if (!(await tableExists(src, 'fornecedor_contract_attachments'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM fornecedor_contract_attachments ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped = rows.map((r: any) => ({
    id: r.id,
    contract_id: r.contract_id,
    filename: r.filename,
    original_filename: r.original_filename ?? r.filename,
    file_path: r.file_path,
    file_size: r.file_size ?? null,
    content_type: r.content_type ?? null,
    uploaded_at: r.uploaded_at ?? new Date(),
  }))
  const n = await batchInsert('supplier_contract_attachments', mapped)
  log(`  supplier_contract_attachments: ${n} rows`)
  stats.tables.push('supplier_contract_attachments')
}

async function migrateAccountCategories() {
  log('Migrating account_categories...')
  if (!(await tableExists(src, 'account_categories'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM account_categories ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped = rows.map((r: any) => ({
    id: r.id,
    name: r.name,
    description: r.description ?? null,
    is_active: r.is_active ?? true,
    color: r.color ?? null,
    created_at: r.created_at ?? new Date(),
    updated_at: r.updated_at ?? new Date(),
  }))
  const n = await batchInsert('account_categories', mapped)
  log(`  account_categories: ${n} rows`)
  stats.tables.push('account_categories')
}

async function migrateCostCenters() {
  log('Migrating cost_centers...')
  if (!(await tableExists(src, 'cost_centers'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM cost_centers ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped = rows.map((r: any) => ({
    id: r.id,
    code: r.code ?? `CC-${r.id}`,
    name: r.name,
    description: r.description ?? null,
    is_active: r.is_active ?? true,
    budget: r.budget ?? null,
    manager: r.manager ?? null,
    created_at: r.created_at ?? new Date(),
    updated_at: r.updated_at ?? new Date(),
  }))
  const n = await batchInsert('cost_centers', mapped)
  log(`  cost_centers: ${n} rows`)
  stats.tables.push('cost_centers')
}

async function migratePaymentMethods() {
  log('Migrating payment_methods...')
  if (!(await tableExists(src, 'payment_methods'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM payment_methods ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped = rows.map((r: any) => ({
    id: r.id,
    name: r.name,
    description: r.description ?? null,
    is_active: r.is_active ?? true,
    created_at: r.created_at ?? new Date(),
    updated_at: r.updated_at ?? new Date(),
  }))
  const n = await batchInsert('payment_methods', mapped)
  log(`  payment_methods: ${n} rows`)
  stats.tables.push('payment_methods')
}

async function migrateBankAccounts() {
  log('Migrating bank_accounts (from contas_bancarias)...')
  const srcTable = (await tableExists(src, 'contas_bancarias')) ? 'contas_bancarias' : 'bank_accounts'
  if (!(await tableExists(src, srcTable))) { log('  (not in source)'); return }
  const rows = await src.unsafe(`SELECT * FROM "${srcTable}" ORDER BY id`)
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped = rows.map((r: any) => ({
    id: r.id,
    bank_name: r.bank_name,
    bank_image: r.bank_image ?? null,
    account_number: r.account_number ?? null,
    agency: r.agency ?? null,
    account_type: r.account_type ?? null,
    is_active: r.is_active ?? true,
    created_at: r.created_at ?? new Date(),
    updated_at: r.updated_at ?? new Date(),
  }))
  const n = await batchInsert('bank_accounts', mapped)
  log(`  bank_accounts: ${n} rows`)
  stats.tables.push('bank_accounts')
}

// ---------------------------------------------------------------------------
// Wave 2: Users + Auth (Integer ID → UUID)
// ---------------------------------------------------------------------------
async function migrateUsers() {
  log('Migrating users (Integer ID → UUID)...')
  const rows = await src`SELECT * FROM users ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }

  const userRows: Record<string, unknown>[] = []
  const authRows: Record<string, unknown>[] = []

  for (const r of rows as any[]) {
    const uuid = crypto.randomUUID()
    userIdMap.set(r.id, uuid)

    userRows.push({
      id: uuid,
      name: r.name ?? r.email,
      email: r.email,
      email_verified: true,
      image: r.image ?? null,
      contato: r.contato ?? null,
      status: r.status ?? 'Ativo',
      role: r.role ?? 'user',
      reset_password_token: null,
      reset_password_expires: null,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    })

    authRows.push({
      id: crypto.randomUUID(),
      account_id: uuid,
      provider_id: 'credential',
      user_id: uuid,
      password: r.hashed_password ?? r.password ?? null,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    })
  }

  const nu = await batchInsert('users', userRows)
  const na = await batchInsert('auth_accounts', authRows)
  log(`  users: ${nu} rows, auth_accounts: ${na} rows`)
  log(`  User ID mapping: ${userIdMap.size} entries`)
  stats.tables.push('users', 'auth_accounts')
}

async function migrateUserPermissionGroups() {
  log('Migrating user_permission_groups (remap user_id)...')
  const rows = await src`SELECT * FROM user_permission_groups ORDER BY user_id, permission_group_id`
  if (rows.length === 0) { log('  (empty)'); return }
  const mapped: Record<string, unknown>[] = []
  let skipped = 0
  for (const r of rows as any[]) {
    const newUserId = userIdMap.get(r.user_id)
    if (!newUserId) { skipped++; continue }
    mapped.push({
      user_id: newUserId,
      permission_group_id: r.permission_group_id,
    })
  }
  const n = await batchInsert('user_permission_groups', mapped)
  log(`  user_permission_groups: ${n} rows (skipped ${skipped} orphans)`)
  stats.tables.push('user_permission_groups')
}

// ---------------------------------------------------------------------------
// Wave 3: Tables with user FK
// ---------------------------------------------------------------------------
function remapUserId(oldId: number | null | undefined): string | null {
  if (oldId === null || oldId === undefined) return null
  return userIdMap.get(oldId) ?? null
}

async function migrateContracts() {
  log('Migrating contracts...')
  const rows = await src`SELECT * FROM contracts ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validStatus = ['Ativo', 'Inativo', 'Suspenso', 'Encerrado', 'Vencido']
  let skipped = 0
  const mapped: Record<string, unknown>[] = []
  for (const r of rows as any[]) {
    const userId = remapUserId(r.user_id)
    if (!userId) { skipped++; continue }
    let status = r.status ?? 'Ativo'
    if (!validStatus.includes(status)) status = 'Ativo'
    mapped.push({
      id: r.id,
      contract_number: r.contract_number ?? null,
      title: r.title,
      description: r.description ?? null,
      contract_type: r.contract_type ?? null,
      client_id: clientIdRemap.get(r.client_id) ?? r.client_id,
      contract_value: r.contract_value ?? null,
      monthly_value: r.monthly_value ?? null,
      unit_type: r.unit_type ?? null,
      total_quantity: r.total_quantity ?? null,
      consumed_quantity: r.consumed_quantity ?? '0',
      unit_price: r.unit_price ?? null,
      price_per_ton: r.price_per_ton ?? null,
      iss_rate: r.iss_rate ?? '5.00',
      ir_rate: r.ir_rate ?? '1.50',
      local_coleta: r.local_coleta ?? null,
      valor_disposicao: r.valor_disposicao ?? null,
      valor_cobrado: r.valor_cobrado ?? null,
      valor_viagem: r.valor_viagem ?? null,
      valor_km_rodado: r.valor_km_rodado ?? null,
      aliquota: r.aliquota ?? null,
      start_date: r.start_date,
      end_date: r.end_date,
      signing_date: r.signing_date ?? null,
      status,
      progress_percentage: r.progress_percentage ?? 0,
      payment_terms: r.payment_terms ?? null,
      delivery_terms: r.delivery_terms ?? null,
      billing_frequency: r.billing_frequency ?? null,
      observations: r.observations ?? null,
      contract_conditions: r.contract_conditions ?? null,
      renewal_terms: r.renewal_terms ?? null,
      notification_count: r.notification_count ?? 0,
      alert_days_before_expiry: r.alert_days_before_expiry ?? 30,
      auto_renewal: r.auto_renewal ?? false,
      renewal_period_months: r.renewal_period_months ?? null,
      user_id: userId,
      version: 1,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    })
  }
  const n = await batchInsert('contracts', mapped)
  log(`  contracts: ${n} rows (skipped ${skipped} orphans)`)
  stats.tables.push('contracts')
}

async function migrateMeasurements() {
  log('Migrating measurements...')
  const rows = await src`SELECT * FROM measurements ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validStatus = ['Em Aberto', 'Aprovado', 'Rejeitado', 'Finalizado']
  let skipped = 0
  const mapped: Record<string, unknown>[] = []
  for (const r of rows as any[]) {
    const userId = remapUserId(r.user_id)
    if (!userId) { skipped++; continue }
    let status = r.status ?? 'Em Aberto'
    if (!validStatus.includes(status)) status = 'Em Aberto'
    mapped.push({
      id: r.id,
      client: r.client,
      contract_date: r.contract_date,
      time: r.time ?? null,
      ticket: r.ticket ?? null,
      net_weight: r.net_weight ?? null,
      final_disposition: r.final_disposition ?? null,
      amount_to_pay: r.amount_to_pay,
      aliquot: r.aliquot,
      iss: r.iss,
      ir: r.ir,
      driver: r.driver,
      driver_id: r.driver_id ?? null,
      tipo_medicao: r.tipo_medicao ?? null,
      plate: r.plate,
      km_inicial: r.km_inicial ?? null,
      km_final: r.km_final ?? null,
      custo_viagem: r.custo_viagem ?? null,
      price_per_ton: r.price_per_ton ?? null,
      iss_rate: r.iss_rate ?? null,
      ir_rate: r.ir_rate ?? null,
      contract_id: r.contract_id ?? null,
      observations: r.observations ?? null,
      status,
      user_id: userId,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    })
  }
  const n = await batchInsert('measurements', mapped)
  log(`  measurements: ${n} rows (skipped ${skipped} orphans)`)
  stats.tables.push('measurements')
}

async function migrateAccounts() {
  log('Migrating accounts...')
  if (!(await tableExists(src, 'accounts'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM accounts ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validType = ['pagar', 'receber']
  const validStatus = ['Pendente', 'Pago', 'Vencido', 'Cancelado']
  let skipped = 0
  const mapped: Record<string, unknown>[] = []
  for (const r of rows as any[]) {
    const userId = remapUserId(r.user_id)
    if (!userId) { skipped++; continue }
    let accType = r.account_type ?? 'pagar'
    if (!validType.includes(accType)) accType = 'pagar'
    let status = r.status ?? 'Pendente'
    if (!validStatus.includes(status)) status = 'Pendente'
    mapped.push({
      id: r.id,
      transaction_type: r.transaction_type ?? '',
      responsible: r.responsible ?? '',
      value: r.value ?? '0',
      due_date: r.due_date,
      provider: r.provider ?? '',
      account_type: accType,
      status,
      payment_date: r.payment_date ?? null,
      payment_account: r.payment_account ?? null,
      interest: r.interest ?? '0',
      fine: r.fine ?? '0',
      discount: r.discount ?? '0',
      amount_paid: r.amount_paid ?? null,
      description: r.description ?? null,
      payment_method: r.payment_method ?? null,
      reference_number: r.reference_number ?? null,
      category: r.category ?? null,
      cost_center: r.cost_center ?? null,
      installments: r.installments ?? null,
      user_id: userId,
      paid_at: r.paid_at ?? null,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    })
  }
  const n = await batchInsert('accounts', mapped)
  log(`  accounts: ${n} rows (skipped ${skipped} orphans)`)
  stats.tables.push('accounts')
}

async function migrateTransactions() {
  log('Migrating transactions...')
  if (!(await tableExists(src, 'transactions'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM transactions ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validType = ['ENTRADA', 'SAIDA']
  let skipped = 0
  const mapped: Record<string, unknown>[] = []
  for (const r of rows as any[]) {
    const userId = remapUserId(r.user_id)
    if (!userId) { skipped++; continue }
    let txType = r.transaction_type ?? 'ENTRADA'
    if (!validType.includes(txType)) txType = 'ENTRADA'
    mapped.push({
      id: r.id,
      transaction_type: txType,
      category: r.category ?? '',
      amount: r.amount ?? '0',
      percentage: r.percentage ?? '0',
      description: r.description ?? null,
      transaction_date: r.transaction_date ?? new Date(),
      payment_method_id: r.payment_method_id ?? null,
      bank_account_id: r.bank_account_id ?? null,
      cost_center_id: r.cost_center_id ?? null,
      is_installment: r.is_installment ?? false,
      is_recurring: r.is_recurring ?? false,
      recurrence_months: r.recurrence_months ?? null,
      status: r.status ?? 'Em Aberto',
      user_id: userId,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    })
  }
  const n = await batchInsert('transactions', mapped)
  log(`  transactions: ${n} rows (skipped ${skipped} orphans)`)
  stats.tables.push('transactions')
}

async function migrateInstallments() {
  log('Migrating installments...')
  if (!(await tableExists(src, 'installments'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM installments ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validStatus = ['Em Aberto', 'Paga', 'Vencida', 'Cancelada']
  const mapped = rows.map((r: any) => {
    let status = r.status ?? 'Em Aberto'
    if (!validStatus.includes(status)) status = 'Em Aberto'
    return {
      id: r.id,
      transaction_id: r.transaction_id,
      installment_number: r.installment_number,
      amount: r.amount,
      due_date: r.due_date,
      status,
      paid_at: r.paid_at ?? null,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    }
  })
  const n = await batchInsert('installments', mapped)
  log(`  installments: ${n} rows`)
  stats.tables.push('installments')
}

async function migrateIncidents() {
  log('Migrating incidents...')
  const rows = await src`SELECT * FROM incidents ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validStatus = ['Pendente', 'Em andamento', 'Concluida', 'Nao resolvida']
  let skipped = 0
  const mapped: Record<string, unknown>[] = []
  for (const r of rows as any[]) {
    const userId = remapUserId(r.user_id)
    if (!userId) { skipped++; continue }
    let status = stripAccents(r.status ?? 'Pendente') ?? 'Pendente'
    if (!validStatus.includes(status)) status = 'Pendente'
    mapped.push({
      id: r.id,
      incident_type: r.incident_type,
      custom_incident_type: r.custom_incident_type ?? null,
      driver: r.driver,
      location: r.location,
      cidade: r.cidade ?? null,
      cep: r.cep ?? null,
      estado: r.estado ?? null,
      date: r.date,
      time: r.time,
      status,
      description: r.description ?? null,
      value: r.value ?? null,
      user_id: userId,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    })
  }
  const n = await batchInsert('incidents', mapped)
  log(`  incidents: ${n} rows (skipped ${skipped} orphans)`)
  stats.tables.push('incidents')
}

async function migrateSystemLogs() {
  log('Migrating system_logs...')
  if (!(await tableExists(src, 'system_logs'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM system_logs ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  let skipped = 0
  const mapped: Record<string, unknown>[] = []
  for (const r of rows as any[]) {
    const userId = remapUserId(r.user_id)
    if (!userId) { skipped++; continue }
    mapped.push({
      id: r.id,
      user_id: userId,
      action: r.action,
      module: r.module,
      description: r.description ?? null,
      ip_address: r.ip_address ?? null,
      user_agent: r.user_agent ?? null,
      entity_type: r.entity_type ?? null,
      entity_id: r.entity_id ?? null,
      old_values: safeJsonb(r.old_values),
      new_values: safeJsonb(r.new_values),
      created_at: r.created_at ?? new Date(),
    })
  }
  const n = await batchInsert('system_logs', mapped)
  log(`  system_logs: ${n} rows (skipped ${skipped} orphans)`)
  stats.tables.push('system_logs')
}

async function migrateComments() {
  log('Migrating comments...')
  if (!(await tableExists(src, 'comments'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM comments ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  let skipped = 0
  const mapped: Record<string, unknown>[] = []
  for (const r of rows as any[]) {
    const userId = remapUserId(r.user_id)
    if (!userId) { skipped++; continue }
    mapped.push({
      id: r.id,
      text: r.text,
      implement_id: r.implement_id ?? null,
      vehicle_id: r.vehicle_id ?? null,
      driver_id: r.driver_id ?? null,
      supply_id: r.supply_id ?? null,
      user_id: userId,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    })
  }
  const n = await batchInsert('comments', mapped)
  log(`  comments: ${n} rows (skipped ${skipped} orphans)`)
  stats.tables.push('comments')
}

async function migrateDashboardTable(
  table: string,
  extraCols: (r: any, userId: string) => Record<string, unknown>,
) {
  log(`Migrating ${table}...`)
  if (!(await tableExists(src, table))) { log('  (not in source)'); return }
  const rows = await src.unsafe(`SELECT * FROM "${table}" ORDER BY id`)
  if (rows.length === 0) { log('  (empty)'); return }
  let skipped = 0
  const mapped: Record<string, unknown>[] = []
  for (const r of rows as any[]) {
    const userId = remapUserId(r.user_id)
    if (!userId) { skipped++; continue }
    mapped.push({
      id: r.id,
      ...extraCols(r, userId),
      user_id: userId,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    })
  }
  const n = await batchInsert(table, mapped)
  log(`  ${table}: ${n} rows (skipped ${skipped} orphans)`)
  stats.tables.push(table)
}

async function migrateOperations() {
  log('Migrating operations...')
  if (!(await tableExists(src, 'operations'))) { log('  (not in source)'); return }
  const rows = await src`SELECT * FROM operations ORDER BY id`
  if (rows.length === 0) { log('  (empty)'); return }
  const validStatus = ['Planejada', 'Em Andamento', 'Concluída', 'Cancelada']
  const mapped = rows.map((r: any) => {
    let status = r.status ?? 'Planejada'
    if (!validStatus.includes(status)) status = 'Planejada'
    return {
      id: r.id,
      title: r.title,
      description: r.description ?? null,
      status,
      planned_date: r.planned_date,
      started_at: r.started_at ?? null,
      completed_at: r.completed_at ?? null,
      cancelled_at: r.cancelled_at ?? null,
      driver_id: r.driver_id ?? null,
      vehicle_id: r.vehicle_id ?? null,
      client_id: r.client_id ?? null,
      contract_id: r.contract_id ?? null,
      route: r.route ?? null,
      origin: r.origin ?? null,
      destination: r.destination ?? null,
      notes: r.notes ?? null,
      cancellation_reason: r.cancellation_reason ?? null,
      created_at: r.created_at ?? new Date(),
      updated_at: r.updated_at ?? new Date(),
    }
  })
  const n = await batchInsert('operations', mapped)
  log(`  operations: ${n} rows`)
  stats.tables.push('operations')
}

// ---------------------------------------------------------------------------
// Sequence reset
// ---------------------------------------------------------------------------
async function resetSequences() {
  log('Resetting serial sequences...')
  const seqTables = [
    'permissions', 'permission_groups', 'permission_group_permissions',
    'user_permission_groups', 'clients', 'client_extra_contacts', 'client_attachments',
    'drivers', 'driver_attachments', 'vehicles', 'vehicle_attachments',
    'implements', 'implement_attachments', 'supplies', 'supply_attachments',
    'suppliers', 'supplier_extra_contacts', 'supplier_attachments',
    'supplier_contracts', 'supplier_contract_attachments',
    'account_categories', 'cost_centers', 'payment_methods', 'bank_accounts',
    'contracts', 'contract_attachments',
    'measurements', 'measurement_attachments',
    'accounts', 'account_attachments',
    'transactions', 'transaction_attachments',
    'installments', 'incidents', 'incident_attachments',
    'system_logs', 'comments', 'operations',
    'dashboard_routes', 'dashboard_contracts',
    'dashboard_waste_types', 'dashboard_client_locations',
    'domain_events', 'dead_letter_queue', 'activity_logs',
  ]
  for (const table of seqTables) {
    try {
      await tgt.unsafe(`
        SELECT setval(
          pg_get_serial_sequence('"${table}"', 'id'),
          COALESCE((SELECT MAX(id) FROM "${table}"), 0) + 1,
          false
        )
      `)
    } catch {
      // Table might not have serial id or might be empty — ignore
    }
  }
  log('  Sequences reset')
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------
async function validate() {
  log('=== VALIDATION ===')

  // 1. Row counts
  const tablesToCheck = [
    ['permissions', 'permissions'],
    ['permission_groups', 'permission_groups'],
    ['users', 'users'],
    ['clients', 'clients'],
    ['drivers', 'drivers'],
    ['vehicles', 'vehicles'],
    ['implements', 'implements'],
    ['supplies', 'supplies'],
    ['contracts', 'contracts'],
    ['measurements', 'measurements'],
    ['incidents', 'incidents'],
  ]
  log('Row count comparison (source → target):')
  for (const [srcT, tgtT] of tablesToCheck) {
    try {
      const srcCount = await countRows(src, srcT)
      const tgtCount = await countRows(tgt, tgtT)
      const match = srcCount === tgtCount ? '✓' : '✗'
      log(`  ${match} ${srcT}: ${srcCount} → ${tgtCount}`)
    } catch { /* table might not exist */ }
  }

  // 2. Auth accounts
  const userCount = await countRows(tgt, 'users')
  const authCount = await countRows(tgt, 'auth_accounts')
  log(`  Users: ${userCount}, Auth accounts: ${authCount} (should match)`)

  // 3. FK integrity on user_id
  const fkTables = [
    'contracts', 'measurements', 'incidents', 'system_logs',
    'comments', 'dashboard_routes', 'dashboard_contracts',
  ]
  log('FK integrity (orphan user_id check):')
  for (const t of fkTables) {
    try {
      const r = await tgt.unsafe(`
        SELECT COUNT(*)::int AS c FROM "${t}"
        WHERE user_id NOT IN (SELECT id FROM users)
      `)
      const orphans = r[0]?.c ?? 0
      log(`  ${orphans === 0 ? '✓' : '✗'} ${t}: ${orphans} orphans`)
    } catch { /* skip */ }
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log('╔══════════════════════════════════════════════╗')
  console.log('║   Production Data Migration                 ║')
  console.log('║   Old FastAPI → New Bun/Drizzle             ║')
  console.log('╚══════════════════════════════════════════════╝')
  console.log()
  log(`Source: ${SOURCE_URL.replace(/:[^:@]+@/, ':***@')}`)
  log(`Target: ${TARGET_URL.replace(/:[^:@]+@/, ':***@')}`)
  log(`Dry run: ${dryRun}`)
  console.log()

  // Test connections
  try {
    await src`SELECT 1`
    log('Source connection OK')
  } catch (e: any) {
    console.error('Failed to connect to source DB:', e.message)
    process.exit(1)
  }
  try {
    await tgt`SELECT 1`
    log('Target connection OK')
  } catch (e: any) {
    console.error('Failed to connect to target DB:', e.message)
    process.exit(1)
  }

  if (dryRun) {
    log('DRY RUN — counting source rows only')
    const tables = [
      'users', 'permissions', 'permission_groups', 'clients', 'drivers',
      'vehicles', 'implements', 'supplies', 'contracts', 'measurements',
      'accounts', 'transactions', 'incidents', 'fornecedores', 'operations',
    ]
    for (const t of tables) {
      try {
        const c = await countRows(src, t)
        log(`  ${t}: ${c} rows`)
      } catch { log(`  ${t}: (not found)`) }
    }
    await src.end()
    await tgt.end()
    return
  }

  const t0 = Date.now()

  // Phase 1: Truncate
  await truncateTarget()

  // Phase 2 (Wave 1): Independent tables
  const wave1 = [
    migratePermissions, migratePermissionGroups, migratePermissionGroupPermissions,
    migrateClients, migrateClientExtraContacts,
    () => migrateAttachments('client_attachments', 'client_attachments', 'client_id'),
    migrateDrivers,
    () => migrateAttachments('driver_attachments', 'driver_attachments', 'driver_id'),
    migrateVehicles,
    () => migrateAttachments('vehicle_attachments', 'vehicle_attachments', 'vehicle_id'),
    migrateImplements,
    () => migrateAttachments('implement_attachments', 'implement_attachments', 'implement_id'),
    migrateSupplies,
    () => migrateAttachments('supply_attachments', 'supply_attachments', 'supply_id'),
    migrateSuppliers, migrateSupplierExtraContacts, migrateSupplierAttachments,
    migrateSupplierContracts, migrateSupplierContractAttachments,
    migrateAccountCategories, migrateCostCenters, migratePaymentMethods, migrateBankAccounts,
  ]
  for (const fn of wave1) {
    try { await fn() } catch (e: any) {
      const name = fn.name || 'anonymous'
      log(`  ERROR in ${name}: ${e.message}`)
      failures.push({ table: name, error: e.message })
      stats.failed++
    }
  }

  // Phase 3 (Wave 2): Users + Auth
  try { await migrateUsers() } catch (e: any) {
    log(`  CRITICAL ERROR migrating users: ${e.message}`)
    failures.push({ table: 'users', error: e.message })
    stats.failed++
  }
  try { await migrateUserPermissionGroups() } catch (e: any) {
    log(`  ERROR: ${e.message}`)
    failures.push({ table: 'user_permission_groups', error: e.message })
    stats.failed++
  }

  // Phase 4 (Wave 3): User-FK tables
  const wave3 = [
    migrateContracts,
    () => migrateAttachments('contract_attachments', 'contract_attachments', 'contract_id'),
    migrateMeasurements,
    () => migrateAttachments('measurement_attachments', 'measurement_attachments', 'measurement_id'),
    migrateAccounts,
    () => migrateAttachments('account_attachments', 'account_attachments', 'account_id'),
    migrateTransactions,
    () => migrateAttachments('transaction_attachments', 'transaction_attachments', 'transaction_id'),
    migrateInstallments,
    migrateIncidents,
    () => migrateAttachments('incident_attachments', 'incident_attachments', 'incident_id'),
    migrateSystemLogs, migrateComments, migrateOperations,
    () => migrateDashboardTable('dashboard_routes', (r) => ({
      origin: r.origin, destination: r.destination, company: r.company,
      driver: r.driver, vehicle_plate: r.vehicle_plate, weight_tons: r.weight_tons,
      status: r.status ?? 'Em andamento',
      estimated_duration: r.estimated_duration ?? null,
      observations: r.observations ?? null,
    })),
    () => migrateDashboardTable('dashboard_contracts', (r) => ({
      client_name: r.client_name, contract_value: r.contract_value,
      monthly_value: r.monthly_value, start_date: r.start_date, end_date: r.end_date,
      status: r.status ?? 'Ativo', profit_percentage: r.profit_percentage ?? '0',
      description: r.description ?? null, observations: r.observations ?? null,
      title: r.title ?? null, total_quantity: r.total_quantity ?? null,
      consumed_quantity: r.consumed_quantity ?? null,
      progress_percentage: r.progress_percentage ?? 0,
      unit_price: r.unit_price ?? null,
    })),
    () => migrateDashboardTable('dashboard_waste_types', (r) => ({
      name: r.name, quantity_tons: r.quantity_tons, collection_date: r.collection_date,
      location: r.location, client_name: r.client_name,
      color_code: r.color_code ?? null, observations: r.observations ?? null,
    })),
    () => migrateDashboardTable('dashboard_client_locations', (r) => ({
      state: r.state, city: r.city, client_count: r.client_count ?? 0,
      observations: r.observations ?? null,
    })),
  ]
  for (const fn of wave3) {
    try { await fn() } catch (e: any) {
      const name = fn.name || 'anonymous'
      log(`  ERROR in ${name}: ${e.message}`)
      failures.push({ table: name, error: e.message })
      stats.failed++
    }
  }

  // Phase 5: Reset sequences
  await resetSequences()

  // Phase 6: Validation
  await validate()

  // Summary
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1)
  console.log()
  console.log('╔══════════════════════════════════════════════╗')
  console.log('║   Migration Summary                         ║')
  console.log('╚══════════════════════════════════════════════╝')
  log(`Tables migrated: ${stats.tables.length}`)
  log(`Failures: ${failures.length}`)
  log(`Time: ${elapsed}s`)
  if (failures.length > 0) {
    log('Failed tables:')
    for (const f of failures) log(`  - ${f.table}: ${f.error}`)
  }
  log(`User ID mapping: ${userIdMap.size} old→new UUIDs`)

  await src.end()
  await tgt.end()
}

main().catch((e) => {
  console.error('Migration failed:', e)
  src.end()
  tgt.end()
  process.exit(1)
})
