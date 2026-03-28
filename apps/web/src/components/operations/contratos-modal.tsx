"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DateInput } from "@/components/ui/date-input";
import { motion } from "framer-motion";
import React, { useState, useEffect, useRef } from "react";
import {
  contractsAPI,
  ContractCreate,
  Contract,
  ContractAttachment,
} from "@/lib/contracts";
import { clientService, Client } from "@/lib/clients";
import { fornecedorService, Fornecedor } from "@/lib/operations";
import { toast } from "sonner";
import {
  Loader2,
  X,
  Upload,
  FileText,
  Download,
  AlertCircle,
} from "lucide-react";

interface ContratosModalProps {
  onClose: (shouldReload?: boolean) => void;
  contract?: Contract | null;
  mode?: "clientes" | "fornecedores";
}

export default function ContratosModal({
  onClose,
  contract,
  mode = "clientes",
}: ContratosModalProps) {
  const [formData, setFormData] = useState<ContractCreate>({
    title: "",
    description: "",
    client_id: 0,
    fornecedor_id: 0,
    contract_type: contract?.contract_type || "",
    contract_number: "",
    contract_value: undefined,
    monthly_value: undefined,
    unit_type:
      contract?.unit_type === "TONELADA" ||
      contract?.unit_type === "FIXO" ||
      contract?.unit_type === "TONELADA_LIVRE" ||
      contract?.unit_type === "VIAGEM"
        ? contract.unit_type
        : "TONELADA", // Use o valor do contrato se estiver editando
    total_quantity: undefined,
    start_date: new Date().toISOString().split("T")[0],
    end_date: "",
    status: "Ativo",
    payment_terms: "",
    delivery_terms: "",
    observations: "",
    valor_disposicao: undefined,
    aliquota: undefined,
    valor_cobrado: undefined,
    local_coleta: "",
    valor_viagem: undefined,
    valor_km_rodado: undefined,
    price_per_ton: undefined,
    iss_rate: 5.00,
    ir_rate: 1.50,
  });

  const [unit_type, setUnitType] = useState<
    "TONELADA" | "FIXO" | "TONELADA_LIVRE" | "VIAGEM"
  >(
    contract?.unit_type === "TONELADA" ||
      contract?.unit_type === "FIXO" ||
      contract?.unit_type === "TONELADA_LIVRE" ||
      contract?.unit_type === "VIAGEM"
      ? contract.unit_type
      : "TONELADA"
  );
  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [searchClient, setSearchClient] = useState("");
  const [searchFornecedor, setSearchFornecedor] = useState("");
  const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false);
  const [isFornecedorDropdownOpen, setIsFornecedorDropdownOpen] =
    useState(false);
  const [isSearchingClients, setIsSearchingClients] = useState(false);
  const [isSearchingFornecedores, setIsSearchingFornecedores] = useState(false);

  // Estados para anexos
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<
    ContractAttachment[]
  >([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [deletingAttachments, setDeletingAttachments] = useState<number[]>([]);
  const [downloadingAttachments, setDownloadingAttachments] = useState<
    number[]
  >([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEditing = !!contract;
  const isFornecedorMode = mode === "fornecedores";

  useEffect(() => {
    if (contract) {
      setFormData({
        title: contract.title,
        description: contract.description || "",
        client_id: contract.client_id,
        fornecedor_id: contract.fornecedor_id || 0,
        contract_type: contract.contract_type || "",
        contract_number: contract.contract_number || "",
        contract_value: contract.contract_value || 0,
        monthly_value: contract.monthly_value || 0,
        unit_type:
          contract.unit_type === "TONELADA" ||
          contract.unit_type === "FIXO" ||
          contract.unit_type === "TONELADA_LIVRE" ||
          contract.unit_type === "VIAGEM"
            ? contract.unit_type
            : "TONELADA",
        total_quantity: contract.total_quantity || 0,
        start_date: contract.start_date
          ? contract.start_date.split("T")[0]
          : "",
        end_date: contract.end_date ? contract.end_date.split("T")[0] : "",
        status: contract.status,
        payment_terms: contract.payment_terms || "",
        delivery_terms: contract.delivery_terms || "",
        observations: contract.observations || "",
        valor_disposicao: contract.valor_disposicao || 0,
        aliquota: contract.aliquota || 0,
        valor_cobrado: contract.valor_cobrado || 0,
        local_coleta: contract.local_coleta || "",
        valor_viagem: contract.valor_viagem || 0,
        valor_km_rodado: contract.valor_km_rodado || 0,
        price_per_ton: contract.price_per_ton ? Number(contract.price_per_ton) : undefined,
        iss_rate: contract.iss_rate ? Number(contract.iss_rate) : 5.00,
        ir_rate: contract.ir_rate ? Number(contract.ir_rate) : 1.50,
      });
      console.log("Contract fornecedor_id:", contract.fornecedor_id);

      setUnitType(
        contract.unit_type === "TONELADA" ||
          contract.unit_type === "FIXO" ||
          contract.unit_type === "TONELADA_LIVRE" ||
          contract.unit_type === "VIAGEM"
          ? contract.unit_type
          : "TONELADA"
      );

      // Carregar anexos existentes
      if (contract.attachments && contract.attachments.length > 0) {
        setExistingAttachments(contract.attachments);
      } else {
        // Buscar anexos via API se não estiverem no objeto contract
        loadExistingAttachments(contract.id);
      }

      // Carregar cliente se não for modo fornecedor
      if (!isFornecedorMode) {
        clientService
          .getClient(contract.client_id)
          .then((client) => {
            if (client) {
              setSearchClient(client.razao_social || `Cliente ${client.id}`);
              console.log("Client loaded for editing:", client);
            }
          })
          .catch((err) => {
            console.error(
              `Failed to fetch client name for ID ${contract.client_id}:`,
              err
            );
            clientService
              .getClients({ limit: 100 })
              .then((response) => {
                const clientList = Array.isArray(response)
                  ? response
                  : response?.items || [];
                const foundClient = clientList.find(
                  (c) => c.id === contract.client_id
                );
                if (foundClient) {
                  setSearchClient(
                    foundClient.razao_social || `Cliente ${foundClient.id}`
                  );
                  console.log("Client found via fallback:", foundClient);
                }
              })
              .catch((fallbackErr) => {
                console.error(
                  "Fallback client fetch also failed:",
                  fallbackErr
                );
              });
          });
      }

      // Carregar fornecedor se existir
      if (contract.fornecedor_id) {
        fornecedorService
          .getFornecedor(contract.fornecedor_id)
          .then((fornecedor) => {
            if (fornecedor) {
              setSearchFornecedor(
                fornecedor.razao_social || `Fornecedor ${fornecedor.id}`
              );
              console.log("Fornecedor loaded for editing:", fornecedor);
            }
          })
          .catch((err) => {
            console.error(
              `Failed to fetch fornecedor name for ID ${contract.fornecedor_id}:`,
              err
            );
            fornecedorService
              .getFornecedores({ limit: 100 })
              .then((response) => {
                const fornecedorList = Array.isArray(response)
                  ? response
                  : (response as any)?.items || [];
                const foundFornecedor = fornecedorList.find(
                  (f) => f.id === contract.fornecedor_id
                );
                if (foundFornecedor) {
                  setSearchFornecedor(
                    foundFornecedor.razao_social ||
                      `Fornecedor ${foundFornecedor.id}`
                  );
                  console.log(
                    "Fornecedor found via fallback:",
                    foundFornecedor
                  );
                }
              })
              .catch((fallbackErr) => {
                console.error(
                  "Fallback fornecedor fetch also failed:",
                  fallbackErr
                );
              });
          });
      }
    }
  }, [contract, isFornecedorMode]);

  // Função para carregar anexos existentes
  const loadExistingAttachments = async (contractId: number) => {
    try {
      const attachments = await contractsAPI.getAttachments(contractId);
      setExistingAttachments(attachments);
    } catch (error) {
      console.error("Erro ao carregar anexos:", error);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest(".client-search-container")) {
        setIsClientDropdownOpen(false);
      }
      if (!target.closest(".fornecedor-search-container")) {
        setIsFornecedorDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Synchronize unit_type with formData.unit_type
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      unit_type: unit_type,
    }));
  }, [unit_type]);

  const handleClientSearch = async (term: string) => {
    setSearchClient(term);

    if (term.trim() === "") {
      handleInputChange("client_id", 0);
      setIsClientDropdownOpen(false);
      setClients([]);
      return;
    }

    setIsSearchingClients(true);
    setIsClientDropdownOpen(true);
    try {
      const response = await clientService.getClients({
        limit: 20,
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
    handleInputChange("client_id", client.id);
    setSearchClient(client.razao_social || `Cliente ${client.id}`);
    setIsClientDropdownOpen(false);
    setClients([]);
  };

  const handleFornecedorSearch = async (term: string) => {
    setSearchFornecedor(term);

    if (term.trim() === "") {
      handleInputChange("fornecedor_id", 0);
      setIsFornecedorDropdownOpen(false);
      setFornecedores([]);
      return;
    }

    setIsSearchingFornecedores(true);
    setIsFornecedorDropdownOpen(true);
    try {
      const response = await fornecedorService.getFornecedores({
        limit: 20,
        search: term,
      });
      const fornecedorList = Array.isArray(response)
        ? response
        : (response as any)?.items || [];
      setFornecedores(fornecedorList);
    } catch (error) {
      console.error("Erro ao buscar fornecedores:", error);
      toast.error("Erro ao buscar fornecedores.");
      setFornecedores([]);
    } finally {
      setIsSearchingFornecedores(false);
    }
  };

  const selectFornecedor = (fornecedor: Fornecedor) => {
    console.log("Selecionando fornecedor:", fornecedor);
    handleInputChange("fornecedor_id", fornecedor.id);
    setSearchFornecedor(
      fornecedor.razao_social || `Fornecedor ${fornecedor.id}`
    );
    setIsFornecedorDropdownOpen(false);
    setFornecedores([]);
  };

  // Funções para gerenciar anexos
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const newFiles = Array.from(files);

    // Validar tipos de arquivo (opcional)
    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/gif",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    const validFiles = newFiles.filter((file) => {
      if (file.size > 10 * 1024 * 1024) {
        // 10MB limit
        toast.error(`Arquivo ${file.name} é muito grande. Limite: 10MB`);
        return false;
      }
      if (!allowedTypes.includes(file.type)) {
        toast.error(`Tipo de arquivo ${file.name} não permitido`);
        return false;
      }
      return true;
    });

    setSelectedFiles((prev) => [...prev, ...validFiles]);

    // Limpar o input para permitir selecionar o mesmo arquivo novamente
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingAttachment = async (attachmentId: number) => {
    if (!contract) return;

    setDeletingAttachments((prev) => [...prev, attachmentId]);
    try {
      await contractsAPI.deleteAttachment(contract.id, attachmentId);
      setExistingAttachments((prev) =>
        prev.filter((att) => att.id !== attachmentId)
      );
      toast.success("Anexo removido com sucesso!");
    } catch (error) {
      console.error("Erro ao remover anexo:", error);
      toast.error("Erro ao remover anexo");
    } finally {
      setDeletingAttachments((prev) =>
        prev.filter((id) => id !== attachmentId)
      );
    }
  };

  // Função de download alternativa que funciona com o backend atual
  const downloadAttachment = async (attachment: ContractAttachment) => {
    if (!attachment.id) return;

    setDownloadingAttachments((prev) => [...prev, attachment.id!]);

    try {
      // Método 1: Tentar download direto primeiro
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/v1/contracts/${contract!.id}/attachments/${attachment.id}`,
          {
            method: "GET",
            credentials: "include",
          }
        );

        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = attachment.original_filename;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
          toast.success("Download realizado com sucesso!");
          return;
        }
      } catch (directError) {
        console.log("Download direto falhou, tentando método alternativo...");
      }

      // Método 2: Usar a API wrapper como fallback
      try {
        const blob = await contractsAPI.downloadAttachment(contract!.id, attachment.id);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = attachment.original_filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success("Download realizado com sucesso!");
        return;
      } catch (wrapperError) {
        console.log("API wrapper também falhou...");
      }

      // Método 3: Informar ao usuário sobre o problema
      toast.error(
        "Não foi possível baixar o arquivo. Entre em contato com o suporte técnico."
      );
    } catch (error) {
      console.error("Erro ao baixar anexo:", error);
      toast.error(
        "Erro ao baixar anexo. Verifique sua conexão e tente novamente."
      );
    } finally {
      setDownloadingAttachments((prev) =>
        prev.filter((id) => id !== attachment.id)
      );
    }
  };

  const uploadAttachments = async (contractId: number) => {
    if (selectedFiles.length === 0) return;

    setUploadingFiles(true);
    try {
      const uploadPromises = selectedFiles.map((file) =>
        contractsAPI.uploadAttachment(contractId, file)
      );

      await Promise.all(uploadPromises);
      toast.success(
        `${selectedFiles.length} arquivo(s) anexado(s) com sucesso!`
      );
      setSelectedFiles([]);
    } catch (error) {
      console.error("Erro ao fazer upload dos anexos:", error);
      toast.error("Erro ao fazer upload dos anexos");
    } finally {
      setUploadingFiles(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const sanitizePayload = (data: any) => {
    const sanitized = { ...data };

    // Remover campos undefined (não enviados) e strings vazias
    Object.keys(sanitized).forEach(key => {
      const value = sanitized[key];

      // Se for undefined, deletar do payload
      if (value === undefined) {
        delete sanitized[key];
      }

      // Se for string vazia (exceto campos que podem ser vazios), deletar
      if (typeof value === 'string' && value.trim() === '' &&
          !['description', 'observations', 'payment_terms', 'delivery_terms', 'local_coleta'].includes(key)) {
        delete sanitized[key];
      }
    });

    return sanitized;
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validações essenciais
    if (!formData.client_id || formData.client_id === 0) {
      newErrors.client_id = 'Cliente é obrigatório';
    }

    if (!formData.title || formData.title.trim() === '') {
      newErrors.title = 'Título é obrigatório';
    }

    if (!formData.start_date) {
      newErrors.start_date = 'Data de início é obrigatória';
    }

    if (!formData.end_date) {
      newErrors.end_date = 'Data de fim é obrigatória';
    }

    // Validar que end_date > start_date
    if (formData.start_date && formData.end_date) {
      if (new Date(formData.start_date) >= new Date(formData.end_date)) {
        newErrors.end_date = 'Data de fim deve ser posterior à data de início';
      }
    }

    // Validar price_per_ton para contratos tipo TONELADA
    if ((unit_type === 'TONELADA' || unit_type === 'TONELADA_LIVRE') && (!formData.price_per_ton || formData.price_per_ton <= 0)) {
      newErrors.price_per_ton = 'Preço por tonelada é obrigatório para contratos tipo TONELADA';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Por favor, corrija os erros no formulário.");
      return;
    }

    setLoading(true);

    // Prepare a copy of the form data and convert plain dates (YYYY-MM-DD)
    // into full ISO datetimes expected by the backend.
    const finalFormData = { ...formData };

    const convertDateToISO = (dateValue: string | number | undefined): string => {
      if (!dateValue && dateValue !== 0) return "";

      const s = String(dateValue);

      // Se já é ISO completo, retornar
      if (s.includes('T')) {
        return s;
      }

      // Se é YYYY-MM-DD, adicionar hora local
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        return new Date(s + "T00:00:00").toISOString();
      }

      // Fallback
      return new Date(s).toISOString();
    };

    // Convert start_date and end_date if present
    if (finalFormData.start_date) {
      finalFormData.start_date = convertDateToISO(
        finalFormData.start_date as any
      );
    }
    if (finalFormData.end_date) {
      finalFormData.end_date = convertDateToISO(finalFormData.end_date as any);
    }

    try {
      let contractId: number;

      // Sanitizar payload antes de enviar (remover undefined e strings vazias)
      const sanitized = sanitizePayload(finalFormData);

      // Prepare payload and remove the opposite party id when editing
      // If editing a cliente contract (isFornecedorMode === false), do not send fornecedor_id
      // If editing a fornecedor contract (isFornecedorMode === true), do not send client_id
      const payload: any = { ...sanitized };

      // Garantir que contract_type seja sempre incluído se existir
      if (formData.contract_type) {
        payload.contract_type = formData.contract_type;
      }

      // Remover fornecedor_id que não existe no backend de contratos
      delete payload.fornecedor_id;

      if (isEditing) {
        if (isFornecedorMode) {
          // editing a fornecedor contract -> remove client_id
          delete payload.client_id;
        }
      }

      if (isEditing && contract) {
        console.log("📤 Atualizando contrato ID:", contract.id, "Payload:", payload);
        await contractsAPI.updateContract(contract.id, payload);
        contractId = contract.id;
        console.log("✅ Contrato atualizado com sucesso!");
        toast.success("Contrato atualizado com sucesso!");
      } else {
        console.log("📤 Criando novo contrato - Payload:", payload);
        const newContract = await contractsAPI.createContract(payload);
        contractId = newContract.id;
        console.log("✅ Contrato criado com sucesso:", newContract);
        toast.success("Contrato criado com sucesso!");
      }

      // Upload de novos anexos
      if (selectedFiles.length > 0) {
        await uploadAttachments(contractId);
      }

      onClose(true);
    } catch (error: any) {
      console.error("Erro ao salvar contrato:", error);
      const errorMessage = error?.response?.data?.detail
        ? String(error.response.data.detail)
        : "Erro ao salvar contrato";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    field: keyof ContractCreate,
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (field === "unit_type") {
      setUnitType(value as "TONELADA" | "FIXO" | "TONELADA_LIVRE" | "VIAGEM");
    }

    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Verificar se é do tipo "Tonelada Livre" para condicionar a exibição
  const isToneladaLivre = unit_type === "TONELADA_LIVRE";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4"
      onClick={handleOverlayClick}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-[32px] p-4 md:p-8 w-full max-w-[969px] max-h-[90vh] overflow-y-auto scrollbar-hide"
      >
        <div className="flex flex-col gap-4 md:gap-8">
          <div className="flex justify-between items-center w-full">
            <h2 className="font-medium text-lg md:text-2xl leading-9 text-black">
              {isEditing
                ? `Editar contrato${isFornecedorMode ? " de fornecedor" : ""}`
                : `Novo contrato${isFornecedorMode ? " de fornecedor" : ""}`}
            </h2>
            <button
              className="text-[#5E5B5B] text-xl md:text-2xl font-bold cursor-pointer"
              type="button"
              onClick={() => onClose()}
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Título do contrato */}

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="title"
                className="text-sm font-medium text-[#485B6B]"
              >
                Título do Contrato
              </Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder="Digite o título do contrato"
                className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
              />
            </div>

            {/* Cliente - apenas no modo cliente */}
            {!isFornecedorMode && (
              <div className="flex flex-col gap-1 relative client-search-container">
                <Label
                  htmlFor="client"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Cliente
                </Label>
                <Input
                  id="client"
                  value={searchClient}
                  onChange={(e) => handleClientSearch(e.target.value)}
                  onFocus={() => {
                    if (searchClient.trim() !== "") {
                      handleClientSearch(searchClient);
                    }
                  }}
                  placeholder="Digite para buscar um cliente"
                  className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${
                    errors.client_id ? "border-2 border-red-500 bg-red-50" : ""
                  }`}
                />
                {isSearchingClients && (
                  <div className="absolute right-3 top-10 flex items-center">
                    <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
                  </div>
                )}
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
                {errors.client_id && (
                  <span className="text-red-500 text-sm mt-1">
                    {errors.client_id}
                  </span>
                )}
              </div>
            )}

            {/* Fornecedor */}
            {((!isFornecedorMode &&
              unit_type !== "TONELADA" &&
              unit_type !== "FIXO" &&
              unit_type !== "VIAGEM") ||
              isFornecedorMode) && (
              <div className="flex flex-col gap-1 relative fornecedor-search-container">
                <Label
                  htmlFor="fornecedor"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Fornecedor{isFornecedorMode ? " *" : ""}
                </Label>
                <Input
                  id="fornecedor"
                  value={searchFornecedor}
                  onChange={(e) => handleFornecedorSearch(e.target.value)}
                  onFocus={() => {
                    if (searchFornecedor.trim() !== "") {
                      handleFornecedorSearch(searchFornecedor);
                    }
                  }}
                  placeholder="Digite para buscar um fornecedor"
                  className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${
                    errors.fornecedor_id
                      ? "border-2 border-red-500 bg-red-50"
                      : ""
                  }`}
                />
                {isSearchingFornecedores && (
                  <div className="absolute right-3 top-10 flex items-center">
                    <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
                  </div>
                )}
                {isFornecedorDropdownOpen && (
                  <div
                    className="absolute z-20 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                    style={{ top: "calc(100% + 4px)" }}
                  >
                    {fornecedores.length === 0 && !isSearchingFornecedores ? (
                      <div className="p-3 text-sm text-gray-500">
                        Nenhum fornecedor encontrado.
                      </div>
                    ) : (
                      fornecedores.map((fornecedor) => (
                        <div
                          key={fornecedor.id}
                          onClick={() => selectFornecedor(fornecedor)}
                          className="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <div className="font-medium text-sm">
                            {fornecedor.razao_social ||
                              `Fornecedor ${fornecedor.id}`}
                          </div>
                          {fornecedor.documento && (
                            <div className="text-xs text-gray-500">
                              CNPJ: {fornecedor.documento}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
                {errors.fornecedor_id && (
                  <span className="text-red-500 text-sm mt-1">
                    {errors.fornecedor_id}
                  </span>
                )}
              </div>
            )}

            {/* Campos específicos do modo cliente */}
            {!isFornecedorMode && (
              <>
                <div className="flex flex-col md:flex-row gap-4">
                  {String(unit_type || "").toUpperCase() !== "TONELADA" &&
                    String(unit_type || "").toUpperCase() !== "FIXO" &&
                    String(unit_type || "").toUpperCase() !== "VIAGEM" && (
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="contract_type"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Tipos de Contrato
                        </Label>
                        <Select
                          value={formData.contract_type}
                          onValueChange={(value) =>
                            handleInputChange("contract_type", value)
                          }
                        >
                          <SelectTrigger
                            className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base p-4 flex items-center justify-between min-h-[56px]"
                            style={{
                              height: "56px",
                              minHeight: "56px",
                              lineHeight: "1",
                            }}
                          >
                            <SelectValue placeholder="Selecione o tipo de contrato" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Mensal">Mensal</SelectItem>
                            <SelectItem value="Km Rodado">Km Rodado</SelectItem>
                            <SelectItem value="Viagem">Viagem</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                  {/* Tipo do contrato */}
                  <div className="flex flex-col gap-1 flex-1">
                    <Label
                      htmlFor="unit_type"
                      className="text-sm font-medium text-[#485B6B]"
                    >
                      Tipo
                    </Label>
                    <Select
                      value={unit_type}
                      onValueChange={(value) => {
                        const newUnitType = value as
                          | "TONELADA"
                          | "FIXO"
                          | "TONELADA_LIVRE"
                          | "VIAGEM";
                        setUnitType(newUnitType);
                        setFormData((prev) => ({
                          ...prev,
                          unit_type: newUnitType,
                        }));
                      }}
                    >
                      <SelectTrigger
                        className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base p-4 flex items-center justify-between min-h-[56px]"
                        style={{
                          height: "56px",
                          minHeight: "56px",
                          lineHeight: "1",
                        }}
                      >
                        <SelectValue placeholder="Selecione o tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TONELADA">Tonelada</SelectItem>
                        <SelectItem value="FIXO">Km Rodado</SelectItem>
                        <SelectItem value="VIAGEM">Viagem</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </>
            )}

            {/* Datas */}
            <div className="flex flex-col md:flex-row items-start gap-4">
              <div className="flex-1">
                <DateInput
                  id="start_date"
                  label={`Data de início${isFornecedorMode ? " *" : ""}`}
                  value={formData.start_date}
                  onChange={(value) => handleInputChange("start_date", value)}
                  placeholder="Selecione a data de início"
                  required={false}
                  error={errors.start_date}
                  className="flex-1"
                />
              </div>
              <div className="flex-1">
                <DateInput
                  id="end_date"
                  label={`Data de término${isFornecedorMode ? " *" : ""}`}
                  value={formData.end_date}
                  onChange={(value) => handleInputChange("end_date", value)}
                  placeholder="Selecione a data de término"
                  required={false}
                  error={errors.end_date}
                  className="flex-1"
                />
              </div>
            </div>

            {/* Campos específicos do modo cliente - quantidades */}
            {!isFornecedorMode && (
              <>
                {unit_type === "TONELADA" && (
                  <>
                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="total_quantity"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Quantidade contratada (Toneladas)
                        </Label>
                        <Input
                          id="total_quantity"
                          type="number"
                          step="0.01"
                          value={formData.total_quantity || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "total_quantity",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="25,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label className="text-sm font-medium text-[#485B5B]">
                          Saldo atual
                        </Label>
                        <div className="h-14 bg-white border-2 border-[#FD0544] text-[#FD0544] rounded-lg px-4 flex items-center font-medium text-base">
                          Saldo atual:{" "}
                          {formData.total_quantity
                            ? formData.total_quantity.toLocaleString("pt-BR", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : "0,00"}{" "}
                          Toneladas
                        </div>
                      </div>
                    </div>

                    {/* Novos campos para TONELADA */}
                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="price_per_ton"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Preço por Tonelada (R$/ton) *
                        </Label>
                        <Input
                          id="price_per_ton"
                          type="number"
                          step="0.01"
                          value={formData.price_per_ton || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "price_per_ton",
                              e.target.value ? parseFloat(e.target.value) : undefined
                            )
                          }
                          placeholder="0,00"
                          className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${errors.price_per_ton ? 'border-2 border-red-500' : ''}`}
                          required
                        />
                        {errors.price_per_ton && (
                          <span className="text-red-500 text-sm">{errors.price_per_ton}</span>
                        )}
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="valor_disposicao"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Valor Disposição Final
                        </Label>
                        <Input
                          id="valor_disposicao"
                          type="number"
                          step="0.01"
                          value={formData.valor_disposicao || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "valor_disposicao",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="iss_rate"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Taxa ISS (%)
                        </Label>
                        <Input
                          id="iss_rate"
                          type="number"
                          step="0.01"
                          value={formData.iss_rate || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "iss_rate",
                              e.target.value ? parseFloat(e.target.value) : 5.00
                            )
                          }
                          placeholder="5.00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="ir_rate"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Taxa IR (%)
                        </Label>
                        <Input
                          id="ir_rate"
                          type="number"
                          step="0.01"
                          value={formData.ir_rate || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "ir_rate",
                              e.target.value ? parseFloat(e.target.value) : 1.50
                            )
                          }
                          placeholder="1.50"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="aliquota"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Alíquota
                        </Label>
                        <Input
                          id="aliquota"
                          type="number"
                          step="0.01"
                          value={formData.aliquota || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "aliquota",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1"></div>
                    </div>

                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="valor_cobrado"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Valor Cobrado
                        </Label>
                        <Input
                          id="valor_cobrado"
                          type="number"
                          step="0.01"
                          value={formData.valor_cobrado || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "valor_cobrado",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="local_coleta"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Local de Coleta
                        </Label>
                        <Input
                          id="local_coleta"
                          value={formData.local_coleta}
                          onChange={(e) =>
                            handleInputChange("local_coleta", e.target.value)
                          }
                          placeholder="Digite o local de coleta"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                    </div>
                  </>
                )}

                {unit_type === "TONELADA_LIVRE" && (
                  <>
                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="price_per_ton"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Preço por Tonelada (R$/ton) *
                        </Label>
                        <Input
                          id="price_per_ton"
                          type="number"
                          step="0.01"
                          value={formData.price_per_ton || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "price_per_ton",
                              e.target.value ? parseFloat(e.target.value) : undefined
                            )
                          }
                          placeholder="0,00"
                          className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${errors.price_per_ton ? 'border-2 border-red-500' : ''}`}
                          required
                        />
                        {errors.price_per_ton && (
                          <span className="text-red-500 text-sm">{errors.price_per_ton}</span>
                        )}
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="valor_disposicao"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Valor Disposição Final
                        </Label>
                        <Input
                          id="valor_disposicao"
                          type="number"
                          step="0.01"
                          value={formData.valor_disposicao || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "valor_disposicao",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="iss_rate"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Taxa ISS (%)
                        </Label>
                        <Input
                          id="iss_rate"
                          type="number"
                          step="0.01"
                          value={formData.iss_rate || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "iss_rate",
                              e.target.value ? parseFloat(e.target.value) : 5.00
                            )
                          }
                          placeholder="5.00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="ir_rate"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Taxa IR (%)
                        </Label>
                        <Input
                          id="ir_rate"
                          type="number"
                          step="0.01"
                          value={formData.ir_rate || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "ir_rate",
                              e.target.value ? parseFloat(e.target.value) : 1.50
                            )
                          }
                          placeholder="1.50"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="aliquota"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Alíquota
                        </Label>
                        <Input
                          id="aliquota"
                          type="number"
                          step="0.01"
                          value={formData.aliquota || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "aliquota",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="valor_cobrado"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Valor Cobrado
                        </Label>
                        <Input
                          id="valor_cobrado"
                          type="number"
                          step="0.01"
                          value={formData.valor_cobrado || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "valor_cobrado",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="local_coleta"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Local de Coleta
                        </Label>
                        <Input
                          id="local_coleta"
                          value={formData.local_coleta}
                          onChange={(e) =>
                            handleInputChange("local_coleta", e.target.value)
                          }
                          placeholder="Digite o local de coleta"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                    </div>
                  </>
                )}

                {unit_type === "FIXO" && (
                  <>
                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="total_quantity"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Quantidade contratada (Km Rodado)
                        </Label>
                        <Input
                          id="total_quantity"
                          type="number"
                          step="0.01"
                          value={formData.total_quantity || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "total_quantity",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label className="text-sm font-medium text-[#485B5B]">
                          Saldo atual
                        </Label>
                        <div className="h-14 bg-white border-2 border-[#FD0544] text-[#FD0544] rounded-lg px-4 flex items-center font-medium text-base">
                          Saldo atual:{" "}
                          {formData.total_quantity
                            ? formData.total_quantity.toLocaleString("pt-BR", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : "0,00"}{" "}
                          Km
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="valor_km_rodado"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Valor Km Rodado
                        </Label>
                        <Input
                          id="valor_km_rodado"
                          type="number"
                          step="0.01"
                          value={formData.valor_km_rodado || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "valor_km_rodado",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="aliquota"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Alíquota
                        </Label>
                        <Input
                          id="aliquota"
                          type="number"
                          step="0.01"
                          value={formData.aliquota || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "aliquota",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="local_coleta"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Local de Coleta
                        </Label>
                        <Input
                          id="local_coleta"
                          value={formData.local_coleta}
                          onChange={(e) =>
                            handleInputChange("local_coleta", e.target.value)
                          }
                          placeholder="Digite o local de coleta"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex-1"></div>
                    </div>
                  </>
                )}

                {unit_type === "VIAGEM" && (
                  <>
                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="valor_viagem"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Valor Viagem
                        </Label>
                        <Input
                          id="valor_viagem"
                          type="number"
                          step="0.01"
                          value={formData.valor_viagem || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "valor_viagem",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="aliquota"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Alíquota
                        </Label>
                        <Input
                          id="aliquota"
                          type="number"
                          step="0.01"
                          value={formData.aliquota || ""}
                          onChange={(e) =>
                            handleInputChange(
                              "aliquota",
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                          placeholder="0,00"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-start gap-4">
                      <div className="flex flex-col gap-1 flex-1">
                        <Label
                          htmlFor="local_coleta"
                          className="text-sm font-medium text-[#485B6B]"
                        >
                          Local de Coleta
                        </Label>
                        <Input
                          id="local_coleta"
                          value={formData.local_coleta}
                          onChange={(e) =>
                            handleInputChange("local_coleta", e.target.value)
                          }
                          placeholder="Digite o local de coleta"
                          className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                        />
                      </div>
                      <div className="flex-1"></div>
                    </div>
                  </>
                )}
              </>
            )}

            {/* Anexos */}
            <div className="flex flex-col gap-4 pt-4">
              <Label className="text-sm font-medium text-[#485B6B]">
                Anexos
              </Label>
              <div className="flex items-center gap-4">
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer bg-[#E8ECEF] py-4 px-5 rounded-lg border text-[#5E5B5B] border-[#E8ECEF] text-sm flex items-center gap-4 hover:bg-gray-200 transition-colors"
                >
                  <Upload className="h-4 w-4" />
                  Anexar arquivos
                </label>
                <input
                  id="file-upload"
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileSelect}
                  ref={fileInputRef}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif"
                />
              </div>

              {/* Lista de arquivos selecionados para upload */}
              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-gray-600">
                    Arquivos para upload:
                  </Label>
                  {selectedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <div>
                          <div className="text-sm font-medium text-blue-900">
                            {file.name}
                          </div>
                          <div className="text-xs text-blue-600">
                            {formatFileSize(file.size)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSelectedFile(index)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Lista de anexos existentes */}
              {existingAttachments.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-gray-600">
                    Anexos existentes:
                  </Label>
                  {existingAttachments.map((attachment) => (
                    <div
                      key={attachment.id}
                      className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <FileText className="h-4 w-4 text-gray-600" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {attachment.original_filename}
                          </div>
                          <div className="text-xs text-gray-500">
                            {attachment.file_size
                              ? formatFileSize(attachment.file_size)
                              : "Tamanho desconhecido"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => downloadAttachment(attachment)}
                          disabled={downloadingAttachments.includes(
                            attachment.id!
                          )}
                          className="text-blue-500 hover:text-blue-700 p-1 disabled:opacity-50"
                        >
                          {downloadingAttachments.includes(attachment.id!) ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            removeExistingAttachment(attachment.id!)
                          }
                          disabled={deletingAttachments.includes(
                            attachment.id!
                          )}
                          className="text-red-500 hover:text-red-700 p-1 disabled:opacity-50"
                        >
                          {deletingAttachments.includes(attachment.id!) ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <X className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Indicador de upload em progresso */}
              {uploadingFiles && (
                <div className="flex items-center space-x-2 text-blue-600">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">
                    Fazendo upload dos arquivos...
                  </span>
                </div>
              )}
            </div>

            {/* Botões de ação */}
            <div className="flex flex-col md:flex-row items-center gap-4 pt-4">
              <Button
                type="submit"
                disabled={loading || uploadingFiles}
                className="w-full md:w-[226px] bg-[#FD0544] text-white hover:bg-[#FD0544]/90 rounded-xl h-12 text-base font-semibold gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : uploadingFiles ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enviando anexos...
                  </>
                ) : (
                  "Salvar"
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onClose()}
                disabled={loading || uploadingFiles}
                className="w-full md:w-[107px] rounded-xl h-12 text-base font-semibold text-[#5E5B5B] cursor-pointer"
              >
                Cancelar
              </Button>
            </div>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}
