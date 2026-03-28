"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Save, X, Send, Loader2, CalendarDays } from "lucide-react";
import { DateInput } from "@/components/ui/date-input";
import { isValid } from "date-fns";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { supplyService, SupplyCreate } from "@/lib/supply";
import { clientService, Client } from "@/lib/clients";
import { Driver, driverService, Vehicle, vehicleService } from "@/lib/frota";
import { Fornecedor, fornecedorService } from "@/lib/operations";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { costCenterService, CostCenter } from "@/lib/parametros";

interface SupplyToEdit {
  id?: number;
  fornecedor: string;
  data_hora: string;
  placa: string;
  motorista: string;
  km: string;
  cliente?: string;
  anexos?: string;
  cost_center_id?: string;
}

interface NewSupplyPopupProps {
  onClose: () => void;
  supplyToEdit?: SupplyToEdit;
}

type SupplyFormData = {
  fornecedor: string;
  dataHora: string;
  placa: string;
  motorista: string;
  km: string;
  kmInicial: string;
  kmFinal: string;
  cliente?: string;
  anexos?: string;
  cost_center_id?: string;
};

export function NewSupplyPopup({ onClose, supplyToEdit }: NewSupplyPopupProps) {
  const dateTimeRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    fornecedor: supplyToEdit?.fornecedor || "",
    dataHora: supplyToEdit?.data_hora
      ? (() => {
          try {
            const date = new Date(supplyToEdit.data_hora);
            return isValid(date) ? date.toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16);
          } catch {
            return new Date().toISOString().slice(0, 16);
          }
        })()
      : new Date().toISOString().slice(0, 16),
    placa: supplyToEdit?.placa || "",
    motorista: supplyToEdit?.motorista || "",
    km: supplyToEdit?.km || "0",
    kmInicial: supplyToEdit?.km?.split("-")[0] || "",
    kmFinal: supplyToEdit?.km?.split("-")[1] || "",
    cliente: supplyToEdit?.cliente || "",
    anexos: supplyToEdit?.anexos || "",
    cost_center_id: supplyToEdit?.cost_center_id || "",
  });

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [comments, setComments] = useState<
    { id: number; text: string; created_at: string; user: string }[]
  >([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Estados para os Fornecedores
  const [suppliers, setSuppliers] = useState<Fornecedor[]>([]);
  const [searchSupplier, setSearchSupplier] = useState("");
  const [isSupplierDropdownOpen, setIsSupplierDropdownOpen] = useState(false);
  const [isSearchingSuppliers, setIsSearchingSuppliers] = useState(false);

  // Estados para as Placas (Veiculos)
  const [plates, setPlates] = useState<Vehicle[]>([]);
  const [searchPlate, setSearchPlate] = useState("");
  const [isPlateDropdownOpen, setIsPlateDropdownOpen] = useState(false);
  const [isSearchingPlates, setIsSearchingPlates] = useState(false);

  // Estados para os Motoritas
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [searchDriver, setSearchDriver] = useState("");
  const [isDriverDropdownOpen, setIsDriverDropdownOpen] = useState(false);
  const [isSearchingDrivers, setIsSearchingDrivers] = useState(false);

  // Estados para os Clientes
  const [clients, setClients] = useState<Client[]>([]);
  const [searchClient, setSearchClient] = useState("");
  const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false);
  const [isSearchingClients, setIsSearchingClients] = useState(false);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);

  const handleInputChange = (
    field: keyof SupplyFormData,
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  useEffect(() => {
    if (supplyToEdit) {
      setSearchSupplier(supplyToEdit.fornecedor || "");
      setSearchPlate(supplyToEdit.placa || "");
      setSearchDriver(supplyToEdit.motorista || "");
      setSearchClient(supplyToEdit.cliente || "");
    }
  }, [supplyToEdit]);

  // Fecha o container do search
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest(".client-search-container")) {
        setIsClientDropdownOpen(false);
      }

      if (!target.closest(".driver-search-container")) {
        setIsDriverDropdownOpen(false);
      }

      if (!target.closest(".supplier-search-container")) {
        setIsSupplierDropdownOpen(false);
      }

      if (!target.closest(".plate-search-container")) {
        setIsPlateDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Pesquisa os fornecedores
  const handleSupplierSearch = async (term: string) => {
    setSearchSupplier(term);

    if (term.trim() === "") {
      handleInputChange("fornecedor", "");
      setIsSupplierDropdownOpen(false);
      setSuppliers([]);
      return;
    }

    setIsSearchingSuppliers(true);
    setIsSupplierDropdownOpen(true);
    try {
      const response = await fornecedorService.getFornecedores({
        limit: 1000,
        search: term,
      });

      const driverList = Array.isArray(response) ? response : [];

      setSuppliers(driverList);
    } catch (error) {
      console.error("Erro ao buscar os fornecedores:", error);
      toast.error("Erro ao buscar fornecedores.");
      setSuppliers([]);
    } finally {
      setIsSearchingSuppliers(false);
    }
  };

  const selectSupplier = (supplier: Fornecedor) => {
    const supplierName = supplier.razao_social || `Fornecedor ${supplier.id}`;
    handleInputChange("fornecedor", supplierName);
    setSearchSupplier(supplierName);
    setIsSupplierDropdownOpen(false);
    setSuppliers([]);

    setFormData((prev) => ({
      ...prev,
      fornecedor: supplierName,
    }));
  };

  // Pesquisa os placas (veiculos)
  const handlePlateSearch = async (term: string) => {
    setSearchPlate(term);

    if (term.trim() === "") {
      handleInputChange("placa", "");
      setIsPlateDropdownOpen(false);
      setPlates([]);
      return;
    }

    setIsSearchingPlates(true);
    setIsPlateDropdownOpen(true);
    try {
      const response = await vehicleService.getVehicles({
        limit: 1000,
        search: term,
      });

      const driverList = Array.isArray(response) ? response : [];

      setPlates(driverList);
    } catch (error) {
      console.error("Erro ao buscar as placas:", error);
      toast.error("Erro ao buscar placas.");
      setPlates([]);
    } finally {
      setIsSearchingPlates(false);
    }
  };

  const selectPlate = (plate: Vehicle) => {
    const plateName = plate.placa || `Veiculo ${plate.id}`;
    handleInputChange("placa", plateName);
    setSearchPlate(plateName);
    setIsPlateDropdownOpen(false);
    setPlates([]);

    setFormData((prev) => ({
      ...prev,
      placa: plateName,
    }));
  };

  // Pesquisa os motoristas
  const handleDriverSearch = async (term: string) => {
    setSearchDriver(term);

    if (term.trim() === "") {
      handleInputChange("motorista", "");
      setIsDriverDropdownOpen(false);
      setDrivers([]);
      return;
    }

    setIsSearchingDrivers(true);
    setIsDriverDropdownOpen(true);
    try {
      const response = await driverService.getDrivers({
        limit: 1000,
        search: term,
      });

      const driverList = Array.isArray(response) ? response : [];

      setDrivers(driverList);
    } catch (error) {
      console.error("Erro ao buscar os motoristas:", error);
      toast.error("Erro ao buscar motoristas.");
      setDrivers([]);
    } finally {
      setIsSearchingDrivers(false);
    }
  };

  const selectDriver = (driver: Driver) => {
    const driverName = driver.nome || `Motorista ${driver.id}`;
    handleInputChange("motorista", driverName);
    setSearchDriver(driverName);
    setIsDriverDropdownOpen(false);
    setDrivers([]);

    setFormData((prev) => ({
      ...prev,
      motorista: driverName,
    }));
  };

  // Pesquisa os clientes
  const handleClientSearch = async (term: string) => {
    setSearchClient(term);

    if (term.trim() === "") {
      handleInputChange("cliente", "");
      setIsClientDropdownOpen(false);
      setClients([]);
      return;
    }

    setIsSearchingClients(true);
    setIsClientDropdownOpen(true);
    try {
      const response = await clientService.getClients({
        limit: 1000,
        search: term,
      });
      const clientList = Array.isArray(response)
        ? response
        : response?.items || [];
      setClients(clientList);
    } catch (error) {
      console.error("Erro ao buscar clientes:", error);
      toast.error("Erro ao buscar clientes.");
      setClients([]);
    } finally {
      setIsSearchingClients(false);
    }
  };

  const selectClient = (client: Client) => {
    const clientName = client.razao_social || `Cliente ${client.id}`;
    handleInputChange("cliente", clientName);
    setSearchClient(clientName);
    setIsClientDropdownOpen(false);
    setClients([]);

    setFormData((prev) => ({
      ...prev,
      cliente: clientName,
    }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
    ];
    const maxSize = 10 * 1024 * 1024;

    const validFiles: File[] = [];
    Array.from(files).forEach((file) => {
      if (!allowedTypes.includes(file.type)) {
        toast.error(
          `Tipo de arquivo não permitido: ${file.name}. Tipos aceitos: PDF, DOC, DOCX, JPG, JPEG, PNG, GIF`
        );
        return;
      }
      if (file.size > maxSize) {
        toast.error(`Arquivo muito grande: ${file.name}. Tamanho máximo: 10MB`);
        return;
      }
      validFiles.push(file);
    });

    setSelectedFiles((prev: File[]) => [...prev, ...validFiles]);
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev: File[]) =>
      prev.filter((_: File, i: number) => i !== index)
    );
  };

  useEffect(() => {
    if (supplyToEdit?.id) {
      const loadComments = async () => {
        try {
          const loadedComments = await supplyService.getComments(
            supplyToEdit.id!
          );
          setComments(loadedComments);
        } catch (error) {
          console.error("Erro ao carregar comentários:", error);
          toast.error("Erro ao carregar comentários");
        }
      };
      loadComments();
    }
  }, [supplyToEdit]);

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

  const handleAddComment = async () => {
    if (!newComment.trim() || !supplyToEdit?.id) return;

    try {
      const comment = await supplyService.createComment(
        supplyToEdit.id,
        newComment.trim()
      );
      setComments(
        (
          prev: { id: number; text: string; created_at: string; user: string }[]
        ) => [comment, ...prev]
      );
      setNewComment("");
      toast.success("Comentário adicionado!");
    } catch (error) {
      console.error("Erro ao adicionar comentário:", error);
      toast.error("Erro ao adicionar comentário");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const supplyData: SupplyCreate = {
        fornecedor: formData.fornecedor.trim(),
        data_hora: formData.dataHora.trim(),
        placa: formData.placa.trim(),
        motorista: formData.motorista.trim(),
        km: formData.km.trim(),
        cliente: formData.cliente.trim() || undefined,
        anexos: formData.anexos.trim() || undefined,
        cost_center_id: formData.cost_center_id || undefined,
      };

      let savedSupplyId: number;

      if (supplyToEdit?.id) {
        await supplyService.updateSupply(supplyToEdit.id, supplyData);
        savedSupplyId = supplyToEdit.id;
        toast.success("Abastecimento atualizado com sucesso!");
      } else {
        const newSupply = await supplyService.createSupply(supplyData);
        savedSupplyId = newSupply.id;
        toast.success("Abastecimento registrado com sucesso!");
      }

      if (selectedFiles.length > 0) {
        try {
          await supplyService.uploadAttachments(savedSupplyId, selectedFiles);
          toast.success(
            `✓ ${selectedFiles.length} arquivo(s) anexado(s) com sucesso!`
          );
        } catch (error) {
          console.error("Erro no upload:", error);
          toast.error(
            "Abastecimento salvo, mas houve erro no upload dos arquivos"
          );
        }
      }

      onClose();
    } catch (error: unknown) {
      console.error("Erro ao salvar abastecimento:", error);

      let errorMessage = "Erro ao salvar abastecimento. Tente novamente.";

      const err = error as {
        response?: {
          data?: { detail?: Array<{ msg: string }> | string; message?: string };
        };
      };
      if (err?.response?.data) {
        const errorData = err.response.data;
        if (errorData.detail && Array.isArray(errorData.detail)) {
          errorMessage = `Erro de validação: ${errorData.detail
            .map((e) => e.msg)
            .join(", ")}`;
        } else if (errorData.detail && typeof errorData.detail === "string") {
          errorMessage = errorData.detail;
        } else if (errorData.message && typeof errorData.message === "string") {
          errorMessage = errorData.message;
        }
      } else if (
        (error as { message?: string })?.message &&
        typeof (error as { message?: string }).message === "string"
      ) {
        errorMessage = (error as { message: string }).message;
      }

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4"
      onClick={handleOverlayClick}
    >
      <Card
        className="w-full max-w-5xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center px-6 py-5 border-b border-gray-200">
          <h2 className="text-2xl font-medium text-gray-900">
            {supplyToEdit?.id
              ? "Editar Abastecimento"
              : "Registro de Abastecimento"}
          </h2>
          <button
            className="text-gray-500 hover:text-gray-700 text-2xl cursor-pointer transition-colors"
            type="button"
            onClick={onClose}
            aria-label="Fechar"
          >
            ×
          </button>
        </div>
        <CardContent className="hidden md:flex flex-1 gap-4 p-6 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
          <div className="flex-1">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="supplier-search-container relative flex flex-col gap-1">
                  <Label
                    htmlFor="supplier_search"
                    className="text-sm font-medium text-[#485B6B]"
                  >
                    Fornecedor
                  </Label>
                  <div className="relative">
                    <Input
                      id="supplier_search"
                      placeholder="Pesquise o fornecedor por nome"
                      value={searchSupplier}
                      onChange={(e) => handleSupplierSearch(e.target.value)}
                      onFocus={() => setIsSupplierDropdownOpen(true)}
                      className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${errors.fornecedor
                          ? "border-2 border-red-500 bg-red-50"
                          : ""
                        }`}
                      autoComplete="off"
                    />
                    {isSearchingSuppliers && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#5E5B5B]" />
                    )}
                  </div>
                  {isSupplierDropdownOpen && (
                    <div
                      className="absolute z-20 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                      style={{ top: "calc(100% + 4px)" }}
                    >
                      {suppliers.length === 0 && !isSearchingSuppliers ? (
                        <div className="p-3 text-sm text-gray-500">
                          Nenhum fornecedor encontrado.
                        </div>
                      ) : (
                        suppliers.map((supplier) => (
                          <div
                            key={supplier.id}
                            onClick={() => selectSupplier(supplier)}
                            className="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                          >
                            <div className="font-medium text-sm">
                              {supplier.razao_social ||
                                `Fornecedor ${supplier.id}`}
                            </div>
                            {supplier.documento && (
                              <div className="text-xs text-gray-500">
                                CNPJ: {supplier.documento}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  {errors.fornecedor && (
                    <span className="text-red-500 text-sm mt-1">
                      {errors.fornecedor}
                    </span>
                  )}
                </div>
                
                {/* Data e Hora - igual ao de Medições */}
                <div className="flex flex-col gap-1">
                  <Label className="text-sm font-medium text-[#485B6B]">
                    Data e Hora
                  </Label>
                  <div className="relative">
                    <Input
                      ref={dateTimeRef}
                      type="datetime-local"
                      value={formData.dataHora}
                      onChange={(e) => handleInputChange('dataHora', e.target.value)}
                      className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 pr-12"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 hover:bg-transparent"
                      onClick={() => {
                        const el: any = dateTimeRef.current;
                        if (el && typeof el.showPicker === 'function') {
                          el.showPicker();
                        } else if (el) {
                          el.focus();
                        }
                      }}
                    >
                      <CalendarDays className="h-4 w-4 text-[#5E5B5B]" />
                    </Button>
                  </div>
                </div>

                <div className="plate-search-container relative flex flex-col gap-1">
                  <Label
                    htmlFor="plate_search"
                    className="text-sm font-medium text-[#485B6B]"
                  >
                    Placa
                  </Label>
                  <div className="relative">
                    <Input
                      id="plate_search"
                      placeholder="Pesquise pela placa"
                      value={searchPlate}
                      onChange={(e) => handlePlateSearch(e.target.value)}
                      onFocus={() => setIsPlateDropdownOpen(true)}
                      className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${errors.placa ? "border-2 border-red-500 bg-red-50" : ""
                        }`}
                      autoComplete="off"
                    />
                    {isSearchingPlates && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#5E5B5B]" />
                    )}
                  </div>
                  {isPlateDropdownOpen && (
                    <div
                      className="absolute z-20 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                      style={{ top: "calc(100% + 4px)" }}
                    >
                      {plates.length === 0 && !isSearchingPlates ? (
                        <div className="p-3 text-sm text-gray-500">
                          Nenhuma placa encontrada.
                        </div>
                      ) : (
                        plates.map((palte) => (
                          <div
                            key={palte.id}
                            onClick={() => selectPlate(palte)}
                            className="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                          >
                            <div className="font-medium text-sm">
                              {palte.placa || `Placa ${palte.id}`}
                            </div>
                            {palte.modelo && (
                              <div className="text-xs text-gray-500">
                                Modelo: {palte.modelo}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  {errors.placa && (
                    <span className="text-red-500 text-sm mt-1">
                      {errors.placa}
                    </span>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="driver-search-container relative flex flex-col gap-1">
                  <Label
                    htmlFor="driver_search"
                    className="text-sm font-medium text-[#485B6B]"
                  >
                    Motorista
                  </Label>
                  <div className="relative">
                    <Input
                      id="driver_search"
                      placeholder="Pesquise o motorista por nome ou CPF"
                      value={searchDriver}
                      onChange={(e) => handleDriverSearch(e.target.value)}
                      onFocus={() => setIsDriverDropdownOpen(true)}
                      className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${errors.motorista
                          ? "border-2 border-red-500 bg-red-50"
                          : ""
                        }`}
                      autoComplete="off"
                    />
                    {isSearchingDrivers && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#5E5B5B]" />
                    )}
                  </div>
                  {isDriverDropdownOpen && (
                    <div
                      className="absolute z-20 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                      style={{ top: "calc(100% + 4px)" }}
                    >
                      {drivers.length === 0 && !isSearchingDrivers ? (
                        <div className="p-3 text-sm text-gray-500">
                          Nenhum motorista encontrado.
                        </div>
                      ) : (
                        drivers.map((driver) => (
                          <div
                            key={driver.id}
                            onClick={() => selectDriver(driver)}
                            className="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                          >
                            <div className="font-medium text-sm">
                              {driver.nome || `Motorista ${driver.id}`}
                            </div>
                            {driver.cpf && (
                              <div className="text-xs text-gray-500">
                                CPF: {driver.cpf}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  {errors.motorista && (
                    <span className="text-red-500 text-sm mt-1">
                      {errors.motorista}
                    </span>
                  )}
                </div>
                
                {/* Kilometragem - Ajustado para altura h-14 */}
                <div className="relative flex flex-col gap-1">
                  <Label className="text-sm font-medium text-[#485B6B]">
                    Kilometragem
                  </Label>
                  <div className="flex gap-2 h-14">
                    <Input
                      id="km-inicial"
                      type="number"
                      placeholder="Inicial"
                      className="h-full bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B] text-base w-1/2"
                      value={formData.kmInicial ?? ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          kmInicial: e.target.value,
                          km: `${e.target.value}-${prev.kmFinal ?? ""}`,
                        }))
                      }
                    />
                    <Input
                      id="km-final"
                      type="number"
                      placeholder="Final"
                      className="h-full bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B] text-base w-1/2"
                      value={formData.kmFinal ?? ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          kmFinal: e.target.value,
                          km: `${prev.kmInicial ?? ""}-${e.target.value}`,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
              
              {/* Cliente e Centro de Custo - Ambos com altura h-14 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="client-search-container relative flex flex-col gap-1">
                  <Label
                    htmlFor="client_search"
                    className="text-sm font-medium text-[#485B6B]"
                  >
                    Cliente
                  </Label>
                  <div className="relative">
                    <Input
                      id="client_search"
                      placeholder="Pesquise o cliente por nome ou CNPJ"
                      value={searchClient}
                      onChange={(e) => handleClientSearch(e.target.value)}
                      onFocus={() => setIsClientDropdownOpen(true)}
                      className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${errors.cliente ? "border-2 border-red-500 bg-red-50" : ""
                        }`}
                      autoComplete="off"
                    />
                    {isSearchingClients && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#5E5B5B]" />
                    )}
                  </div>
                  {isClientDropdownOpen && (
                    <div
                      className="absolute z-20 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                      style={{ top: "calc(100% + 4px)" }}
                    >
                      {clients.length === 0 && !isSearchingClients ? (
                        <div className="p-3 text-sm text-gray-500">
                          Nenhum cliente encontrado.
                        </div>
                      ) : (
                        clients.map((client) => (
                          <div
                            key={client.id}
                            onClick={() => selectClient(client)}
                            className="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                          >
                            <div className="font-medium text-sm">
                              {client.razao_social || `Cliente ${client.id}`}
                            </div>
                            {client.cnpj && (
                              <div className="text-xs text-gray-500">
                                CNPJ: {client.cnpj}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  {errors.cliente && (
                    <span className="text-red-500 text-sm mt-1">
                      {errors.cliente}
                    </span>
                  )}
                </div>

                {/* Centro de Custo - Ajustado para altura h-14 */}
                <div className="relative flex flex-col gap-1">
                  <Label className="text-sm font-medium text-[#485B6B]">
                    Centro de Custo
                  </Label>
                  <Select
                    value={formData.cost_center_id}
                    onValueChange={(value) =>
                      handleInputChange("cost_center_id", value)
                    }
                  >
                    <SelectTrigger className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base px-4 py-7">
                      <SelectValue placeholder="Selecione o centro de custo">
                        {formData.cost_center_id
                          ? costCenters.find(
                            (cc) => cc.id.toString() === formData.cost_center_id
                          )?.name || "Selecione o centro de custo"
                          : "Selecione o centro de custo"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {costCenters.map((costCenter) => (
                        <SelectItem
                          key={costCenter.id}
                          value={costCenter.id.toString()}
                          className="hover:bg-gray-100"
                        >
                          {costCenter.code} - {costCenter.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="pt-4">
                <Label className="text-sm font-semibold text-gray-700 mb-2 block">
                  Anexos
                </Label>
                <label
                  htmlFor="anexos-input"
                  className="flex items-center w-full p-4 border-2 border-[#FFDAE3] rounded-xl cursor-pointer bg-white hover:bg-[#FFDAE3]/20 text-[#FD0544] text-base font-medium gap-2"
                >
                  <Plus className="w-5 h-5" />
                  <span>Anexar documentos</span>
                </label>
                <Input
                  id="anexos-input"
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                />
                {selectedFiles.length > 0 && (
                  <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
                    <span className="text-xs text-gray-500">
                      Arquivos selecionados:
                    </span>
                    {selectedFiles.map((file: File, index: number) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 text-xs bg-gray-50 p-2 rounded"
                      >
                        <span className="flex-1 truncate">{file.name}</span>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </form>
          </div>
          <div className="w-px bg-gray-200 mx-4"></div>
          <div className="w-80 flex flex-col">
            <h3 className="font-semibold text-gray-700 text-lg mb-2">
              Comentários
            </h3>
            {supplyToEdit?.id ? (
              <>
                <div className="flex-1 overflow-y-auto max-h-60 space-y-2">
                  {comments.length > 0 ? (
                    comments.map((comment) => (
                      <div
                        key={comment.id}
                        className="bg-gray-50 p-3 rounded-lg"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-gray-700">
                            {comment.user || "Usuário"}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(comment.created_at).toLocaleDateString(
                              "pt-BR"
                            )}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">{comment.text}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm text-center">
                      Nenhum comentário ainda
                    </p>
                  )}
                </div>
                <div className="relative mt-4">
                  <Input
                    placeholder="Adicionar comentário..."
                    className="pr-10"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleAddComment();
                      }
                    }}
                  />
                  <Button
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 bg-[#FD0544] hover:bg-[#FD0544]/90 text-white h-8 w-8 rounded"
                    onClick={handleAddComment}
                    disabled={!newComment.trim()}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-gray-500 text-sm text-center">
                  Salve o abastecimento primeiro para adicionar comentários
                </p>
              </div>
            )}
          </div>
        </CardContent>
        <CardContent className="flex md:hidden flex-1 flex-col gap-6 p-4 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label
                htmlFor="fornecedor"
                className="text-sm font-semibold text-gray-700 mb-2 block"
              >
                Fornecedor
              </Label>
              <Input
                id="fornecedor"
                placeholder="Fornecedor"
                className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                value={formData.fornecedor}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    fornecedor: e.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label
                htmlFor="dataHora"
                className="text-sm font-semibold text-gray-700 mb-2 block"
              >
                Data e Hora
              </Label>
              <Input
                id="dataHora"
                type="datetime-local"
                value={formData.dataHora}
                onChange={handleChange}
                className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
              />
            </div>
            <div>
              <Label
                htmlFor="placa"
                className="text-sm font-semibold text-gray-700 mb-2 block"
              >
                Placa
              </Label>
              <Input
                id="placa"
                value={formData.placa}
                onChange={handleChange}
                placeholder="ABCID23"
                className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
              />
            </div>
            <div>
              <Label
                htmlFor="motorista"
                className="text-sm font-semibold text-gray-700 mb-2 block"
              >
                Motorista
              </Label>
              <Input
                id="motorista"
                placeholder="Motorista"
                className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                value={formData.motorista}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    motorista: e.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label
                htmlFor="kilometragem"
                className="text-sm font-semibold text-gray-700 mb-2 block"
              >
                Kilometragem
              </Label>
              <div className="flex gap-2">
                <Input
                  id="km-inicial"
                  type="number"
                  placeholder="Inicial"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400 w-1/2"
                  value={formData.kmInicial ?? ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      kmInicial: e.target.value,
                      km: `${e.target.value}-${prev.kmFinal ?? ""}`,
                    }))
                  }
                />
                <Input
                  id="km-final"
                  type="number"
                  placeholder="Final"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400 w-1/2"
                  value={formData.kmFinal ?? ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      kmFinal: e.target.value,
                      km: `${prev.kmInicial ?? ""}-${e.target.value}`,
                    }))
                  }
                />
              </div>
              <span className="text-sm text-gray-500">km</span>
            </div>
            <div>
              <Label
                htmlFor="cliente"
                className="text-sm font-semibold text-gray-700 mb-2 block"
              >
                Cliente
              </Label>
              <Input
                id="cliente"
                placeholder="Cliente"
                className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                value={formData.cliente}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, cliente: e.target.value }))
                }
              />
            </div>

            {/* Centro de Custo - Mobile */}
            <div className="space-y-1">
              <Label className="text-sm font-medium text-[#485B6B]">
                Centro de Custo
              </Label>
              <Select
                value={formData.cost_center_id}
                onValueChange={(value) =>
                  handleInputChange("cost_center_id", value)
                }
              >
                <SelectTrigger className="force-height bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B] w-full flex items-center py-4">
                  <SelectValue placeholder="Selecione o centro de custo">
                    {formData.cost_center_id
                      ? costCenters.find(
                        (cc) => cc.id.toString() === formData.cost_center_id
                      )?.name || "Selecione o centro de custo"
                      : "Selecione o centro de custo"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {costCenters.map((costCenter) => (
                    <SelectItem
                      key={costCenter.id}
                      value={costCenter.id.toString()}
                      className="hover:bg-gray-100"
                    >
                      {costCenter.code} - {costCenter.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="pt-4">
              <Label className="block mb-2">Anexos</Label>
              <label
                htmlFor="anexos-input"
                className="flex items-center w-full p-4 border-2 border-[#FFDAE3] rounded-xl cursor-pointer bg-white hover:bg-[#FFDAE3]/20 text-[#FD0544] text-base font-medium gap-2"
              >
                <Plus className="w-5 h-5" />
                <span>Anexar documentos</span>
              </label>
              <Input
                id="anexos-input"
                type="file"
                multiple
                className="hidden"
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
              />
              {selectedFiles.length > 0 && (
                <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
                  <span className="text-xs text-gray-500">
                    Arquivos selecionados:
                  </span>
                  {selectedFiles.map((file: File, index: number) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 text-xs bg-gray-50 p-2 rounded"
                    >
                      <span className="flex-1 truncate">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>
          <div className="flex flex-col gap-3 mt-4 max-h-60 overflow-y-auto">
            <h3 className="font-semibold text-gray-700 text-lg mb-2">
              Comentários
            </h3>
            {supplyToEdit?.id ? (
              <>
                <div className="flex-1 overflow-y-auto max-h-60 space-y-2">
                  {comments.length > 0 ? (
                    comments.map((comment) => (
                      <div
                        key={comment.id}
                        className="bg-gray-50 p-3 rounded-lg"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-gray-700">
                            {comment.user || "Usuário"}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(comment.created_at).toLocaleDateString(
                              "pt-BR"
                            )}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">{comment.text}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm text-center">
                      Nenhum comentário ainda
                    </p>
                  )}
                </div>
                <div className="relative mt-4">
                  <Input
                    placeholder="Adicionar comentário..."
                    className="pr-10"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleAddComment();
                      }
                    }}
                  />
                  <Button
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 bg-[#FD0544] hover:bg-[#FD0544]/90 text-white h-8 w-8 rounded"
                    onClick={handleAddComment}
                    disabled={!newComment.trim()}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-gray-500 text-sm text-center">
                  Salve o abastecimento primeiro para adicionar comentários
                </p>
              </div>
            )}
          </div>
        </CardContent>
        <div className="flex justify-center items-center px-6 py-4 border-t border-gray-200 gap-4 bg-gray-50">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="text-base font-medium px-6 py-2"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={loading}
            onClick={handleSubmit}
            className="bg-[#FD0544] hover:bg-[#FD0544]/90 text-white text-base font-medium px-6 py-3 flex items-center gap-2 rounded-xl"
          >
            <Save className="w-5 h-5" />
            {loading ? "Salvando..." : supplyToEdit?.id ? "Salvar" : "Salvar"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
