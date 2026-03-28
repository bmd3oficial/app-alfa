'use client'

import { FaGripLinesVertical } from "react-icons/fa";
import CardTopo from '@/components/operations/card-topo'
import { useMediaQuery } from '@/lib/hooks/use-media-query'
import { motion, AnimatePresence } from 'framer-motion'
import ContratosTable from '@/components/operations/contratos-table'
import ContratosModal from '@/components/operations/contratos-modal'
import ContratosResumoCards from '@/components/operations/contratos-resumo-cards'
import Pagination from '@/components/ui/pagination'
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { contractsAPI, ContractList, Contract, ContractSummary } from '@/lib/contracts'
import { clientService, Client } from '@/lib/clients'
import { toast } from 'sonner'
import { exportToPDF } from "@/lib/pdf-export";
import { exportToExcel } from "@/lib/excel-export";
import { Drawer, DrawerContent } from "@/components/ui/drawer"
import ContratosDetalhes, { ContractDetailsData } from '@/components/operations/contratos-detalhes'
import { Card, CardContent } from "@/components/ui/card"

export function CustomFileInput({ id }: { id: string; className?: string }) {
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      // Handle file change if needed
    }
  };

  return (
    <div className="flex">
      <label
        htmlFor={id}
        className="cursor-pointer bg-[white] py-4 px-5 rounded-lg border text-[#5E5B5B] border-[#E8ECEF] text-sm  flex items-bottom gap-4 "
      >
        <FaGripLinesVertical className="text-black items-start flex " />
        Anexar arquivos
        
      </label>
      <input
        id={id}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />
      
    </div>
  );
}

