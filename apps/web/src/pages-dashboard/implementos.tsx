"use client";

import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import React, { useState, useEffect } from "react";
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
import { ImplementsTable } from "@/components/frota/implements-table";
import { ImplementDetails } from "@/components/frota/implement-details";
import { NewImplementPopup } from "@/components/frota/new-implement-popup";
import CardTopo from "@/components/operations/card-topo";
import { implementService, Implement } from "@/lib/frota";
import { toast } from "sonner";
import { exportToPDF } from "@/lib/pdf-export";

export default function ImplementosPage() {
  const [implementsList, setImplementsList] = useState<Implement[]>([]);
  const [implementsListFilter, setImplementsListFilter] = useState<Implement[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showNewImplementPopup, setShowNewImplementPopup] = useState(false);
  const [editImplement, setEditImplement] = useState<Implement | null>(null);
  const [implementAttachments, setImplementAttachments] = useState<
    {
      id: number;
      filename: string;
      original_filename: string;
      file_size?: number;
      content_type?: string;
      uploaded_at?: string;
    }[]
  >([]);
  const [loadingImplementAttachments, setLoadingImplementAttachments] =
    useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  // Filter states
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Carregar implementos da API
  useEffect(() => {
    const loadImplements = async () => {
      setLoading(true);

      try {
        const data = await implementService.getImplements({
          limit: 100,
          search: searchTerm || undefined,
        });

        if (implementsListFilter.length === 0) {
          setImplementsListFilter(data);
        }

        setImplementsList(data);
      } catch (error: unknown) {
        console.error("Erro ao carregar implementos:", error);
        toast.error("Erro ao carregar implementos");
      } finally {
        setLoading(false);
      }
    };

    loadImplements();
  }, [searchTerm]);

  // Get unique models for filter
  const implementModels = Array.from(
    new Set(implementsListFilter.map((item) => item.modelo))
  ).sort();

  const selectedImplement =
    selectedIndex !== null ? implementsList[selectedIndex] : null;

  // Carregar anexos quando um implemento é selecionado
  useEffect(() => {
    let isCancelled = false;
    const fetchImplementAttachments = async () => {
      if (selectedIndex !== null) {
        const currentImplement = implementsList[selectedIndex];
        if (currentImplement?.id) {
          setLoadingImplementAttachments(true);
          try {
            const attachments = await implementService.getAttachments(
              currentImplement.id
            );
            if (!isCancelled) {
              setImplementAttachments(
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
            console.error("Erro ao carregar anexos do implemento:", error);
          } finally {
            if (!isCancelled) {
              setLoadingImplementAttachments(false);
            }
          }
        }
      }
    };

    fetchImplementAttachments();

    return () => {
      isCancelled = true;
    };
  }, [selectedIndex, implementsList]);

  const handleRowClick = (index: number) => {
    if (selectedIndex === index) {
      setSelectedIndex(null);
    } else {
      setSelectedIndex(index);
    }
  };

  const handleCadastrarNovo = () => {
    setShowNewImplementPopup(true);
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setSelectedIndex(null);
  };

  const handleModelFilter = (model: string | null) => {
    setSearchTerm(model);
    setSelectedIndex(null);
  };

  const handleEdit = () => {
    if (selectedImplement) {
      setEditImplement(selectedImplement);
    }
  };

  const handleDelete = async () => {
    if (selectedImplement) {
      if (
        confirm(
          `Tem certeza que deseja apagar o implemento ${selectedImplement.modelo} (chassi: ${selectedImplement.chassi})?`
        )
      ) {
        try {
          await implementService.deleteImplement(selectedImplement.id);
          toast.success("Implemento apagado com sucesso!");

          const updatedList = implementsList.filter(
            (i) => i.id !== selectedImplement.id
          );

          setImplementsList(updatedList);
          setImplementsListFilter(updatedList);
          setSelectedIndex(null);
        } catch {
          toast.error("Erro ao apagar implemento. Tente novamente.");
        }
      }
    }
  };

  const handleExport = () => {
    const rows = implementsList.map(i => ({
      modelo: i.modelo,
      placa: i.placa || '-',
      tipo: i.tipo,
      chassi: i.chassi,
      ano: i.ano || '-',
      veiculo: i.veiculo?.placa || '-',
    }));
    exportToPDF({
      title: "Implementos",
      columns: [
        { header: "Modelo", key: "modelo" },
        { header: "Placa", key: "placa" },
        { header: "Tipo", key: "tipo" },
        { header: "Chassi", key: "chassi" },
        { header: "Ano", key: "ano" },
        { header: "Veículo", key: "veiculo" },
      ],
      rows,
      filename: "implementos.pdf",
    });
  };

  const handleClosePopups = (shouldReload = false) => {
    setShowNewImplementPopup(false);
    setEditImplement(null);

    if (shouldReload) {
      const loadImplements = async () => {
        try {
          const data = await implementService.getImplements({ limit: 100 });
          setImplementsList(data);
        } catch (error: unknown) {
          console.error("Erro ao recarregar implementos:", error);
        }
      };
      loadImplements();
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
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
          <h2 className="text-2xl font-bold text-white">Implementos</h2>
          <p className="text-gray-300 text-sm mt-1">
            Gerencie os implementos da frota
          </p>
        </div>
        
      </div>

      <CardTopo
        onCadastrarNovo={handleCadastrarNovo}
        activeTab="implementos"
        onTabChange={() => {}}
        onEdit={handleEdit}
        isEditDisabled={selectedIndex === null}
        onDeleteSelected={handleDelete}
        onSearch={handleSearch}
        implementModels={implementModels}
        onModelFilter={handleModelFilter}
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
            key="implementos"
            variants={tableVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full"
          >
            <div
              className={
                selectedImplement && isDesktop
                  ? "lg:col-span-3 h-full flex flex-col"
                  : "lg:col-span-5 h-full flex flex-col"
              }
            >
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Carregando implementos...</div>
                </div>
              ) : (
                <ImplementsTable
                  implementItems={implementsList}
                  selectedIndex={selectedIndex}
                  onRowClick={handleRowClick}
                />
              )}
            </div>
            {isDesktop && selectedImplement && (
              <div className="lg:col-span-2 h-full flex flex-col">
                <Card className="w-full h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-y-auto flex flex-col scrollbar-hide">
                  <CardContent className="flex-1 px-6">
                    <ImplementDetails
                      key={selectedImplement.id}
                      implement={{
                        ...selectedImplement,
                        veiculo: selectedImplement.veiculo?.placa || "",
                        attachments: implementAttachments
                      }}
                      onEdit={() => setEditImplement(selectedImplement)}
                      loading={loadingImplementAttachments}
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
                  {selectedImplement && (
                    <>
                      <DrawerHeader>
                        <DrawerTitle>{selectedImplement.modelo}</DrawerTitle>
                        <DrawerDescription>
                          Chassi: {selectedImplement.chassi}
                        </DrawerDescription>
                      </DrawerHeader>
                      <div className="p-4 overflow-y-auto flex-1 animate-in fade-in duration-300 scrollbar-hide">
                        <ImplementDetails
                          key={selectedImplement.id}
                          implement={{
                            ...selectedImplement,
                            veiculo: selectedImplement.veiculo?.placa || "",
                            attachments: implementAttachments
                          }}
                          showEditButton={false}
                          loading={loadingImplementAttachments}
                        />
                      </div>
                      <DrawerFooter className="pt-2 space-y-2">
                        <DrawerClose asChild>
                          <button className="w-full bg-[#FD0544] hover:bg-[#e8004c] text-white py-2 rounded-lg">
                            Editar Implemento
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

      {/* Popups */}
      <AnimatePresence>
        {(showNewImplementPopup || editImplement) && (
          <NewImplementPopup
            onClose={() => handleClosePopups(true)}
            implementToEdit={editImplement}
          />
        )}
      </AnimatePresence>
    </>
  );
}
