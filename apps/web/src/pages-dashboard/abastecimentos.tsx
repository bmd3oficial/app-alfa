"use client";

import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import React from "react";
import { useState, useEffect } from "react";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer";
import { SuppliesTable } from "@/components/frota/supplies-table";
import { SupplyDetails } from "@/components/frota/supply-details";
import { NewSupplyPopup } from "@/components/frota/new-supply-popup";
import CardTopoAbastecimento from "@/components/operations/card-topo-abastecimento";
import { supplyService, Supply } from "@/lib/supply";
import { toast } from "sonner";
import { costCenterService, CostCenter } from "@/lib/parametros"; // ADICIONE ESTE IMPORT
import { exportToPDF } from "@/lib/pdf-export";

export default function AbastecimentosPage() {
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showNewSupplyPopup, setShowNewSupplyPopup] = useState(false);
  const [editSupply, setEditSupply] = useState<Supply | null>(null);
  const [supplyAttachments, setSupplyAttachments] = useState<
    {
      id: number;
      filename: string;
      original_filename: string;
      file_size?: number;
      content_type?: string;
      uploaded_at?: string;
    }[]
  >([]);
  const [loadingSupplyAttachments, setLoadingSupplyAttachments] =
    useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  // Filter states
  const [showActive, setShowActive] = useState(true);
  const [showInactive, setShowInactive] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Estados para centros de custo
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [selectedCostCenterId, setSelectedCostCenterId] = useState<number | null>(null);

  // Carregar centros de custo
  useEffect(() => {
    const loadCostCenters = async () => {
      try {
        const costCentersData = await costCenterService.getCostCenters({
          limit: 1000,
          is_active: true
        });
        setCostCenters(costCentersData);
      } catch (error) {
        console.error("Erro ao carregar centros de custo:", error);
        toast.error("Erro ao carregar centros de custo");
      }
    };

    loadCostCenters();
  }, []);

  const handleCostCenterChange = (costCenterId: number | null) => {
    setSelectedCostCenterId(costCenterId);
    console.log("Centro de custo selecionado:", costCenterId);
  };

  // Carregar abastecimentos da API
  useEffect(() => {
    const loadSupplies = async () => {
      setLoading(true);
      try {
        let statusFilter: string | undefined = undefined;
        if (showActive && !showInactive) {
          statusFilter = "Ativo";
        } else if (!showActive && showInactive) {
          statusFilter = "Inativo";
        }

        const data = await supplyService.getSupplies({
          limit: 100,
          status: statusFilter,
          search: searchTerm || undefined,
          cost_center_id: selectedCostCenterId || undefined, 
        });
        setSupplies(data);
      } catch (error: unknown) {
        console.error("Erro ao carregar abastecimentos:", error);
        toast.error("Erro ao carregar abastecimentos");
      } finally {
        setLoading(false);
      }
    };
    loadSupplies();
  }, [showActive, showInactive, searchTerm, selectedCostCenterId]);

  const selectedSupply =
    supplies.find((supply) => supply.id === selectedId) || null;

  // Carregar anexos quando um abastecimento é selecionado
  useEffect(() => {
    let isCancelled = false;
    const fetchSupplyAttachments = async () => {
      if (selectedId !== null) {
        const currentSupply = supplies[selectedId];
        if (currentSupply?.id) {
          setLoadingSupplyAttachments(true);
          try {
            const attachments = await supplyService.getAttachments(
              currentSupply.id
            );
            if (!isCancelled) {
              setSupplyAttachments(
                attachments.map((att: any) => ({
                  id: att.id ?? 0,
                  filename: att.filename || att.original_filename,
                  original_filename: att.original_filename || att.filename,
                  file_size: att.file_size,
                  content_type: att.content_type,
                  uploaded_at: att.uploaded_at,
                }))
              );
            }
          } catch (error) {
            console.error("Erro ao carregar anexos do abastecimento:", error);
          } finally {
            if (!isCancelled) {
              setLoadingSupplyAttachments(false);
            }
          }
        }
      }
    };

    fetchSupplyAttachments();

    return () => {
      isCancelled = true;
    };
  }, [selectedId, supplies]);

  const handleRowClick = (id: number) => {
    if (selectedId === id) {
      setSelectedId(null);
    } else {
      setSelectedId(id);
    }
  };

  const handleCadastrarNovo = () => {
    setShowNewSupplyPopup(true);
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setSelectedId(null);
  };

  const handleFilterChange = (
    newShowActive: boolean,
    newShowInactive: boolean
  ) => {
    setShowActive(newShowActive);
    setShowInactive(newShowInactive);
    setSelectedId(null);
  };

  const handleEdit = () => {
    if (selectedSupply) {
      setEditSupply({
        ...selectedSupply,
        fornecedor: selectedSupply.fornecedor || "",
        data_hora:
          selectedSupply.data_hora || new Date().toISOString().slice(0, 16),
        placa: selectedSupply.placa || "",
        motorista: selectedSupply.motorista || "",
        km: selectedSupply.km?.toString() || "0",
        cliente: selectedSupply.cliente || "",
        anexos: selectedSupply.anexos || "",
      });
      setShowNewSupplyPopup(true);
    }
  };

  const handleDelete = async () => {
    if (selectedSupply) {
      if (
        confirm(
          `Tem certeza que deseja apagar o abastecimento do fornecedor ${selectedSupply.fornecedor}?`
        )
      ) {
        try {
          await supplyService.deleteSupply(selectedSupply.id);
          toast.success("Abastecimento apagado com sucesso!");
          setSupplies(supplies.filter((s) => s.id !== selectedSupply.id));
          setSelectedId(null);
        } catch {
          toast.error("Erro ao apagar abastecimento. Tente novamente.");
        }
      }
    }
  };

  const handleClosePopups = (shouldReload = false) => {
    setShowNewSupplyPopup(false);
    setEditSupply(null);

    if (shouldReload) {
      const loadSupplies = async () => {
        try {
          const data = await supplyService.getSupplies({ limit: 100 });
          setSupplies(data);
        } catch (error: unknown) {
          console.error("Erro ao recarregar abastecimentos:", error);
        }
      };
      loadSupplies();
    }
  };

  const formatDateTime = (dataHora: string) => {
    try {
      const date = new Date(dataHora);
      return date.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dataHora;
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const handleExport = () => {
    const rows = supplies.map(s => ({
      fornecedor: s.fornecedor,
      data_hora: (() => { try { return new Date(s.data_hora).toLocaleString('pt-BR'); } catch { return s.data_hora; }})(),
      placa: s.placa,
      motorista: s.motorista,
      km: s.km,
      cliente: s.cliente || '-',
    }));
    exportToPDF({
      title: "Abastecimentos",
      columns: [
        { header: "Fornecedor", key: "fornecedor" },
        { header: "Data/Hora", key: "data_hora" },
        { header: "Placa", key: "placa" },
        { header: "Motorista", key: "motorista" },
        { header: "KM", key: "km" },
        { header: "Cliente", key: "cliente" },
      ],
      rows,
      filename: "abastecimentos.pdf",
    });
  };

  const tableVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
  };

  return (
    <>
      {/* Header com título e botão de alertas */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Abastecimentos</h2>
          <p className="text-gray-300 text-sm mt-1">
            Gerencie os abastecimentos da frota
          </p>
        </div>
        
      </div>

      <CardTopoAbastecimento
  onCadastrarNovo={handleCadastrarNovo}
  activeTab="abastecimentos"
  onTabChange={() => {}}
  onEdit={handleEdit}
  isEditDisabled={selectedId === null}
  onDeleteSelected={handleDelete}
  onSearch={handleSearch}
  showActive={showActive}
  showInactive={showInactive}
  onFilterChange={handleFilterChange}
 costCenters={costCenters}
  selectedCostCenterId={selectedCostCenterId}
  onCostCenterChange={handleCostCenterChange}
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
            key="abastecimentos"
            variants={tableVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4"
          >
            <div
              className={
                selectedSupply && isDesktop ? "lg:col-span-3" : "lg:col-span-5"
              }
            >
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">
                    Carregando abastecimentos...
                  </div>
                </div>
              ) : (
                <SuppliesTable
                  supplies={supplies}
                  selectedId={selectedId}
                  onRowClick={handleRowClick}
                  isMultiSelectMode={false}
                  selectedItems={new Set()}
                />
              )}
            </div>
            {isDesktop && selectedSupply && (
              <div className="lg:col-span-2">
                <Card className="w-full h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-y-auto flex flex-col scrollbar-hide">
                  <CardContent className="flex-1 px-6">
                    <SupplyDetails
                      key={selectedSupply.id}
                      supply={selectedSupply}
                      loading={loadingSupplyAttachments}
                    />
                  </CardContent>
                </Card>
              </div>
            )}
            {!isDesktop && (
              <Drawer
                open={selectedId !== null}
                onOpenChange={(open) => {
                  if (!open) setSelectedId(null);
                }}
              >
                <DrawerContent>
                  {selectedSupply && (
                    <>
                      <DrawerHeader>
                        <DrawerTitle>{selectedSupply.fornecedor}</DrawerTitle>
                        <DrawerDescription>
                          Data e Hora:{" "}
                          {formatDateTime(selectedSupply.data_hora)}
                        </DrawerDescription>
                      </DrawerHeader>
                      <div className="p-4 overflow-y-auto flex-1 animate-in fade-in duration-300 scrollbar-hide">
                        <SupplyDetails
                          key={selectedSupply.id}
                          supply={selectedSupply}
                          loading={loadingSupplyAttachments}
                        />
                      </div>
                      <DrawerFooter className="pt-2 space-y-2">
                        <DrawerClose asChild>
                          <button
                            className="w-full bg-[#FD0544] hover:bg-[#e8004c] text-white py-2 rounded-lg"
                            onClick={handleEdit}
                          >
                            Editar Abastecimento
                          </button>
                        </DrawerClose>
                        <DrawerClose asChild>
                          <button className="w-full border border-gray-300 text-gray-700 py-2 rounded-lg">
                            Fechar
                          </button>
                        </DrawerClose>
                      </DrawerFooter>
                    </>
                  )}
                </DrawerContent>
              </Drawer>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {showNewSupplyPopup && (
          <NewSupplyPopup onClose={() => handleClosePopups(true)} />
        )}

        {editSupply && (
          <NewSupplyPopup
            onClose={() => handleClosePopups(true)}
            supplyToEdit={editSupply}
          />
        )}
      </AnimatePresence>
    </>
  );
}
