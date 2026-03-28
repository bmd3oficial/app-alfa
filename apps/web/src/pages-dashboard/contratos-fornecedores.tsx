
'use client'

import { FaGripLinesVertical } from "react-icons/fa";
import CardTopo from '@/components/operations/card-topo'
import { useMediaQuery } from '@/lib/hooks/use-media-query'
import { motion, AnimatePresence } from 'framer-motion'
import ContratosFornecedoresTable from '@/components/operations/ContratosFornecedoresTable'
import ContratosModal from '@/components/operations/contratos-modal'
import ContratosResumoCards from '@/components/operations/contratos-resumo-cards'
import Pagination from '@/components/ui/pagination'
import React, { useState, useEffect, useCallback } from 'react'
import { contractsAPI, ContractList, Contract, ContractSummary } from '@/lib/contracts'
import { fornecedorService, Fornecedor } from '@/lib/operations'
import { toast } from 'sonner'
import { exportToPDF } from "@/lib/pdf-export";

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

export default function ContratosFornecedoresPage() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set())
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false)
  const [showContractModal, setShowContractModal] = useState(false)
  const [contractModalMode, setContractModalMode] = useState<'add' | 'edit'>('add')
  const [selectedContractForEdit, setSelectedContractForEdit] = useState<Contract | null>(null)
  
  // Data states
  const [contratos, setContratos] = useState<ContractList[]>([])
  const [contractSummary, setContractSummary] = useState<ContractSummary | null>(null)
  const [selectedContractDetails, setSelectedContractDetails] = useState<Contract | null>(null)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('') // Busca principal

  // Filter states
  const [showActive, setShowActive] = useState(true)
  const [showInactive, setShowInactive] = useState(true)

  // === LÓGICA DO FILTRO DE FORNECEDOR CENTRALIZADA AQUI ===
  const [selectedFornecedorId, setSelectedFornecedorId] = useState<number | null>(null)
  const [fornecedorSearchTerm, setFornecedorSearchTerm] = useState('') // O que o usuário está digitando no filtro
  const [isSearchingFornecedores, setIsSearchingFornecedores] = useState(false)
  const [fornecedorListForFilter, setFornecedorListForFilter] = useState<Fornecedor[]>([]) // Lista de resultados da busca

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
        fornecedor_id: selectedFornecedorId || undefined,
      };
      if (searchTerm) {
        params.search = searchTerm;
      }
      
      const contractsData = await contractsAPI.getContractsList(params);
      
      // **Filtrar no frontend** para garantir fornecedor_id válido
      const filteredContracts = contractsData.items.filter(
        (contract: ContractList) => contract.fornecedor_id != null && contract.fornecedor_id !== 0
      );

      setContratos(filteredContracts);
      setTotalItems(filteredContracts.length);
      setTotalPages(Math.ceil(filteredContracts.length / itemsPerPage));
      
      if (!searchTerm && !selectedFornecedorId && showActive && showInactive) {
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
  }, [searchTerm, showActive, showInactive, currentPage, selectedFornecedorId])

  useEffect(() => {
    const selectedFornecedor = fornecedorListForFilter.find(f => f.id === selectedFornecedorId);
    if (!fornecedorSearchTerm || (selectedFornecedor && fornecedorSearchTerm === selectedFornecedor.razao_social)) {
        setFornecedorListForFilter([]);
        return;
    }

    setIsSearchingFornecedores(true);
    const timer = setTimeout(() => {
      fornecedorService.getFornecedores({ limit: 20, search: fornecedorSearchTerm })
        .then(response => {
          const fornecedores = Array.isArray(response) ? response : (response as any)?.items || [];
          setFornecedorListForFilter(fornecedores);
        })
        .catch(err => {
          console.error("Erro ao buscar fornecedores:", err);
          toast.error("Erro ao buscar fornecedores.");
        })
        .finally(() => {
          setIsSearchingFornecedores(false);
        });
    }, 500);

    return () => clearTimeout(timer);
  }, [fornecedorSearchTerm, selectedFornecedorId]);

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
    if (selectedIndex === null || !selectedData) return;

    setContractModalMode('edit');

    if (selectedContractDetails && selectedContractDetails.id === selectedData.id) {
        setSelectedContractForEdit(selectedContractDetails);
        setShowContractModal(true);
        return;
    }
    
    try {
        toast.info('Carregando dados para edição...');
        const fullDetails = await contractsAPI.getContract(selectedData.id);
        setSelectedContractForEdit(fullDetails);
        setShowContractModal(true);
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

  const handleItemSelect = async (index: number) => {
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

    if (selectedIndex === index) {
      setSelectedIndex(null);
      setSelectedContractDetails(null);
      setSelectedContractForEdit(null);
      return;
    }

    setSelectedIndex(index);
    setLoadingDetails(true);
    setSelectedContractDetails(null);
    setSelectedContractForEdit(null);

    try {
      const fullDetails = await contractsAPI.getContract(listItem.id);
      setSelectedContractDetails(fullDetails);
      setSelectedContractForEdit(fullDetails);
    } catch (err) {
      console.error('Falha ao carregar detalhes do contrato selecionado:', err);
      toast.error('Erro ao carregar detalhes do contrato.');
      setSelectedIndex(null);
    } finally {
      setLoadingDetails(false);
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

  const handleFornecedorSearchChange = (term: string) => {
    setFornecedorSearchTerm(term);
  };

  const handleSelectFornecedor = (fornecedor: { id: number; razao_social: string } | null) => {
    setSelectedFornecedorId(fornecedor?.id || null);
    setFornecedorSearchTerm(fornecedor?.razao_social || '');
    setFornecedorListForFilter([]);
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
      fornecedor: c.fornecedor_name || '',
      tipo: c.contract_type || '',
      inicio: new Date(c.start_date).toLocaleDateString('pt-BR'),
      fim: new Date(c.end_date).toLocaleDateString('pt-BR'),
      status: c.status,
      unidade: c.unit_type || '',
      valor_mensal: c.monthly_value ?? 0,
    }));
    exportToPDF({
      title: "Contratos de Fornecedores",
      columns: [
        { header: "Nº", key: "numero" },
        { header: "Título", key: "titulo" },
        { header: "Fornecedor", key: "fornecedor" },
        { header: "Tipo", key: "tipo" },
        { header: "Início", key: "inicio" },
        { header: "Fim", key: "fim" },
        { header: "Status", key: "status" },
        { header: "Unidade", key: "unidade" },
        { header: "Valor mensal", key: "valor_mensal" },
      ],
      rows,
      filename: "contratos-fornecedores.pdf",
    });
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
      {/* Header com título e botão de alertas */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Contratos de Fornecedores</h2>
          <p className="text-gray-300 text-sm mt-1">Gerencie seus contratos de fornecedores e informações</p>
        </div>
        
      </div>
      
      <CardTopo
        onCadastrarNovo={handleCadastrarNovo}
        activeTab="contratos-fornecedores"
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
        fornecedores={fornecedorListForFilter.map(fornecedor => ({
          id: fornecedor.id,
          razao_social: fornecedor.razao_social || 'Fornecedor sem nome'
        }))}
        selectedFornecedorId={selectedFornecedorId}
        fornecedorSearchTerm={fornecedorSearchTerm}
        isSearchingFornecedores={isSearchingFornecedores}
        onFornecedorSearchChange={handleFornecedorSearchChange}
        onSelectFornecedor={handleSelectFornecedor}
        onExport={handleExport}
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
            key="contratos-fornecedores"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 gap-4 h-full"
          >
            <div className="h-full flex flex-col">
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Carregando contratos de fornecedores...</div>
                </div>
              ) : (
                <ContratosFornecedoresTable
                  contratos={contratos}
                  selectedIndex={selectedIndex}
                  onItemSelect={handleItemSelect}
                  isMultiSelectMode={isMultiSelectMode}
                  selectedItems={selectedItems}
                  showFornecedor={true}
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

            {/* Detalhes e Drawer mobile removidos */}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Modal de contratos - usando o modal unificado com mode="fornecedores" */}
      {showContractModal && (
        <ContratosModal
          onClose={handleClosePopups}
          contract={selectedContractForEdit}
          mode="fornecedores"
        />
      )}
    </>
  )
}

