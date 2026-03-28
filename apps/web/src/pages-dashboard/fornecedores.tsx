"use client";

import { FaGripLinesVertical } from "react-icons/fa";
import CardTopoFornecedor from "@/components/operations/card-topo-fornecedor";

import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { motion, AnimatePresence } from "framer-motion";
import FornecedoresPopupRegister from "@/components/operations/fornecedores-popup-register";
import ContractVisualizer from "@/components/operations/contract-visualizer";
import ContractsListModal from "@/components/operations/contracts-list-modal";
import Pagination from "@/components/ui/pagination";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  fornecedorService,
  Fornecedor,
  FornecedorAttachment,
} from "@/lib/operations";
import { toast } from "sonner";
import FornecedoresTable from "@/components/operations/fornecedores-table";
import FornecedoresDetalhes from "@/components/operations/fornecedores-detalhes";
import { Card, CardContent } from "@/components/ui/card";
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

export default function FornecedoresPage() {
  const [activeTab] = useState<"clientes" | "fornecedores">("fornecedores");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [showCadastroPopup, setShowCadastroPopup] = useState<
    "client" | "fornecedor" | null
  >(null);
  const [showEditPopup, setShowEditPopup] = useState<
    "client" | "fornecedor" | null
  >(null);
  const [showContractModal, setShowContractModal] = useState(false);
  const [showContractsListModal, setShowContractsListModal] = useState(false);
  const [selectedFornecedorForContracts, setSelectedFornecedorForContracts] =
    useState<{ id: number; name: string } | null>(null);

  // Data states
  const [allFornecedores, setAllFornecedores] = useState<Fornecedor[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const totalItems = allFornecedores.length;
  const itemsPerPage = 10;

  const [showActive, setShowActive] = useState(true);
  const [showInactive, setShowInactive] = useState(true);

  const isDesktop = useMediaQuery("(min-width: 1024px)");


const loadData = useCallback(async () => {
  setLoading(true);
  try {
    let statusFilter: string | undefined = undefined;
    

    if (showActive && !showInactive) {
      statusFilter = "Ativo";
    } else if (!showActive && showInactive) {
      statusFilter = "Inativo";
    }


    const data = await fornecedorService.getFornecedores({
      search: searchTerm || undefined,
      status: statusFilter,
      limit: 1000,
    });

    setAllFornecedores(data);
  } catch (error: unknown) {
    console.error("Error loading data:", error);
    const errorResponse =
      error && typeof error === "object" && "response" in error
        ? (error.response as unknown as { status?: number })?.status
        : null;
    if (errorResponse === 401) {
      toast.error("Sessão expirada. Faça login novamente.");
      window.location.href = "/";
    } else {
      toast.error("Erro ao carregar dados. Tente novamente.");
    }
  } finally {
    setLoading(false);
  }
}, [searchTerm, showActive, showInactive]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const newTotalPages = Math.max(
      1,
      Math.ceil(allFornecedores.length / itemsPerPage)
    );

    if (currentPage > newTotalPages) {
      setCurrentPage(newTotalPages);
      return;
    }

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setFornecedores(allFornecedores.slice(startIndex, endIndex));
  }, [allFornecedores, currentPage, itemsPerPage]);

  const handleCadastrarNovo = () => {
    setShowCadastroPopup("fornecedor");
  };


const handleFilterChange = (
  newShowActive: boolean,
  newShowInactive: boolean
) => {
  setShowActive(newShowActive);
  setShowInactive(newShowInactive);
  setCurrentPage(1);
  setSelectedIndex(null);
  loadData();
};
  const handleEdit = () => {
    if (selectedIndex === null) return;
    setShowEditPopup("fornecedor");
  };

  const handleClosePopups = (shouldReload = false) => {
    setShowCadastroPopup(null);
    setShowEditPopup(null);
    setShowContractModal(false);
    setShowContractsListModal(false);
    setSelectedFornecedorForContracts(null);
    if (shouldReload) {
      loadData();
    }
  };

  const handleViewContracts = (
    fornecedorId: number,
    fornecedorName: string
  ) => {
    setSelectedFornecedorForContracts({
      id: fornecedorId,
      name: fornecedorName,
    });
    setShowContractsListModal(true);
  };

  const handleDeleteSelected = async () => {
    if (!isMultiSelectMode) {
      if (selectedIndex !== null) {
        const selectedItem = fornecedores[selectedIndex];
        if (selectedItem) {
          if (confirm(`Tem certeza que deseja apagar este fornecedor?`)) {
            try {
              await fornecedorService.deleteFornecedor(selectedItem.id);
              toast.success("Fornecedor apagado com sucesso!");

              setSelectedIndex(null);
              loadData();
            } catch (error: unknown) {
              console.error("Erro ao apagar:", error);
              toast.error("Erro ao apagar. Tente novamente.");
            }
          }
          return;
        }
      }

      setIsMultiSelectMode(true);
      setSelectedItems(new Set());
      return;
    }

    if (selectedItems.size === 0) {
      toast.error("Selecione pelo menos um item para apagar.");
      return;
    }

    const selectedCount = selectedItems.size;

    if (
      confirm(
        `Tem certeza que deseja apagar ${selectedCount} ${
          selectedCount === 1 ? "fornecedor" : "fornecedores"
        }? Esta ação não pode ser desfeita.`
      )
    ) {
      try {
        const deletePromises = Array.from(selectedItems).map(async (itemId) => {
          return fornecedorService.deleteFornecedor(itemId);
        });

        await Promise.all(deletePromises);

        setSelectedIndex(null);
        setSelectedItems(new Set());
        setIsMultiSelectMode(false);
        loadData();
        toast.success(
          `${selectedCount} ${
            selectedCount === 1 ? "fornecedor" : "fornecedores"
          } apagado${selectedCount === 1 ? "" : "s"} com sucesso!`
        );
      } catch (error: unknown) {
        console.error("Erro ao apagar em massa:", error);
        toast.error("Erro ao apagar em massa. Tente novamente.");
      }
    }
  };

  const handleItemSelect = (itemId: number) => {
    if (isMultiSelectMode) {
      setSelectedItems((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(itemId)) {
          newSet.delete(itemId);
        } else {
          newSet.add(itemId);
        }
        return newSet;
      });
    } else {
      const currentIndex = fornecedores.findIndex((item) => item.id === itemId);

      if (selectedIndex === currentIndex) {
        setSelectedIndex(null);
      } else {
        setSelectedIndex(currentIndex);
      }
    }
  };

  const handleCancelMultiSelect = () => {
    setIsMultiSelectMode(false);
    setSelectedItems(new Set());
  };

  const handleSearch = (value: string) => {
    console.log("Search change:", value);
    setSearchTerm(value);
    setCurrentPage(1);
    setSelectedIndex(null);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    setSelectedIndex(null);
  };

  const handleExport = () => {
    const rows = allFornecedores.map(f => ({
      nome: f.razao_social || "",
      documento: f.documento || "",
      estado: f.estado || "",
      email: f.email || "",
      status: (f.status as string) || "",
    }));
    exportToPDF({
      title: "Fornecedores",
      columns: [
        { header: "Nome", key: "nome" },
        { header: "Documento", key: "documento" },
        { header: "Estado", key: "estado" },
        { header: "Email", key: "email" },
        { header: "Status", key: "status" },
      ],
      rows,
      filename: "fornecedores.pdf",
    });
  };

  const selectedData =
    selectedIndex !== null ? fornecedores[selectedIndex] : null;

  const [fornecedorAttachments, setFornecedorAttachments] = useState<
    {
      id: number;
      filename: string;
      file_size?: number;
      content_type?: string;
      uploaded_at?: string;
    }[]
  >([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);

  const refreshAttachments = useCallback(async () => {
    if (selectedIndex !== null && selectedData?.id) {
      setLoadingAttachments(true);
      try {
        const attachments = await fornecedorService.getAttachments(
          selectedData.id
        );
        const mapped = attachments.map((att: FornecedorAttachment) => ({
          id: att.id ?? 0,
          filename: att.filename,
          file_size: att.file_size,
          content_type: att.content_type,
          uploaded_at: att.uploaded_at,
        }));
        setFornecedorAttachments(mapped);
      } catch (error) {
        console.error("Erro ao carregar anexos:", error);
        toast.error("Erro ao buscar anexos do fornecedor.");
        setFornecedorAttachments([]);
      } finally {
        setLoadingAttachments(false);
      }
    }
  }, [selectedIndex, selectedData]);

  useEffect(() => {
    let isCancelled = false;

    const fetchAttachments = async () => {
      if (selectedIndex !== null && selectedData?.id) {
        setLoadingAttachments(true);
        try {
          const attachments = await fornecedorService.getAttachments(
            selectedData.id
          );

          if (!isCancelled) {
            const mapped = attachments.map((att: FornecedorAttachment) => ({
              id: att.id ?? 0,
              filename: att.filename,
              file_size: att.file_size,
              content_type: att.content_type,
              uploaded_at: att.uploaded_at,
            }));
            setFornecedorAttachments(mapped);
          }
        } catch (error) {
          if (!isCancelled) {
            console.error("Erro ao carregar anexos:", error);
            toast.error("Erro ao buscar anexos do fornecedor.");
            setFornecedorAttachments([]);
          }
        } finally {
          if (!isCancelled) {
            setLoadingAttachments(false);
          }
        }
      } else {
        setFornecedorAttachments([]);
        setLoadingAttachments(false);
      }
    };

    fetchAttachments();

    return () => {
      isCancelled = true;
    };
  }, [selectedIndex, selectedData]);

  const selectedFornecedorData = useMemo(() => {
    if (selectedIndex !== null && selectedData) {
      return {
        id: selectedData.id,
        name: selectedData.razao_social || "",
        cnpj: selectedData.documento || "",
        address: selectedData.endereco || "",
        stateRegistration: selectedData.inscricao_estadual || "",
        numero: selectedData.numero || "",
        telefone: selectedData.telefone || "",
        email: selectedData.email || "",
        observacoes: selectedData.observacoes || "",
        attachments: fornecedorAttachments,
      };
    }
    return null;
  }, [selectedIndex, selectedData, fornecedorAttachments]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <>
      {/* Header com título e botão de alertas */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Fornecedores</h2>
          <p className="text-gray-300 text-sm mt-1">
            Gerencie seus fornecedores e parcerias
          </p>
        </div>
        
      </div>

      <CardTopoFornecedor
        onCadastrarNovo={handleCadastrarNovo}
        activeTab={activeTab}
        onTabChange={() => {}}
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
        onExport={handleExport}
      />

      {/* Container principal */}
      <motion.div
        className="bg-white rounded-[16px] p-6 space-y-4 h-full flex flex-col"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key="fornecedores"
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full"
          >
            <div
              className={
                selectedData && isDesktop
                  ? "lg:col-span-3 h-full flex flex-col"
                  : "lg:col-span-5 h-full flex flex-col"
              }
            >
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">
                    Carregando fornecedores...
                  </div>
                </div>
              ) : (
                <FornecedoresTable
                  fornecedores={fornecedores.map((fornecedor) => ({
                    id: fornecedor.id,
                    name: fornecedor.razao_social,
                    documento: fornecedor.documento,
                    estado: fornecedor.estado || "",
                    email: fornecedor.email || "",
                  }))}
                  selectedIndex={selectedIndex}
                  onRowClick={handleItemSelect}
                  isMultiSelectMode={isMultiSelectMode}
                  selectedItems={selectedItems}
                />
              )}
            </div>

            {isDesktop && selectedFornecedorData && (
              <div className="lg:col-span-2 h-full flex flex-col">
                <Card className="w-full h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-y-auto flex flex-col scrollbar-hide">
                  <CardContent className="flex-1">
                    <FornecedoresDetalhes
                      key={selectedFornecedorData.id}
                      fornecedor={selectedFornecedorData}
                      onEdit={() => setShowEditPopup("fornecedor")}
                      onAttachmentsUpdate={refreshAttachments}
                      showEditButton={false}
                      loading={loadingAttachments}
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            {!isDesktop && (
              <Drawer
                open={selectedIndex !== null}
                onOpenChange={(open) => {
                  if (!open) setSelectedIndex(null);
                }}
              >
                <DrawerContent>
                  {selectedFornecedorData && (
                    <>
                      <div className="p-4 overflow-y-auto flex-1 animate-in fade-in duration-300 scrollbar-hide">
                        <FornecedoresDetalhes
                          key={selectedFornecedorData.id}
                          fornecedor={selectedFornecedorData}
                          onEdit={() => setShowEditPopup("fornecedor")}
                          onAttachmentsUpdate={refreshAttachments}
                          showEditButton={true}
                          loading={loadingAttachments}
                        />
                      </div>
                    </>
                  )}
                </DrawerContent>
              </Drawer>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Pagination */}
        {!loading && (
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
          />
        )}
      </motion.div>

      {/* Popups */}
      <AnimatePresence>
        {showCadastroPopup === "fornecedor" && (
          <FornecedoresPopupRegister onClose={handleClosePopups} />
        )}
       {showEditPopup === "fornecedor" && selectedData && (
  <FornecedoresPopupRegister
    onClose={handleClosePopups}
    fornecedor={{
      id: selectedData.id,
      name: selectedData.razao_social || "",
      cnpj: selectedData.documento || "",
      address: `${selectedData.endereco || ''}${selectedData.numero ? `, ${selectedData.numero}` : ''}`,
      stateRegistration: selectedData.inscricao_estadual || "",
      contacts: [
        { type: "Telefone", value: selectedData.telefone || "" },
        { type: "Email", value: selectedData.email || "" },
        ...(selectedData.extra_contacts?.map(contact => ({
          type: contact.contact_type === 'phone' ? 'Telefone' : 
               contact.contact_type === 'email' ? 'Email' : 
               contact.contact_type === 'whatsapp' ? 'WhatsApp' : 'Telefone',
          value: contact.value
        })) || [])
      ],
      attachments: fornecedorAttachments.map(att => ({
        id: att.id,
        filename: att.filename,
        file_size: att.file_size
      })),
      contract: "Ativo",
      estado: selectedData.estado || "",
      observacoes: selectedData.observacoes || "",
      status: selectedData.status || 'Ativo'
    }}
  />
)}

        {showContractModal && (
          <ContractVisualizer onClose={() => setShowContractModal(false)} />
        )}
        {showContractsListModal && selectedFornecedorForContracts && (
          <ContractsListModal
            fornecedorId={selectedFornecedorForContracts.id}
            fornecedorName={selectedFornecedorForContracts.name}
            onClose={handleClosePopups}
          />
        )}
      </AnimatePresence>
    </>
  );
}

