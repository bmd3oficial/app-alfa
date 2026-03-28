"use client";

import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from 'framer-motion';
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
import { VehiclesTable } from "@/components/frota/vehicles-table";
import { VehicleDetails } from "@/components/frota/vehicle-details";
import { NewVehiclePopup } from "@/components/frota/new-vehicle-popup";
import IpvaFilter from "@/components/operations/ipva-filter";
import { vehicleService, Vehicle } from "@/lib/frota";
import { toast } from "sonner";
import { exportToPDF } from "@/lib/pdf-export";

interface Vehicle {
  id: string;
  modelo: string;
  placa: string;
  status: string; // 'Ativo' | 'Inativo'
  status_ipva: 'Pago' | 'Pendente' | 'Isento' | 'Parcelado';
}

export default function VeiculosPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showNewVehiclePopup, setShowNewVehiclePopup] = useState(false);
  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  // Filter states
  const [ipvaFilters, setIpvaFilters] = useState({
    showPaid: true,
    showPending: true,
    showExempt: true,
    showInstallments: true,
  });
  const [searchTerm, setSearchTerm] = useState('');

  // Carregar veículos da API
  useEffect(() => {
    const loadVehicles = async () => {
      setLoading(true);
      try {
        const data = await vehicleService.getVehicles({
          limit: 100,
          search: searchTerm || undefined,
        });

        // Filtrar localmente com base no status_ipva
        const filteredData = data.filter((vehicle) => {
          const matchesSearch = searchTerm
            ? vehicle.modelo.toLowerCase().includes(searchTerm.toLowerCase()) ||
              vehicle.placa.toLowerCase().includes(searchTerm.toLowerCase())
            : true;

          const matchesIpvaStatus =
            (ipvaFilters.showPaid && vehicle.status_ipva === 'Pago') ||
            (ipvaFilters.showPending && vehicle.status_ipva === 'Pendente') ||
            (ipvaFilters.showExempt && vehicle.status_ipva === 'Isento') ||
            (ipvaFilters.showInstallments && vehicle.status_ipva === 'Parcelado');

          return matchesSearch && (ipvaFilters.showPaid || ipvaFilters.showPending || ipvaFilters.showExempt || ipvaFilters.showInstallments ? matchesIpvaStatus : true);
        });

        setVehicles(filteredData);
      } catch (error: unknown) {
        console.error('Erro ao carregar veículos:', error);
        toast.error('Erro ao carregar veículos');
      } finally {
        setLoading(false);
      }
    };
    loadVehicles();
  }, [ipvaFilters, searchTerm]);

  const selectedVehicle = selectedIndex !== null ? vehicles[selectedIndex] : null;

  const handleRowClick = (index: number) => {
    if (selectedIndex === index) {
      setSelectedIndex(null);
    } else {
      setSelectedIndex(index);
    }
  };

  const handleCadastrarNovo = () => {
    setShowNewVehiclePopup(true);
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setSelectedIndex(null);
  };

  const handleFilterChange = (newFilters: {
    showPaid: boolean;
    showPending: boolean;
    showExempt: boolean;
    showInstallments: boolean;
  }) => {
    setIpvaFilters(newFilters);
    setSelectedIndex(null);
  };

  const handleExport = () => {
    const rows = vehicles.map(v => ({
      modelo: v.modelo,
      montadora: (v as any).montadora ?? '-',
      placa: v.placa,
      chassi: (v as any).chassi ?? '-',
      status: v.status,
      ipva: v.status_ipva,
    }));
    exportToPDF({
      title: "Veículos",
      columns: [
        { header: "Modelo", key: "modelo" },
        { header: "Montadora", key: "montadora" },
        { header: "Placa", key: "placa" },
        { header: "Chassi", key: "chassi" },
        { header: "Status", key: "status" },
        { header: "IPVA", key: "ipva" },
      ],
      rows,
      filename: "veiculos.pdf",
    });
  };

