"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchCompanyByCNPJ, fetchAddressByCEP as fetchCepData } from "@/lib/external-apis";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle, X, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { PiUserCirclePlusFill } from "react-icons/pi";
import { ClientDetailsData } from "./clientes-detalhes";
import React, { useState, useEffect } from "react";
import {
  clientService,
  BRAZILIAN_STATES,
  formatInscricaoEstadual,
} from "@/lib/clients";
import { toast } from "sonner";

interface ClientPopupRegisterProps {
  onClose: (shouldReload?: boolean) => void;
  client?: ClientDetailsData | null;
}

interface ExtraContact {
  id: string;
  type: string;
  value: string;
}

export default function ClientPopupRegister({
  onClose,
  client,
}: ClientPopupRegisterProps) {
  const [formData, setFormData] = useState<{
    razao_social: string;
    cnpj: string;
    endereco: string;
    cidade: string;
    estado: string;
    inscricao_estadual: string;
    cep: string;
    numero: string;
    telefone: string;
    email: string;
    observacoes: string;
    status: string;
  }>({
    razao_social: "",
    cnpj: "",
    endereco: "",
    cidade: "",
    estado: "",
    inscricao_estadual: "",
    cep: "",
    numero: "",
    telefone: "",
    email: "",
    observacoes: "",
    status: "Ativo",
  });

  const [loading, setLoading] = useState(false);
  const [loadingCEP, setLoadingCEP] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<
    { id: number; filename: string; file_size?: number }[]
  >([]);
  const [extraContacts, setExtraContacts] = useState<ExtraContact[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Função para carregar dados completos do cliente
  const loadFullClientData = async (clientId: number) => {
    try {
      const fullClient = await clientService.getClient(clientId);
      console.log("Dados completos do cliente:", fullClient);

      // Atualizar formData com dados completos
      setFormData((prev) => ({
        ...prev,
        cidade: fullClient.cidade || "",
        estado: fullClient.estado || "",
        inscricao_estadual: fullClient.inscricao_estadual || "",
        cep: fullClient.cep || "",
        numero: fullClient.numero || "",
        observacoes: fullClient.observacoes || "",
        status: fullClient.status || "Ativo",
      }));

      // Carregar contatos extras se existirem
      if (fullClient.extra_contacts && fullClient.extra_contacts.length > 0) {
        const formattedExtraContacts = fullClient.extra_contacts.map(
          (contact) => ({
            id: contact.id?.toString() || Date.now().toString(),
            type:
              contact.contact_type === "phone"
                ? "Telefone"
                : contact.contact_type === "email"
                ? "Email"
                : contact.contact_type === "whatsapp"
                ? "WhatsApp"
                : "Telefone",
            value: contact.value,
          })
        );
        setExtraContacts(formattedExtraContacts);
      }

      // Carregar anexos existentes
      if (fullClient.attachments && fullClient.attachments.length > 0) {
        console.log("Anexos encontrados:", fullClient.attachments);
        setExistingAttachments(
          fullClient.attachments.map((att) => ({
            id: att.id || 0,
            filename: att.filename,
            file_size: att.file_size,
          }))
        );
      }
    } catch (error) {
      console.error("Erro ao carregar dados completos do cliente:", error);
    }
  };

  useEffect(() => {
    if (client) {
      // Separar endereço e número se disponível
      const addressParts = client.address.split(",");
      const address = addressParts[0] || "";

      setFormData({
        razao_social: client.name,
        cnpj: client.cnpj,
        endereco: address,
        cidade: "", // Cidade será obtida da API se disponível
        estado: "", // Estado será obtido da API se disponível
        inscricao_estadual: "", // Inscrição estadual será obtida da API se disponível
        cep: "", // CEP será obtido da API se disponível
        numero: "", // Número será obtido da API se disponível
        telefone:
          client.contacts.find(
            (c) => c.type === "Telefone" || c.type === "phone"
          )?.value || "",
        email:
          client.contacts.find((c) => c.type === "Email" || c.type === "email")
            ?.value || "",
        observacoes: "", // Será preenchido quando carregarmos os dados completos
        status: "Ativo",
      });

      // Carregar contatos extras (excluindo telefone e email principais)
      const mainContacts = ["Telefone", "Email", "phone", "email"];
      const extraContactsFromClient = client.contacts
        .filter((contact) => !mainContacts.includes(contact.type))
        .map((contact, index) => ({
          id: `existing_${index}`,
          type:
            contact.type === "whatsapp"
              ? "WhatsApp"
              : contact.type === "phone"
              ? "Telefone"
              : contact.type === "email"
              ? "Email"
              : contact.type,
          value: contact.value,
        }));

      setExtraContacts(extraContactsFromClient);

      // Carregar dados completos do cliente via API
      loadFullClientData(client.id);
    }
  }, [client]);

  // Funções de formatação
  const formatCPF = (value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length <= 11) {
      return cleaned
        .replace(/^(\d{3})(\d)/, "$1.$2")
        .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
        .replace(/\.(\d{3})(\d)/, ".$1-$2");
    }
    return value;
  };

  const formatCNPJ = (value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length <= 14) {
      return cleaned
        .replace(/^(\d{2})(\d)/, "$1.$2")
        .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
        .replace(/\.(\d{3})(\d)/, ".$1/$2")
        .replace(/(\d{4})(\d)/, "$1-$2");
    }
    return value;
  };

  const formatDocument = (value: string) => {
    const cleaned = value.replace(/\D/g, "");

    if (cleaned.length <= 11) {
      return formatCPF(value);
    } else {
      return formatCNPJ(value.slice(0, 18));
    }
  };

  const formatPhone = (value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length <= 11) {
      if (cleaned.length <= 10) {
        return cleaned
          .replace(/^(\d{2})(\d)/, "($1) $2")
          .replace(/(\d{4})(\d)/, "$1-$2");
      } else {
        return cleaned
          .replace(/^(\d{2})(\d)/, "($1) $2")
          .replace(/(\d{5})(\d)/, "$1-$2");
      }
    }
    return value;
  };

  const formatCEP = (value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length <= 8) {
      return cleaned.replace(/^(\d{5})(\d)/, "$1-$2");
    }
    return value;
  };

  // Função para buscar dados da empresa pelo CNPJ
  const fetchCompanyDataByCNPJ = async (cnpj: string) => {
    const cleanedCNPJ = cnpj.replace(/\D/g, "");
    if (cleanedCNPJ.length !== 14) return;

    try {
      setLoading(true);
      const result = await fetchCompanyByCNPJ(cleanedCNPJ);

      if (result?.source === "brasilapi") {
        const d = result.data;
        const enderecoCompleto = [d.logradouro, d.numero, d.complemento, d.bairro]
          .filter(Boolean)
          .join(", ");
        const cepFormatado = d.cep ? formatCEP(d.cep.replace(/\D/g, "")) : "";

        setFormData((prev) => ({
          ...prev,
          razao_social: d.razao_social || prev.razao_social,
          endereco: enderecoCompleto || prev.endereco,
          cidade: d.municipio || prev.cidade,
          estado: d.uf || prev.estado,
          cep: cepFormatado || prev.cep,
          numero: d.numero || prev.numero,
          telefone: d.ddd_telefone_1
            ? formatPhone(d.ddd_telefone_1.replace(/\D/g, ""))
            : prev.telefone,
          email: d.email || prev.email,
        }));

        toast.success("Dados da empresa preenchidos automaticamente!");
      } else if (result?.source === "publica") {
        const est = result.data.estabelecimento!;
        const enderecoCompleto = [
          est.logradouro,
          est.numero,
          est.complemento,
          est.bairro,
        ]
          .filter(Boolean)
          .join(" ");
        const cepFormatado = est.cep ? formatCEP(est.cep.replace(/\D/g, "")) : "";

        setFormData((prev) => ({
          ...prev,
          razao_social: est.razao_social || prev.razao_social,
          endereco: enderecoCompleto || prev.endereco,
          cidade: est.cidade?.nome || prev.cidade,
          estado: est.estado?.sigla || prev.estado,
          cep: cepFormatado || prev.cep,
          numero: est.numero || prev.numero,
          telefone: est.telefone1
            ? formatPhone(`${est.ddd1}${est.telefone1}`.replace(/\D/g, ""))
            : prev.telefone,
          email: est.email || prev.email,
        }));

        toast.success("Dados da empresa preenchidos automaticamente!");
      } else {
        toast.error("CNPJ não encontrado");
      }
    } catch (error) {
      console.error("Erro ao buscar dados do CNPJ:", error);
      toast.error("Erro ao buscar dados do CNPJ. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  // Função para buscar dados do endereço pelo CEP
  const fetchAddressByCEPHandler = async (cep: string) => {
    const cleanedCEP = cep.replace(/\D/g, "");
    if (cleanedCEP.length !== 8) return;

    try {
      setLoadingCEP(true);
      const data = await fetchCepData(cleanedCEP);

      if (data) {
        const enderecoCompleto = [
          data.logradouro,
          data.bairro,
          data.complemento,
        ]
          .filter(Boolean)
          .join(", ");

        setFormData((prev) => ({
          ...prev,
          endereco: enderecoCompleto || prev.endereco,
          cidade: data.localidade || prev.cidade,
          estado: data.uf || prev.estado,
        }));

        toast.success("Endereço preenchido automaticamente!");
      }
    } catch {
      toast.error("Erro ao buscar dados do CEP. Tente novamente.");
    } finally {
      setLoadingCEP(false);
    }
  };

  // Funções de validação
  const validateCPF = (cpf: string) => {
    const cleaned = cpf.replace(/\D/g, "");
    if (cleaned.length !== 11) return false;

    // Verificar se todos os dígitos são iguais
    if (/^(\d)\1+$/.test(cleaned)) return false;

    let soma = 0;
    let resto;

    for (let i = 1; i <= 9; i++) {
      soma = soma + parseInt(cleaned.substring(i - 1, i)) * (11 - i);
    }
    resto = (soma * 10) % 11;

    if ((resto === 10) || (resto === 11)) resto = 0;
    if (resto !== parseInt(cleaned.substring(9, 10))) return false;

    soma = 0;
    for (let i = 1; i <= 10; i++) {
      soma = soma + parseInt(cleaned.substring(i - 1, i)) * (12 - i);
    }
    resto = (soma * 10) % 11;

    if ((resto === 10) || (resto === 11)) resto = 0;
    if (resto !== parseInt(cleaned.substring(10, 11))) return false;

    return true;
  };

  const validateCNPJ = (cnpj: string) => {
    const cleaned = cnpj.replace(/\D/g, "");
    if (cleaned.length !== 14) return false;

    // Verificar se todos os dígitos são iguais
    if (/^(\d)\1+$/.test(cleaned)) return false;

    // Validação dos dígitos verificadores
    let soma = 0;
    let pos = 5;
    for (let i = 0; i < 12; i++) {
      soma += parseInt(cleaned.charAt(i)) * pos--;
      if (pos < 2) pos = 9;
    }
    let resto = soma % 11;
    if (resto < 2) resto = 0;
    else resto = 11 - resto;
    if (resto !== parseInt(cleaned.charAt(12))) return false;

    soma = 0;
    pos = 6;
    for (let i = 0; i < 13; i++) {
      soma += parseInt(cleaned.charAt(i)) * pos--;
      if (pos < 2) pos = 9;
    }
    resto = soma % 11;
    if (resto < 2) resto = 0;
    else resto = 11 - resto;
    return resto === parseInt(cleaned.charAt(13));
  };

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { id, value } = e.target;
    let formattedValue = value;

    // Aplicar formatação automática
    if (id === "cnpj") {
      formattedValue = formatDocument(value);

      // Se o documento foi completamente preenchido, buscar dados automaticamente
      const cleanedDoc = formattedValue.replace(/\D/g, "");
      if (cleanedDoc.length === 14 && validateCNPJ(formattedValue)) {
        // Usar setTimeout para evitar muitas chamadas seguidas
        setTimeout(() => {
          fetchCompanyDataByCNPJ(formattedValue);
        }, 500);
      }
    } else if (id === "telefone") {
      formattedValue = formatPhone(value);
    } else if (id === "inscricao_estadual") {
      formattedValue = formatInscricaoEstadual(value);
    } else if (id === "cep") {
      formattedValue = formatCEP(value);

      // Se o CEP foi completamente preenchido (8 dígitos), buscar dados automaticamente
      const cleanedCEP = formattedValue.replace(/\D/g, "");
      if (cleanedCEP.length === 8) {
        // Usar setTimeout para evitar muitas chamadas seguidas
        setTimeout(() => {
          fetchAddressByCEPHandler(formattedValue);
        }, 500);
      }
    }

    setFormData((prev) => ({ ...prev, [id]: formattedValue }));
    clearError(id);
  };

  const handleSelectChange = (value: string) => {
    console.log("Estado selecionado:", value);
    setFormData((prev) => ({ ...prev, estado: value }));
    clearError("estado");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    // Validar tipos de arquivo permitidos
    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
    ];

    const validFiles = files.filter((file) => {
      if (!allowedTypes.includes(file.type)) {
        toast.error(`Tipo de arquivo não suportado: ${file.name}`);
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        // 10MB
        toast.error(`Arquivo muito grande: ${file.name}`);
        return false;
      }
      return true;
    });

    setSelectedFiles((prev) => [...prev, ...validFiles]);

    if (validFiles.length > 0) {
      toast.success(`${validFiles.length} arquivo(s) anexado(s) com sucesso!`);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    toast.success("Arquivo removido!");
  };

  const removeExistingAttachment = async (
    attachmentId: number,
    clientId: number
  ) => {
    try {
      await clientService.deleteAttachment(clientId, attachmentId);
      setExistingAttachments((prev) =>
        prev.filter((att) => att.id !== attachmentId)
      );
      toast.success("Anexo removido!");
    } catch (error) {
      console.error("Erro ao remover anexo:", error);
      toast.error("Erro ao remover anexo");
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const addExtraContact = () => {
    const newContact: ExtraContact = {
      id: Date.now().toString(),
      type: "Telefone",
      value: "",
    };
    setExtraContacts((prev) => [...prev, newContact]);
    toast.success("Contato adicional adicionado!");
  };

  const removeExtraContact = (id: string) => {
    setExtraContacts((prev) => prev.filter((contact) => contact.id !== id));
    toast.success("Contato removido!");
  };

  const updateExtraContact = (id: string, value: string) => {
    const contact = extraContacts.find((c) => c.id === id);
    let formattedValue = value;

    // Aplicar formatação baseada no tipo
    if (contact?.type === "Telefone" || contact?.type === "WhatsApp") {
      formattedValue = formatPhone(value);
    }

    setExtraContacts((prev) =>
      prev.map((contact) =>
        contact.id === id ? { ...contact, value: formattedValue } : contact
      )
    );

    // Limpar erro do contato extra
    const index = extraContacts.findIndex((c) => c.id === id);
    if (index !== -1) {
      clearError(`extra_contact_${index}`);
    }
  };

  const updateExtraContactType = (id: string, type: string) => {
    setExtraContacts((prev) =>
      prev.map((contact) =>
        contact.id === id ? { ...contact, type } : contact
      )
    );
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validar nome/razão social (obrigatório)
    if (!formData.razao_social.trim()) {
      newErrors.razao_social = "Nome/Razão Social é obrigatório";
    }

    // Validar CNPJ/CPF (se preenchido, deve ser válido)
    if (formData.cnpj) {
      const cleanedDoc = formData.cnpj.replace(/\D/g, "");
      if (cleanedDoc.length === 11) {
        if (!validateCPF(formData.cnpj)) {
          newErrors.cnpj = "CPF inválido";
        }
      } else if (cleanedDoc.length === 14) {
        if (!validateCNPJ(formData.cnpj)) {
          newErrors.cnpj = "CNPJ inválido";
        }
      } else {
        newErrors.cnpj = "Documento inválido (CPF ou CNPJ)";
      }
    }

    // Validar email (se preenchido, deve ser válido)
    if (formData.email && !validateEmail(formData.email)) {
      newErrors.email = "Email inválido";
    }

    // Validar telefone (mínimo 10 dígitos se preenchido)
    if (formData.telefone) {
      const cleanPhone = formData.telefone.replace(/\D/g, "");
      if (cleanPhone.length < 10) {
        newErrors.telefone = "Telefone deve ter pelo menos 10 dígitos";
      }
    }

    // Validar contatos extras
    extraContacts.forEach((contact, index) => {
      if (!contact.value.trim()) {
        newErrors[`extra_contact_${index}`] = "Valor do contato é obrigatório";
      } else if (contact.type === "Email" && !validateEmail(contact.value)) {
        newErrors[`extra_contact_${index}`] = "Email inválido";
      } else if (contact.type !== "Email") {
        const cleanPhone = contact.value.replace(/\D/g, "");
        if (cleanPhone.length < 10) {
          newErrors[`extra_contact_${index}`] =
            "Telefone deve ter pelo menos 10 dígitos";
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validar formulário antes de enviar
    if (!validateForm()) {
      toast.error("Por favor, corrija os erros no formulário");
      return;
    }

    setLoading(true);

    try {
      // Debug detalhado
      console.log("=== DEBUG FORMULÁRIO ===");
      console.log("FormData completo:", formData);
      console.log("Estado selecionado:", formData.estado);
      console.log(
        "Observações (length):",
        formData.observacoes?.length,
        "content:",
        formData.observacoes
      );
      console.log("Contatos extras:", extraContacts);
      console.log("Arquivos selecionados:", selectedFiles);
      console.log("Cliente sendo editado:", client ? "SIM" : "NÃO");

      // Processar CNPJ
      const processedCnpj = formData.cnpj
        ? formData.cnpj.replace(/\D/g, "")
        : "";
      console.log(
        "CNPJ original:",
        formData.cnpj,
        "CNPJ processado:",
        processedCnpj
      );

      // Preparar dados para a API
      const clientData = {
        razao_social: formData.razao_social || undefined,
        cnpj: processedCnpj || undefined,
        endereco: formData.endereco || undefined,
        numero: formData.numero || undefined,
        bairro: undefined,
        cidade: formData.cidade || undefined,
        estado: formData.estado || undefined,
        inscricao_estadual: formData.inscricao_estadual || undefined,
        cep: formData.cep ? formData.cep.replace(/\D/g, "") : undefined,
        email: formData.email || undefined,
        telefone: formData.telefone || undefined,
        observacoes: formData.observacoes || undefined,
        status: formData.status || "Ativo",
        extra_contacts: extraContacts
          .filter((contact) => contact.value.trim() !== "") // Filtrar contatos vazios
          .map((contact) => ({
            contact_type:
              contact.type === "Telefone"
                ? "phone"
                : contact.type === "Email"
                ? "email"
                : contact.type === "WhatsApp"
                ? "whatsapp"
                : "phone",
            value: contact.value.trim(),
          })),
      };

      console.log("=== DADOS SENDO ENVIADOS ===");
      console.log("Estado no clientData:", clientData.estado);
      console.log("Observações no clientData:", clientData.observacoes);
      console.log("Extra contacts no clientData:", clientData.extra_contacts);

      console.log("Dados sendo enviados:", clientData);
      console.log("Arquivos anexados:", selectedFiles);
      console.log("Contatos extras:", extraContacts);

      let savedClientId: number;

      if (client) {
        // Editar cliente existente
        await clientService.updateClient(client.id, clientData);
        savedClientId = client.id;
        toast.success("Cliente atualizado com sucesso!");
      } else {
        // Criar novo cliente
        const newClient = await clientService.createClient(clientData);
        savedClientId = newClient.id;
        toast.success("Cliente cadastrado com sucesso!");
      }

      // Upload dos arquivos
      if (selectedFiles.length > 0) {
        console.log(
          "Processando",
          selectedFiles.length,
          "arquivos para upload"
        );
        console.log(
          "Arquivos:",
          selectedFiles.map((f) => ({
            name: f.name,
            size: f.size,
            type: f.type,
          }))
        );

        try {
          await clientService.uploadAttachments(savedClientId, selectedFiles);
          toast.success(
            `✓ ${selectedFiles.length} arquivo(s) anexado(s) com sucesso!`
          );
        } catch (error) {
          console.error("Erro no upload:", error);
          toast.error("Cliente salvo, mas houve erro no upload dos arquivos");
        }
      }

      onClose(true); // Pass true to indicate data should be reloaded
    } catch (error: unknown) {
      console.error("Erro ao salvar cliente:", error);

      // Handle specific error cases
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "status" in error.response &&
        error.response.status === 400
      ) {
        const errorResponse = error.response as { data?: { detail?: string } };
        const errorMessage = errorResponse.data?.detail || "Dados inválidos";
        toast.error(`Erro de validação: ${errorMessage}`);
      } else {
        toast.error("Erro ao salvar cliente. Tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  const isEditing = !!client;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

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
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-4 md:gap-8">
          <div className="flex justify-between items-center w-full">
            <h2 className="font-medium text-lg md:text-2xl leading-9 text-black">
              {isEditing ? "Editar cliente" : "Novo cliente"}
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
            {/* CNPJ/CPF e Nome/Razão Social */}
            <div className="flex flex-col md:flex-row items-start gap-4">
              <div className="flex flex-col gap-1 w-full md:flex-shrink-0 md:w-[220px]">
                <Label
                  htmlFor="cnpj"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  CNPJ/CPF{" "}
                  {loading && (
                    <span className="text-blue-500">(buscando dados...)</span>
                  )}
                </Label>
                <div className="relative">
                  <Input
                    id="cnpj"
                    placeholder="000.000.000-00 ou 00.000.000/0000-00"
                    maxLength={18}
                    className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 pr-10 ${
                      errors.cnpj ? "border-2 border-red-500 bg-red-50" : ""
                    }`}
                    value={formData.cnpj}
                    onChange={handleChange}
                    disabled={loading}
                  />
                  {loading && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                    </div>
                  )}
                </div>
                {errors.cnpj && (
                  <span className="text-red-500 text-sm">{errors.cnpj}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-1">
                <Label
                  htmlFor="razao_social"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Nome/Razão Social *
                </Label>
                <Input
                  id="razao_social"
                  placeholder="Ex: Empresa Acme LTDA"
                  maxLength={100}
                  className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 truncate ${
                    errors.razao_social
                      ? "border-2 border-red-500 bg-red-50"
                      : ""
                  }`}
                  value={formData.razao_social}
                  onChange={handleChange}
                />
                <div className="text-xs text-gray-500 text-right">
                  {formData.razao_social.length}/100
                </div>
                {errors.razao_social && (
                  <span className="text-red-500 text-sm">
                    {errors.razao_social}
                  </span>
                )}
              </div>
            </div>

            {/* Inscrição Estadual e CEP */}
            <div className="flex flex-col md:flex-row items-start gap-4">
              <div className="flex flex-col gap-1 w-full md:flex-shrink-0 md:w-[180px]">
                <Label
                  htmlFor="inscricao_estadual"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Inscrição Estadual
                </Label>
                <Input
                  id="inscricao_estadual"
                  placeholder="000.000.000-0"
                  maxLength={15}
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                  value={formData.inscricao_estadual}
                  onChange={handleChange}
                />
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-shrink-0 md:w-[140px]">
                <Label
                  htmlFor="cep"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  CEP{" "}
                  {loadingCEP && (
                    <span className="text-blue-500">(buscando...)</span>
                  )}
                </Label>
                <div className="relative">
                  <Input
                    id="cep"
                    placeholder="00000-000"
                    maxLength={9}
                    className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 pr-10"
                    value={formData.cep}
                    onChange={handleChange}
                    disabled={loadingCEP}
                  />
                  {loadingCEP && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-1">
                <Label
                  htmlFor="endereco"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Endereço
                </Label>
                <Input
                  id="endereco"
                  placeholder="Rua, avenida, travessa..."
                  maxLength={200}
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                  value={formData.endereco}
                  onChange={handleChange}
                />
                <div className="text-xs text-gray-500 text-right">
                  {formData.endereco.length}/200
                </div>
              </div>
            </div>

            {/* Cidade, Número e Estado */}
            <div className="flex flex-col md:flex-row items-start gap-4">
              <div className="flex flex-col gap-1 w-full md:flex-1">
                <Label
                  htmlFor="cidade"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Cidade
                </Label>
                <Input
                  id="cidade"
                  placeholder="São Paulo"
                  maxLength={100}
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                  value={formData.cidade}
                  onChange={handleChange}
                />
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-shrink-0 md:w-[100px]">
                <Label
                  htmlFor="numero"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Número
                </Label>
                <Input
                  id="numero"
                  placeholder="1234"
                  maxLength={10}
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                  value={formData.numero}
                  onChange={handleChange}
                />
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-shrink-0 md:w-[75px]">
                <Label
                  htmlFor="estado"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Estado
                </Label>
                <Select
                  value={formData.estado}
                  onValueChange={handleSelectChange}
                >
                  <SelectTrigger
                    id="estado"
                    className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base p-4 flex items-center justify-between"
                    style={{ height: "56px", minHeight: "56px" }}
                  >
                    <SelectValue placeholder="UF" />
                  </SelectTrigger>
                  <SelectContent className="w-full h-full">
                    {BRAZILIAN_STATES.map((state) => (
                      <SelectItem key={state} value={state}>
                        {state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Contatos */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-col md:flex-row items-start gap-4">
                <div className="flex flex-col gap-1 flex-1">
                  <Label
                    htmlFor="telefone"
                    className="text-sm font-medium text-[#485B6B]"
                  >
                    Contato
                  </Label>
                  <Input
                    id="telefone"
                    placeholder="(00) 00000-0000"
                    maxLength={15}
                    className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${
                      errors.telefone ? "border-2 border-red-500 bg-red-50" : ""
                    }`}
                    value={formData.telefone}
                    onChange={handleChange}
                  />
                  {errors.telefone && (
                    <span className="text-red-500 text-sm">
                      {errors.telefone}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1 flex-1">
                  <Label
                    htmlFor="email"
                    className="text-sm font-medium text-[#485B6B]"
                  >
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="ex: email@email.com"
                    maxLength={100}
                    className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${
                      errors.email ? "border-2 border-red-500 bg-red-50" : ""
                    }`}
                    value={formData.email}
                    onChange={handleChange}
                  />
                  <div className="text-xs text-gray-500 text-right">
                    {formData.email.length}/100
                  </div>
                  {errors.email && (
                    <span className="text-red-500 text-sm">{errors.email}</span>
                  )}
                </div>
              </div>

              {/* Contatos Extras */}
              {extraContacts.map((contact, index) => (
                <motion.div
                  key={contact.id}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col md:flex-row items-start gap-4"
                >
                  <div className="flex flex-col gap-1 w-[200px]">
                    <Label className="text-sm font-medium text-[#485B6B]">
                      Tipo
                    </Label>
                    <Select
                      value={contact.type}
                      onValueChange={(value) =>
                        updateExtraContactType(contact.id, value)
                      }
                    >
                      <SelectTrigger className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Telefone">Telefone</SelectItem>
                        <SelectItem value="Email">Email</SelectItem>
                        <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1 flex-1">
                    <Label className="text-sm font-medium text-[#485B6B]">
                      Contato
                    </Label>
                    <Input
                      type={contact.type === "Email" ? "email" : "tel"}
                      placeholder={
                        contact.type === "Email"
                          ? "email@exemplo.com"
                          : "(00) 00000-0000"
                      }
                      maxLength={contact.type === "Email" ? 100 : 15}
                      className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${
                        errors[`extra_contact_${index}`]
                          ? "border-2 border-red-500 bg-red-50"
                          : ""
                      }`}
                      value={contact.value}
                      onChange={(e) =>
                        updateExtraContact(contact.id, e.target.value)
                      }
                    />
                    <div className="text-xs text-gray-500 text-right">
                      {contact.value.length}/
                      {contact.type === "Email" ? 100 : 15}
                    </div>
                    {errors[`extra_contact_${index}`] && (
                      <span className="text-red-500 text-sm">
                        {errors[`extra_contact_${index}`]}
                      </span>
                    )}
                  </div>
                  <div className="flex items-end h-14">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeExtraContact(contact.id)}
                      className="text-[#94A3B8] hover:text-[#FD0544] p-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={addExtraContact}
                className="w-full md:w-[253px] h-14 rounded-lg border-2 border-[#E8ECEF] justify-center items-center gap-4 text-[#5E5B5B] text-base font-normal bg-white hover:bg-gray-50 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Adicionar contato extra
              </Button>
            </div>

            {/* Observações e Anexos */}
            {/* Status do Cliente */}
            <div className="flex flex-col gap-1 w-full">
              <Label
                htmlFor="status"
                className="text-sm font-medium text-[#485B6B]"
              >
                Status *
              </Label>
              <Select
                value={formData.status}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, status: value }))
                }
              >
                <SelectTrigger className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base px-4 py-7">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="observacoes"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Observações Gerais
                </Label>
                <Textarea
                  id="observacoes"
                  placeholder="Assunto..."
                  maxLength={500}
                  className="h-[112px] bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 resize-none"
                  value={formData.observacoes}
                  onChange={handleChange}
                />
                <div className="text-xs text-gray-500 text-right">
                  {formData.observacoes.length}/500
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="anexos"
                  className="text-sm font-medium text-[#485B6B]"
                >
                  Anexos
                </Label>
                <div className="flex flex-col gap-2">
                  <Button
                    asChild
                    type="button"
                    variant="outline"
                    className="w-full md:w-[193px] h-14 rounded-lg border-2 border-[#E8ECEF] justify-center items-center gap-4 text-[#5E5B5B] text-base font-normal bg-white hover:bg-gray-50 cursor-pointer"
                  >
                    <label htmlFor="anexos">
                      <PlusCircle className="w-4 h-4" />
                      <span>Anexar arquivos</span>
                    </label>
                  </Button>
                  <Input
                    id="anexos"
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                  />

                  {/* Exibir anexos existentes */}
                  {existingAttachments.length > 0 && (
                    <div className="flex flex-col gap-2 mt-2">
                      <span className="text-sm text-[#485B6B] font-medium">
                        Anexos existentes ({existingAttachments.length}):
                      </span>
                      {existingAttachments.map((attachment) => (
                        <div
                          key={attachment.id}
                          className="flex items-center justify-between p-3 bg-[#E8F4FD] rounded-lg border border-[#B3D9F2]"
                        >
                          <div className="flex flex-col gap-1 flex-1 min-w-0">
                            <button
                              onClick={() =>
                                client &&
                                clientService.downloadAttachment(
                                  client.id,
                                  attachment.id,
                                  attachment.filename
                                )
                              }
                              className="text-sm font-medium text-blue-600 hover:text-blue-800 underline truncate text-left"
                              title={`Baixar ${attachment.filename}`}
                            >
                              {attachment.filename}
                            </button>
                            {attachment.file_size && (
                              <span className="text-xs text-[#94A3B8]">
                                {formatFileSize(attachment.file_size)}
                              </span>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              client &&
                              removeExistingAttachment(attachment.id, client.id)
                            }
                            className="text-[#94A3B8] hover:text-[#FD0544] p-1 ml-2 flex-shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Exibir arquivos selecionados */}
                  {selectedFiles.length > 0 && (
                    <div className="flex flex-col gap-2 mt-2">
                      <span className="text-sm text-[#485B6B] font-medium">
                        Novos arquivos ({selectedFiles.length}):
                      </span>
                      {selectedFiles.map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-lg border border-[#E8ECEF]"
                        >
                          <div className="flex flex-col gap-1 flex-1 min-w-0">
                            <span className="text-sm font-medium text-[#485B6B] truncate">
                              {file.name}
                            </span>
                            <span className="text-xs text-[#94A3B8]">
                              {formatFileSize(file.size)}
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                            className="text-[#94A3B8] hover:text-[#FD0544] p-1 ml-2 flex-shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </form>

          <hr className="border-t border-[#E6E6E6]" />

          <div className="flex flex-col md:flex-row items-center gap-4">
            <Button
              type="submit"
              disabled={loading}
              onClick={handleSubmit}
              className="w-full md:w-[226px] bg-[#FD0544] text-white hover:bg-[#FD0544]/90 rounded-xl h-12 text-base font-semibold gap-2 cursor-pointer"
            >
              <PiUserCirclePlusFill size={20} />
              {loading ? "Salvando..." : isEditing ? "Salvar" : "Salvar"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onClose()}
              className="w-full md:w-[107px] rounded-xl h-12 text-base font-semibold text-[#5E5B5B] cursor-pointer"
            >
              Cancelar
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