export default function ContratosPage() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set())
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false)
  const [showContractModal, setShowContractModal] = useState(false)
  const [contractModalMode, setContractModalMode] = useState<'add' | 'edit'>('add')
  const [selectedContractForEdit, setSelectedContractForEdit] = useState<Contract | null>(null)
  
  // Data states
  const [contratos, setContratos] = useState<ContractList[]>([])
  const [contractSummary, setContractSummary] = useState<ContractSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('') // Busca principal

  // Filter states
  const [showActive, setShowActive] = useState(true)
  const [showInactive, setShowInactive] = useState(true)

  // === LÓGICA DO FILTRO DE CLIENTE CENTRALIZADA AQUI ===
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null)
  const [clientSearchTerm, setClientSearchTerm] = useState('') // O que o usuário está digitando no filtro
  const [isSearchingClients, setIsSearchingClients] = useState(false)
  const [clientListForFilter, setClientListForFilter] = useState<Client[]>([]) // Lista de resultados da busca

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const itemsPerPage = 20

  const isDesktop = useMediaQuery('(min-width: 1024px)')

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      let statusFilter: string | undefined = undefined;
      if (showActive && !showInactive) statusFilter = 'Ativo';
      else if (!showActive && showInactive) statusFilter = 'Inativo';

      const skip = (currentPage - 1) * itemsPerPage;
      
      const params: any = {
        skip,
        limit: itemsPerPage,
        status: statusFilter,
        client_id: selectedClientId || undefined,
      };
      if (searchTerm) {
        params.search = searchTerm;
      }
      
      const contractsData = await contractsAPI.getContractsList(params);

      setContratos(contractsData.items);
      setTotalItems(contractsData.total);
      setTotalPages(Math.ceil(contractsData.total / itemsPerPage));
      
      if (!searchTerm && !selectedClientId && showActive && showInactive) {
        const summary = await contractsAPI.getContractsSummary(); 
        setContractSummary(summary);
      }
      
    } catch (error: unknown) {
      console.error('Error loading data:', error)
      const errorResponse = error && typeof error === 'object' && 'response' in error 
        ? (error.response as unknown as {status?: number})?.status 
        : null
      if (errorResponse === 401) {
        toast.error('Sessão expirada. Faça login novamente.')
        window.location.href = '/'
      } else {
        toast.error('Erro ao carregar dados. Tente novamente.')
      }
    } finally {
      setLoading(false)
    }
  }, [searchTerm, showActive, showInactive, currentPage, selectedClientId])

  useEffect(() => {
    const selectedClient = clientListForFilter.find(c => c.id === selectedClientId);
    if (!clientSearchTerm || (selectedClient && clientSearchTerm === selectedClient.razao_social)) {
        setClientListForFilter([]);
        return;
    }

    setIsSearchingClients(true);
    const timer = setTimeout(() => {
      clientService.getClients({ limit: 20, search: clientSearchTerm })
        .then(response => {
          const clients = Array.isArray(response) ? response : response.items || [];
          setClientListForFilter(clients);
        })
        .catch(err => {
          console.error("Erro ao buscar clientes:", err);
          toast.error("Erro ao buscar clientes.");
        })
        .finally(() => {
          setIsSearchingClients(false);
        });
    }, 500);

    return () => clearTimeout(timer);
  }, [clientSearchTerm, selectedClientId]);

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCadastrarNovo = () => {
    setContractModalMode('add')
    setSelectedContractForEdit(null)
    setShowContractModal(true)
  }

  const selectedData = selectedIndex !== null ? contratos[selectedIndex] : null

  const handleEdit = async () => {
    if (selectedIndex === null || !selectedContractData) return;

    setContractModalMode('edit');

    try {
        toast.info('Carregando dados para edição...');
        const fullDetails = await contractsAPI.getContract(selectedContractData.id);
        setSelectedContractForEdit(fullDetails);
        setShowContractModal(true);
        setSelectedIndex(null); // Fecha sidebar ao abrir modal
    } catch (error) {
        console.error("Failed to fetch contract for editing:", error);
        toast.error("Não foi possível carregar os dados do contrato para edição.");
    }
  };

  const handleClosePopups = (shouldReload = false) => {
    setShowContractModal(false)
    setSelectedContractForEdit(null)
    if (shouldReload) {
      loadData()
    }
  }

  const handleDeleteSelected = async () => {
    const itemsToDelete = isMultiSelectMode ? Array.from(selectedItems) : (selectedData ? [selectedData.id] : []);

    if (itemsToDelete.length === 0) {
      if (!isMultiSelectMode) {
        setIsMultiSelectMode(true);
      } else {
        toast.error('Selecione pelo menos um item para apagar.');
      }
      return;
    }

    const count = itemsToDelete.length;
    if (confirm(`Tem certeza que deseja apagar ${count} ${count === 1 ? 'contrato' : 'contratos'}? Esta ação não pode ser desfeita.`)) {
      try {
        const deletePromises = itemsToDelete.map(id => contractsAPI.deleteContract(id));
        await Promise.all(deletePromises);

        toast.success(`${count} ${count === 1 ? 'contrato' : 'contratos'} apagado${count === 1 ? '' : 's'} com sucesso!`);

        setSelectedIndex(null);
        setSelectedItems(new Set());
        setIsMultiSelectMode(false);
        setSelectedContractDetails(null);
        loadData();
      } catch (error: unknown) {
        console.error('Erro ao apagar:', error);
        toast.error('Erro ao apagar. Tente novamente.');
      }
    }
  }

  // Handler simplificado para seleção (abre sidebar)
  const handleItemSelect = (index: number) => {
    const listItem = contratos[index];
    if (!listItem) return;

    if (isMultiSelectMode) {
      const newSelectedItems = new Set(selectedItems);
      if (newSelectedItems.has(listItem.id)) {
        newSelectedItems.delete(listItem.id);
      } else {
        newSelectedItems.add(listItem.id);
      }
      setSelectedItems(newSelectedItems);
      return;
    }

    // Seleção simples para abrir/fechar sidebar
    if (selectedIndex === index) {
      setSelectedIndex(null);
    } else {
      setSelectedIndex(index);
    }
  };

  // Preparar dados do contrato selecionado
  const selectedContractData: ContractDetailsData | null = useMemo(() => {
    if (selectedIndex !== null) {
      const contract = contratos[selectedIndex];
      if (contract) {
        return {
          id: contract.id,
          contract_number: contract.contract_number,
          title: contract.title,
          description: contract.description,
          contract_type: contract.contract_type,
          client_name: contract.client_name,
          contract_value: contract.contract_value,
          monthly_value: contract.monthly_value,
          unit_type: contract.unit_type,
          total_quantity: contract.total_quantity,
          consumed_quantity: contract.consumed_quantity,
          progress_percentage: contract.progress_percentage,
          start_date: contract.start_date,
          end_date: contract.end_date,
          signing_date: contract.signing_date,
          status: contract.status,
          payment_terms: contract.payment_terms,
          delivery_terms: contract.delivery_terms,
          billing_frequency: contract.billing_frequency,
          observations: contract.observations,
          local_coleta: contract.local_coleta,
          valor_disposicao: contract.valor_disposicao,
          valor_cobrado: contract.valor_cobrado,
          valor_viagem: contract.valor_viagem,
          valor_km_rodado: contract.valor_km_rodado,
        };
      }
    }
    return null;
  }, [selectedIndex, contratos]);

  // Função handleDeleteFromSidebar para a sidebar
  const handleDeleteFromSidebar = async () => {
    if (!selectedContractData) return;

    if (confirm(`Tem certeza que deseja apagar o contrato "${selectedContractData.title}"? Esta ação não pode ser desfeita.`)) {
      try {
        await contractsAPI.deleteContract(selectedContractData.id);
        toast.success('Contrato apagado com sucesso!');
        setSelectedIndex(null);
        loadData();
      } catch (error: unknown) {
        console.error('Erro ao apagar contrato:', error);
        toast.error('Erro ao apagar contrato. Tente novamente.');
      }
    }
  };

  const handleCancelMultiSelect = () => {
    setIsMultiSelectMode(false)
    setSelectedItems(new Set())
  }

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1)
    setSelectedIndex(null)
  }
  
  const handleFilterChange = (newShowActive: boolean, newShowInactive: boolean) => {
    setShowActive(newShowActive)
    setShowInactive(newShowInactive)
    setCurrentPage(1)
    setSelectedIndex(null)
  }

  const handleClientSearchChange = (term: string) => {
    setClientSearchTerm(term);
  };

  const handleSelectClient = (client: { id: number; razao_social: string } | null) => {
    setSelectedClientId(client?.id || null);
    setClientSearchTerm(client?.razao_social || '');
    setClientListForFilter([]);
    setCurrentPage(1);
    setSelectedIndex(null);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    setSelectedIndex(null)
    setSelectedContractDetails(null)
  }


  const handleExport = () => {
    const rows = contratos.map(c => ({
      numero: c.contract_number || '',
      titulo: c.title,
      cliente: c.client_name || '',
      tipo: c.contract_type || '',
      inicio: new Date(c.start_date).toLocaleDateString('pt-BR'),
      fim: new Date(c.end_date).toLocaleDateString('pt-BR'),
      status: c.status,
      unidade: c.unit_type || '',
      valor_mensal: c.monthly_value ?? 0,
    }));
    exportToPDF({
      title: "Contratos",
      columns: [
        { header: "Nº", key: "numero" },
        { header: "Título", key: "titulo" },
        { header: "Cliente", key: "cliente" },
        { header: "Tipo", key: "tipo" },
        { header: "Início", key: "inicio" },
        { header: "Fim", key: "fim" },
        { header: "Status", key: "status" },
        { header: "Unidade", key: "unidade" },
        { header: "Valor mensal", key: "valor_mensal" },
      ],
      rows,
      filename: "contratos.pdf",
    });
  };

  const handleExportExcel = () => {
    try {
      const rows = contratos.map(c => ({
        numero: c.contract_number || '',
        titulo: c.title,
        cliente: c.client_name || '',
        tipo: c.contract_type || '',
        inicio: new Date(c.start_date).toLocaleDateString('pt-BR'),
        fim: new Date(c.end_date).toLocaleDateString('pt-BR'),
        status: c.status,
        unidade: c.unit_type || '',
        valor_mensal: c.monthly_value?.toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL'
        }) || 'R$ 0,00',
        quantidade_total: c.total_quantity?.toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }) + ' t' || '0,00 t',
        quantidade_consumida: c.consumed_quantity?.toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }) + ' t' || '0,00 t',
        progresso: c.progress_percentage + '%',
      }));

      exportToExcel({
        title: "Contratos",
        columns: [
          { header: "Nº", key: "numero" },
          { header: "Título", key: "titulo" },
          { header: "Cliente", key: "cliente" },
          { header: "Tipo", key: "tipo" },
          { header: "Início", key: "inicio" },
          { header: "Fim", key: "fim" },
          { header: "Status", key: "status" },
          { header: "Unidade", key: "unidade" },
          { header: "Valor Mensal", key: "valor_mensal" },
          { header: "Quantidade Total", key: "quantidade_total" },
          { header: "Quantidade Consumida", key: "quantidade_consumida" },
          { header: "Progresso", key: "progresso" },
        ],
        rows,
        filename: "contratos.xlsx",
      });
      toast.success('Contratos exportados para Excel com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar para Excel:', error);
      toast.error('Erro ao exportar contratos para Excel.');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  }

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Contratos</h2>
          <p className="text-gray-300 text-sm mt-1">Gerencie seus contratos e informações</p>
        </div>
      </div>
      
      <CardTopo
        onCadastrarNovo={handleCadastrarNovo}
        activeTab="contratos"
        onEdit={handleEdit}
        isEditDisabled={selectedIndex === null}
        onDeleteSelected={handleDeleteSelected}
        onCancelMultiSelect={handleCancelMultiSelect}
        isMultiSelectMode={isMultiSelectMode}
        selectedCount={selectedItems.size}
        onSearch={handleSearch}
        showActive={showActive}
        showInactive={showInactive}
        onFilterChange={handleFilterChange}
        clients={clientListForFilter.map(client => ({
          id: client.id,
          razao_social: client.razao_social || 'Cliente sem nome'
        }))}
        selectedClientId={selectedClientId}
        clientSearchTerm={clientSearchTerm}
        isSearchingClients={isSearchingClients}
        onClientSearchChange={handleClientSearchChange}
        onSelectClient={handleSelectClient}
        onExport={handleExport}
        onExportExcel={handleExportExcel}
      />
      
      {contractSummary && (
        <ContratosResumoCards contractSummary={contractSummary} />
      )}
      
      <motion.div
        className="bg-white rounded-[16px] p-6 space-y-4 h-full flex flex-col"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key="contratos"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full"
          >
            <div className={selectedIndex !== null && isDesktop ? "lg:col-span-3 h-full flex flex-col" : "lg:col-span-5 h-full flex flex-col"}>
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Carregando contratos...</div>
                </div>
              ) : (
                <ContratosTable
                  contratos={contratos}
                  selectedIndex={selectedIndex}
                  onItemSelect={handleItemSelect}
                  isMultiSelectMode={isMultiSelectMode}
                  selectedItems={selectedItems}
                />
              )}

              {totalPages > 1 && (
                <div className="mt-4 flex justify-center">
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                  />
                </div>
              )}
            </div>

            {/* Desktop sidebar */}
            {selectedIndex !== null && isDesktop && selectedContractData && (
              <Card className="lg:col-span-2 h-full overflow-hidden">
                <CardContent className="h-full overflow-y-auto p-0">
                  <ContratosDetalhes
                    contract={selectedContractData}
                    onEdit={handleEdit}
                    onDelete={handleDeleteFromSidebar}
                  />
                </CardContent>
              </Card>
            )}
          </motion.div>

          {/* Mobile drawer */}
          {selectedIndex !== null && !isDesktop && selectedContractData && (
            <Drawer open={true} onOpenChange={() => setSelectedIndex(null)}>
              <DrawerContent className="h-[95%]">
                <div className="overflow-y-auto h-full">
                  <ContratosDetalhes
                    contract={selectedContractData}
                    onEdit={handleEdit}
                    onDelete={handleDeleteFromSidebar}
                  />
                </div>
              </DrawerContent>
            </Drawer>
          )}
        </AnimatePresence>
      </motion.div>

      {showContractModal && (
        <ContratosModal
          onClose={handleClosePopups}
          contract={selectedContractForEdit}
          mode="clientes"
        />
      )}
    </>
  )
}
