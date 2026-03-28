-- Migration: Fix Fleet Vehicle Schema
-- Created: 2026-01-30
-- Description: Add missing columns (tipo, ano_modelo, deleted_at) and rename marca → categoria

-- 1. Adicionar coluna 'tipo'
ALTER TABLE vehicles ADD COLUMN tipo TEXT;

-- 2. Backfill 'tipo' com valor de 'modelo' (temporário até usuário preencher)
UPDATE vehicles SET tipo = modelo WHERE tipo IS NULL;

-- 3. Tornar 'tipo' NOT NULL
ALTER TABLE vehicles ALTER COLUMN tipo SET NOT NULL;

-- 4. Renomear 'marca' → 'categoria'
ALTER TABLE vehicles RENAME COLUMN marca TO categoria;

-- 5. Adicionar 'ano_modelo'
ALTER TABLE vehicles ADD COLUMN ano_modelo INTEGER;

-- 6. Backfill 'ano_modelo' = 'ano' (para veículos existentes)
UPDATE vehicles SET ano_modelo = ano WHERE ano_modelo IS NULL;

-- 7. Adicionar 'deleted_at'
ALTER TABLE vehicles ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE;

-- 8. Backfill 'deleted_at' para veículos já inativos
UPDATE vehicles
SET deleted_at = updated_at
WHERE status = 'Inativo' AND deleted_at IS NULL;

-- 9. Criar índice para deleted_at (performance em queries com soft delete)
CREATE INDEX vehicles_deleted_at_idx ON vehicles(deleted_at) WHERE deleted_at IS NULL;