const handleEdit = () => {
  if (selectedVehicle) {
    const vehicleToEdit: VehicleToEdit = {
      id: parseInt(selectedVehicle.id),
      montadora: selectedVehicle.montadora || "",
      modelo: selectedVehicle.modelo,
      ano: selectedVehicle.ano || undefined,
      placa: selectedVehicle.placa,
      chassi: selectedVehicle.chassi || "",
      renavam: selectedVehicle.renavam || "",
      status_ipva: selectedVehicle.status_ipva,
      status_antt: selectedVehicle.status_antt || "",  // Adicionado
      status_tacografo: selectedVehicle.status_tacografo || "",  // Adicionado
      data_vencimento: selectedVehicle.data_vencimento || undefined,
      data_vencimento2: selectedVehicle.data_vencimento2 || undefined,
      data_vencimento3: selectedVehicle.data_vencimento3 || undefined,
      observacoes: selectedVehicle.observacoes || "",
      status: selectedVehicle.status,
    };
    console.log("Veículo para edição:", vehicleToEdit);
    setEditVehicle(vehicleToEdit);
  }
};

  const handleDelete = async () => {
    if (selectedVehicle) {
      if (confirm(`Tem certeza que deseja apagar o veículo ${selectedVehicle.modelo} (${selectedVehicle.placa})?`)) {
        try {
          await vehicleService.deleteVehicle(selectedVehicle.id);
          toast.success("Veículo apagado com sucesso!");
          setVehicles(vehicles.filter(v => v.id !== selectedVehicle.id));
          setSelectedIndex(null);
        } catch {
          toast.error("Erro ao apagar veículo. Tente novamente.");
        }
      }
    }
  };

  const handleClosePopups = (shouldReload = false) => {
    setShowNewVehiclePopup(false);
    setEditVehicle(null);

    if (shouldReload) {
      const loadVehicles = async () => {
        try {
          const data = await vehicleService.getVehicles({ limit: 100 });
          setVehicles(data);
        } catch (error: unknown) {
          console.error('Erro ao recarregar veículos:', error);
        }
      };
      loadVehicles();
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
          <h2 className="text-2xl font-bold text-white">Veículos</h2>
          <p className="text-gray-300 text-sm mt-1">Gerencie a frota de veículos</p>
        </div>
        
      </div>

      <IpvaFilter
        onCadastrarNovo={handleCadastrarNovo}
        activeTab="veiculos"
        onTabChange={() => {}}
        onEdit={handleEdit}
        isEditDisabled={selectedIndex === null}
        onDeleteSelected={handleDelete}
        onSearch={handleSearch}
        ipvaFilters={ipvaFilters}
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
            key="veiculos"
            variants={tableVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full"
          >
            <div className={selectedVehicle && isDesktop ? "lg:col-span-3 h-full flex flex-col" : "lg:col-span-5 h-full flex flex-col"}>
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Carregando veículos...</div>
                </div>
              ) : (
                <VehiclesTable
                  vehicles={vehicles}
                  selectedIndex={selectedIndex}
                  onRowClick={handleRowClick}
                />
              )}
            </div>
            {isDesktop && selectedVehicle && (
              <div className="lg:col-span-2 h-full flex flex-col">
                <Card className="w-full h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-y-auto flex flex-col scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
                  <CardContent className="flex-1 px-6">
                    <VehicleDetails
                      key={selectedVehicle.id}
                      vehicle={selectedVehicle}
                      onEdit={() => setEditVehicle(selectedVehicle)}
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
                  {selectedVehicle && (
                    <>
                      <DrawerHeader>
                        <DrawerTitle>{selectedVehicle.modelo}</DrawerTitle>
                        <DrawerDescription>
                          {selectedVehicle.placa}
                        </DrawerDescription>
                      </DrawerHeader>
                      <div className="p-4 overflow-y-auto flex-1 animate-in fade-in duration-300 scrollbar-hide">
                        <VehicleDetails
                          key={selectedVehicle.id}
                          vehicle={selectedVehicle}
                          showEditButton={false}
                        />
                      </div>
                      <DrawerFooter className="pt-2 space-y-2">
                        <DrawerClose asChild>
                          <button
                            className="w-full bg-[#FD0544] hover:bg-[#e8004c] text-white py-2 rounded-lg"
                            onClick={() => setEditVehicle(selectedVehicle)}
                          >
                            Editar Veículo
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
        {showNewVehiclePopup && (
          <NewVehiclePopup onClose={() => handleClosePopups(true)} />
        )}
      {editVehicle && (
  <NewVehiclePopup
    onClose={() => handleClosePopups(true)}
    vehicleToEdit={editVehicle} // Corrigido: usar vehicleToEdit
  />
)}
      </AnimatePresence>
    </>
  );
}