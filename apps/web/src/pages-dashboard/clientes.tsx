"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { FaGripLinesVertical } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

import ClientesDetalhes, {
  ClientDetailsData,
} from "@/components/operations/clientes-detalhes";
import CardTopo from "@/components/operations/card-topo";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import ClientsTable from "@/components/operations/clients-table";
import ClientPopupRegister from "@/components/operations/client-popup-register";
import FornecedoresPopupRegister from "@/components/operations/fornecedores-popup-register";
import ContractVisualizer from "@/components/operations/contract-visualizer";
import Pagination from "@/components/ui/pagination";
import { clientService, Client, ClientAttachment } from "@/lib/clients";
import { fornecedorService, Fornecedor } from "@/lib/operations";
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

export default function ClientesPage() {
  const [activeTab] = useState<"clientes" | "fornecedores">("clientes");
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

  const [allClients, setAllClients] = useState<Client[]>([]);

  // Data states
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Filter states - por padrão mostra todos os registros
  const [showActive, setShowActive] = useState(true);
  const [showInactive, setShowInactive] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const totalItems = allClients.length;
  const itemsPerPage = 10;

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

      const response = await clientService.getClients({
        search: searchTerm || undefined,
        status: statusFilter,
        limit: 1000,
      });

      if (Array.isArray(response)) {
        setAllClients(response);
      } else {
        setAllClients(response.items || []);
      }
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
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setClients(allClients.slice(startIndex, endIndex));
  }, [allClients, currentPage, itemsPerPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCadastrarNovo = () => {
    setShowCadastroPopup("client");
  };

  const handleEdit = () => {
    if (selectedIndex === null) return;
    setShowEditPopup("client");
  };

  const handleClosePopups = (shouldReload = false) => {
    setShowCadastroPopup(null);
    setShowEditPopup(null);
    setShowContractModal(false);

    if (shouldReload) {
      loadData();
    }
  };

  const handleDeleteSelected = async () => {
    if (!isMultiSelectMode) {
      if (selectedIndex !== null) {
        const selectedItem = clients[selectedIndex];
        if (selectedItem) {
          const itemType = activeTab === "clientes" ? "cliente" : "fornecedor";
          if (confirm(`Tem certeza que deseja apagar este ${itemType}?`)) {
            try {
              if (activeTab === "clientes") {
                await clientService.deleteClient(selectedItem.id);
                toast.success("Cliente apagado com sucesso!");
              } else {
                await fornecedorService.deleteFornecedor(selectedItem.id);
                toast.success("Fornecedor apagado com sucesso!");
              }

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

    const itemType = activeTab === "clientes" ? "cliente" : "fornecedor";
    const itemTypePlural =
      activeTab === "clientes" ? "clientes" : "fornecedores";
    const selectedCount = selectedItems.size;

    if (
      confirm(
        `Tem certeza que deseja apagar ${selectedCount} ${
          selectedCount === 1 ? itemType : itemTypePlural
        }? Esta ação não pode ser desfeita.`
      )
    ) {
      try {
        const deletePromises = Array.from(selectedItems).map(async (itemId) => {
          if (activeTab === "clientes") {
            return clientService.deleteClient(itemId);
          } else {
            return fornecedorService.deleteFornecedor(itemId);
          }
        });

        await Promise.all(deletePromises);

        setSelectedIndex(null);
        setSelectedItems(new Set());
        setIsMultiSelectMode(false);

        loadData();

        toast.success(
          `${selectedCount} ${
            selectedCount === 1 ? itemType : itemTypePlural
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
      const currentIndex = clients.findIndex((item) => item.id === itemId);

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

  const handleFilterChange = (
    newShowActive: boolean,
    newShowInactive: boolean
  ) => {
    console.log("Filter change:", { newShowActive, newShowInactive });
    setShowActive(newShowActive);
    setShowInactive(newShowInactive);
    setCurrentPage(1);
    setSelectedIndex(null);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    setSelectedIndex(null);
  };

  const handleExport = () => {
    const rows = allClients.map(c => ({
      nome: c.razao_social || "",
      cnpj: c.cnpj || "",
      estado: c.estado || "",
      email: c.email || "",
      cidade: c.cidade || "",
      cep: c.cep || "",
      status: (c.status as string) || "",
    }));
    exportToPDF({
      title: "Clientes",
      columns: [
        { header: "Nome", key: "nome" },
        { header: "CNPJ", key: "cnpj" },
        { header: "Estado", key: "estado" },
        { header: "Email", key: "email" },
        { header: "Cidade", key: "cidade" },
        { header: "CEP", key: "cep" },
        { header: "Status", key: "status" },
      ],
      rows,
      filename: "clientes.pdf",
    });
  };

  const selectedData = selectedIndex !== null ? clients[selectedIndex] : null;

  const [clientAttachments, setClientAttachments] = useState<
    {
      id: number;
      filename: string;
      file_size?: number;
      content_type?: string;
      uploaded_at?: string;
    }[]
  >([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);

  // Function to refresh attachments
  const refreshAttachments = useCallback(async () => {
    if (selectedIndex !== null && activeTab === "clientes") {
      const currentClient = clients[selectedIndex];
      if (currentClient?.id) {
        setLoadingAttachments(true);
        try {
          const attachments = await clientService.getAttachments(
            currentClient.id
          );
          const mapped = attachments.map((att: ClientAttachment) => ({
            id: att.id ?? 0,
            filename: att.filename,
            file_size: att.file_size,
            content_type: att.content_type,
            uploaded_at: att.uploaded_at,
          }));

          setClientAttachments(mapped);
        } catch (error) {
          console.error("Erro ao carregar anexos:", error);
          toast.error("Erro ao buscar anexos do cliente.");
          setClientAttachments([]);
        } finally {
          setLoadingAttachments(false);
        }
      }
    }
  }, [selectedIndex, activeTab, clients]);

  useEffect(() => {
    let isCancelled = false;

    const fetchAttachments = async () => {
      if (selectedIndex !== null && activeTab === "clientes") {
        const currentClient = clients[selectedIndex];
        if (currentClient?.id) {
          setLoadingAttachments(true);
          try {
            const attachments = await clientService.getAttachments(
              currentClient.id
            );

            if (!isCancelled) {
              const mapped = attachments.map((att: ClientAttachment) => ({
                id: att.id ?? 0,
                filename: att.filename,
                file_size: att.file_size,
                content_type: att.content_type,
                uploaded_at: att.uploaded_at,
              }));

              setClientAttachments(mapped);
            }
          } catch (error) {
            if (!isCancelled) {
              console.error("Erro ao carregar anexos:", error);
              toast.error("Erro ao buscar anexos do cliente.");
              setClientAttachments([]);
            }
          } finally {
            if (!isCancelled) {
              setLoadingAttachments(false);
            }
          }
        }
      } else {
        setClientAttachments([]);
        setLoadingAttachments(false);
      }
    };

    fetchAttachments();

    return () => {
      isCancelled = true;
    };
  }, [selectedIndex, activeTab, clients]);

  const selectedClientData: ClientDetailsData | null = useMemo(() => {
    if (selectedIndex !== null && activeTab === "clientes") {
      const baseClient = clients[selectedIndex];
      if (baseClient) {
        return {
          id: baseClient.id,
          name: baseClient.razao_social || "",
          cnpj: baseClient.cnpj || "",
          address: `${baseClient.endereco || ""}, ${baseClient.numero || ""}, ${
            baseClient.bairro || ""
          }, ${baseClient.cidade || ""} - ${baseClient.estado || ""}`,
          inscricao_estadual: baseClient.inscricao_estadual || "",
          contacts: [
            { type: "Telefone", value: baseClient.telefone || "" },
            { type: "Email", value: baseClient.email || "" },
            ...(baseClient.extra_contacts?.map((contact) => ({
              type:
                contact.contact_type === "phone"
                  ? "Telefone"
                  : contact.contact_type === "email"
                  ? "Email"
                  : contact.contact_type === "whatsapp"
                  ? "WhatsApp"
                  : contact.contact_type,
              value: contact.value,
            })) || []),
          ],
          attachments: clientAttachments,
        };
      }
    }
    return null;
  }, [selectedIndex, activeTab, clients, clientAttachments]);

  const selectedFornecedorData =
    selectedIndex !== null &&
    selectedData &&
    activeTab === "fornecedores" &&
    "documento" in selectedData
      ? {
          id: (selectedData as Fornecedor).id,
          name: (selectedData as Fornecedor).razao_social || "",
          cnpj: (selectedData as Fornecedor).documento || "",
          address: (selectedData as Fornecedor).endereco || "",
          inscricao_estadual:
            (selectedData as Fornecedor).inscricao_estadual || "",
          estado: (selectedData as Fornecedor).estado || "",
          numero: (selectedData as Fornecedor).numero || "",
          telefone: (selectedData as Fornecedor).telefone || "",
          email: (selectedData as Fornecedor).email || "",
          observacoes: (selectedData as Fornecedor).observacoes || "",
          contacts: [
            {
              type: "Telefone",
              value: (selectedData as Fornecedor).telefone || "",
            },
            { type: "Email", value: (selectedData as Fornecedor).email || "" },
          ],
          attachments: [],
        }
      : null;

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
          <h2 className="text-2xl font-bold text-white">Clientes</h2>
          <p className="text-gray-300 text-sm mt-1">
            Gerencie seus clientes e informações
          </p>
        </div>
        
      </div>

      <CardTopo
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

      <motion.div
        className="bg-white rounded-[16px] p-6 space-y-4 h-full flex flex-col"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={itemVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full"
          >
            <div
              className={
                selectedClientData && isDesktop
                  ? "lg:col-span-3 h-full flex flex-col"
                  : "lg:col-span-5 h-full flex flex-col"
              }
            >
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Carregando clientes...</div>
                </div>
              ) : (
                <ClientsTable
                  clients={clients.map((client) => ({
                    id: client.id,
                    name: client.razao_social || "",
                    cnpj: client.cnpj || "",
                    estado: client.estado || "",
                    email: client.email || "",
                    contract: client.status as "Ativo" | "Inativo",
                    state: client.estado || "",
                    cidade: client.cidade || "",
                    cep: client.cep || "",
                  }))}
                  selectedIndex={selectedIndex}
                  onRowClick={handleItemSelect}
                  isMultiSelectMode={isMultiSelectMode}
                  selectedItems={selectedItems}
                />
              )}
            </div>

            {isDesktop && selectedClientData && (
              <div className="lg:col-span-2 h-full flex flex-col">
                <Card className="w-full h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-y-auto flex flex-col scrollbar-hide">
                  <CardContent className="flex-1">
                    <ClientesDetalhes
                      key={selectedClientData.id}
                      client={selectedClientData}
                      onEdit={() => setShowEditPopup("client")}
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
                  {selectedClientData && (
                    <div className="p-4 overflow-y-auto flex-1 animate-in fade-in duration-300 scrollbar-hide">
                      <ClientesDetalhes
                        key={selectedClientData.id}
                        client={selectedClientData}
                        onEdit={() => setShowEditPopup("client")}
                        onAttachmentsUpdate={refreshAttachments}
                        showEditButton={true}
                        loading={loadingAttachments}
                      />
                    </div>
                  )}
                </DrawerContent>
              </Drawer>
            )}
          </motion.div>
        </AnimatePresence>
        {!loading && (
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
          />
        )}
      </motion.div>

      <AnimatePresence>
        {showCadastroPopup === "client" && (
          <ClientPopupRegister onClose={handleClosePopups} />
        )}

        {showEditPopup === "client" && selectedClientData && (
          <ClientPopupRegister
            onClose={handleClosePopups}
            client={selectedClientData}
          />
        )}

        {showCadastroPopup === "fornecedor" && (
          <FornecedoresPopupRegister onClose={handleClosePopups} />
        )}

        {showEditPopup === "fornecedor" && selectedFornecedorData && (
          <FornecedoresPopupRegister
            onClose={handleClosePopups}
            fornecedor={{
              ...selectedFornecedorData,
              id: (selectedData as Fornecedor).id,
              contacts: [
                { type: "Telefone", value: selectedFornecedorData.telefone },
                { type: "Email", value: selectedFornecedorData.email },
              ],
              contract: "Ativo",
              estado: selectedFornecedorData.estado,
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showContractModal && (
          <ContractVisualizer onClose={handleClosePopups} />
        )}
      </AnimatePresence>
    </>
  );
}
