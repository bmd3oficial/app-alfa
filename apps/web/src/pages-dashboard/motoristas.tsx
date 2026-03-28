"use client";

import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from 'framer-motion';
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
import { DriversTable } from "@/components/frota/drivers-table";
import { DriverDetails } from "@/components/frota/driver-details";
import { NewDriverPopup } from "@/components/frota/new-driver-popup";
import CardTopo from "@/components/operations/card-topo";
import { driverService, Driver } from "@/lib/frota";
import { toast } from "sonner";
import { exportToPDF } from "@/lib/pdf-export";

export default function MotoristasPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showNewDriverPopup, setShowNewDriverPopup] = useState(false);
  const [editDriver, setEditDriver] = useState<Driver | null>(null);
  const [driverAttachments, setDriverAttachments] = useState<{ id: number, filename: string, original_filename: string, file_size?: number, content_type?: string, uploaded_at?: string }[]>([]);
  const [loadingDriverAttachments, setLoadingDriverAttachments] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  // Filter states
  const [showActive, setShowActive] = useState(true);
  const [showInactive, setShowInactive] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Carregar motoristas da API
  useEffect(() => {
    const loadDrivers = async () => {
      setLoading(true);
      try {
        let statusFilter: string | undefined = undefined;
        if (showActive && !showInactive) {
          statusFilter = 'Ativo';
        } else if (!showActive && showInactive) {
          statusFilter = 'Inativo';
        }

        const data = await driverService.getDrivers({
          limit: 100,
          status: statusFilter,
          search: searchTerm || undefined
        });
        setDrivers(data);
      } catch (error: unknown) {
        console.error('Erro ao carregar motoristas:', error);
        toast.error('Erro ao carregar motoristas');
      } finally {
        setLoading(false);
      }
    };
    loadDrivers();
  }, [showActive, showInactive, searchTerm]);

  const selectedDriver = selectedIndex !== null ? drivers[selectedIndex] : null;

  // Carregar anexos quando um motorista é selecionado
  useEffect(() => {
    let isCancelled = false;
    const fetchDriverAttachments = async () => {
      if (selectedIndex !== null) {
        const currentDriver = drivers[selectedIndex];
        if (currentDriver?.id) {
          setLoadingDriverAttachments(true);
          try {
            const attachments = await driverService.getAttachments(currentDriver.id);
            if (!isCancelled) {
              setDriverAttachments(attachments.map((att: any) => ({
                id: att.id ?? 0,
                filename: att.filename || att.original_filename,
                original_filename: att.original_filename || att.filename,
                file_size: att.file_size,
                content_type: att.content_type,
                uploaded_at: att.uploaded_at
              })));
            }
          } catch (error) {
            console.error('Erro ao carregar anexos do motorista:', error);
          } finally {
            if (!isCancelled) {
              setLoadingDriverAttachments(false);
            }
          }
        }
      }
    };

    fetchDriverAttachments();

    return () => {
      isCancelled = true;
    };
  }, [selectedIndex, drivers]);

  const handleRowClick = (index: number) => {
    if (selectedIndex === index) {
      setSelectedIndex(null);
    } else {
      setSelectedIndex(index);
    }
  };

  const handleCadastrarNovo = () => {
    setShowNewDriverPopup(true);
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setSelectedIndex(null);
  };

  const handleFilterChange = (newShowActive: boolean, newShowInactive: boolean) => {
    setShowActive(newShowActive);
    setShowInactive(newShowInactive);
    setSelectedIndex(null);
  };

  const handleEdit = () => {
    if (selectedDriver) {
      setEditDriver(selectedDriver);
    }
  };

  const handleDelete = async () => {
    if (selectedDriver) {
      if (confirm(`Tem certeza que deseja apagar o motorista ${selectedDriver.nome} (CNH: ${selectedDriver.cnh})?`)) {
        try {
          await driverService.deleteDriver(selectedDriver.id);
          toast.success("Motorista apagado com sucesso!");
          setDrivers(drivers.filter(d => d.id !== selectedDriver.id));
          setSelectedIndex(null);
        } catch {
          toast.error("Erro ao apagar motorista. Tente novamente.");
        }
      }
    }
  };

  const handleClosePopups = (shouldReload = false) => {
    setShowNewDriverPopup(false);
    setEditDriver(null);

    if (shouldReload) {
      const loadDrivers = async () => {
        try {
          const data = await driverService.getDrivers({ limit: 100 });
          setDrivers(data);
        } catch (error: unknown) {
          console.error('Erro ao recarregar motoristas:', error);
        }
      };
      loadDrivers();
    }
  };

  const handleExport = () => {
    const rows = drivers.map(d => ({
      nome: d.nome,
      cnh: d.cnh,
      laudo: d.laudo_toxicologico,
      vencimento_cnh: d.vencimento_cnh ? new Date(d.vencimento_cnh).toLocaleDateString('pt-BR') : '-',
      status: d.status || 'Ativo',
    }));
    exportToPDF({
      title: "Motoristas",
      columns: [
        { header: "Nome", key: "nome" },
        { header: "CNH", key: "cnh" },
        { header: "Laudo Toxicológico", key: "laudo" },
        { header: "Venc. CNH", key: "vencimento_cnh" },
        { header: "Status", key: "status" },
      ],
      rows,
      filename: "motoristas.pdf",
    });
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
          <h2 className="text-2xl font-bold text-white">Motoristas</h2>
          <p className="text-gray-300 text-sm mt-1">Gerencie os motoristas da frota</p>
        </div>
        
      </div>

      <CardTopo
        onCadastrarNovo={handleCadastrarNovo}
        activeTab="motoristas"
        onTabChange={() => { }}
        onEdit={handleEdit}
        isEditDisabled={selectedIndex === null}
        onDeleteSelected={handleDelete}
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
            key="motoristas"
            variants={tableVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full"
          >
            <div className={selectedDriver && isDesktop ? "lg:col-span-3 h-full flex flex-col" : "lg:col-span-5 h-full flex flex-col"}>
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Carregando motoristas...</div>
                </div>
              ) : (
                <DriversTable
                  drivers={drivers}
                  selectedIndex={selectedIndex}
                  onRowClick={handleRowClick}
                />
              )}
            </div>
            {isDesktop && selectedDriver && (
              <div className="lg:col-span-2 h-full flex flex-col">
                <Card className="w-full h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-y-auto flex flex-col scrollbar-hide">
                  <CardContent className="flex-1 px-6">
                    <DriverDetails
                      key={selectedDriver.id}
                      driver={selectedDriver}
                      onEdit={() => setEditDriver(selectedDriver)}
                      attachments={driverAttachments}
                      loadingAttachments={loadingDriverAttachments}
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
                  {selectedDriver && (
                    <>
                      <DrawerHeader>
                        <DrawerTitle>{selectedDriver.nome}</DrawerTitle>
                        <DrawerDescription>
                          CNH: {selectedDriver.cnh}
                        </DrawerDescription>
                      </DrawerHeader>
                      <div className="p-4 overflow-y-auto flex-1 animate-in fade-in duration-300 scrollbar-hide">
                        <DriverDetails
                          key={selectedDriver.id}
                          driver={selectedDriver}
                          showEditButton={false}
                          attachments={driverAttachments}
                          loadingAttachments={loadingDriverAttachments}
                        />
                      </div>
                      <DrawerFooter className="pt-2 space-y-2">
                        <DrawerClose asChild>
                          <button className="w-full bg-[#FD0544] hover:bg-[#e8004c] text-white py-2 rounded-lg">
                            Editar Motorista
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
     {showNewDriverPopup && (
    <NewDriverPopup onClose={() => handleClosePopups(true)} />
  )}
  {editDriver && (
    <NewDriverPopup
      onClose={() => handleClosePopups(true)}
      driverToEdit={editDriver}  
    />
  )}
</AnimatePresence>
    </>
  );
}