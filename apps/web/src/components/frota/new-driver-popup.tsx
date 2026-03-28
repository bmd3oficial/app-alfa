"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DateInput } from "@/components/ui/date-input";
import { FileText, CalendarIcon, X, Plus } from "lucide-react";
import { format, isValid } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useState, useEffect } from "react";
import { driverService, DriverCreate, DriverUpdate } from "@/lib/frota";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Comments } from "@/components/ui/comments";

interface DriverToEdit {
  id?: number;
  nome: string;
  cpf?: string;
  cidade?: string;
  cep?: string;
  numero?: string;
  estado?: string;
  telefone?: string;
  email?: string;
  password?: string;
  cnh: string;
  vencimento_cnh?: string;
  laudo_toxicologico: "Aprovado" | "Reprovado" | "Nao Aplicável";
  observacoes?: string;
  status: "Ativo" | "Inativo";

  rua?: string;
  numcnh?: string;
  vencimento_laudo?: string;
  vencimento_mopp?: string;
  mopp: "Aprovado" | "Reprovado" | "Nao Aplicável";
}

interface NewDriverPopupProps {
  onClose: () => void;
  driverToEdit?: DriverToEdit;
}

export function NewDriverPopup({ onClose, driverToEdit }: NewDriverPopupProps) {
  const [nome, setNome] = useState(driverToEdit?.nome || "");
  const [cpf, setCpf] = useState("");
  const [cidade, setCidade] = useState("");
  const [cep, setCep] = useState("");
  const [numero, setNumero] = useState("");
  const [estado, setEstado] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cnh, setCnh] = useState(driverToEdit?.cnh || "");
  const [vencimentoCnh, setVencimentoCnh] = useState("");
  const [laudoToxicologico, setLaudoToxicologico] = useState<
    "Aprovado" | "Reprovado"
  >(driverToEdit?.laudo_toxicologico || "Aprovado");
  const [observacoes, setObservacoes] = useState("");
  const [status, setStatus] = useState<"Ativo" | "Inativo">(
    driverToEdit?.status || "Ativo"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const [rua, setRua] = useState(driverToEdit?.rua || "");
  const [mopp, setMopp] = useState<"Aprovado" | "Reprovado">(
    driverToEdit?.mopp || "Aprovado"
  );
  const [vencimentoMopp, setVencimentoMopp] = useState("");
  const [vencimentoLaudo, setVencimentoLaudo] = useState("");
  const [numcnh, setNumCnh] = useState(driverToEdit?.numcnh || "");

  const [existingAttachments, setExistingAttachments] = useState<Attachment[]>(
    []
  );
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);

  const formatCPF = (value: string) => {
    const cpfClean = value.replace(/\D/g, "");
    if (cpfClean.length <= 3) {
      return cpfClean;
    } else if (cpfClean.length <= 6) {
      return `${cpfClean.slice(0, 3)}.${cpfClean.slice(3)}`;
    } else if (cpfClean.length <= 9) {
      return `${cpfClean.slice(0, 3)}.${cpfClean.slice(3, 6)}.${cpfClean.slice(
        6
      )}`;
    } else {
      return `${cpfClean.slice(0, 3)}.${cpfClean.slice(3, 6)}.${cpfClean.slice(
        6,
        9
      )}-${cpfClean.slice(9, 11)}`;
    }
  };

  const cleanCPF = (value: string) => {
    return value.replace(/\D/g, "");
  };

  const formatPhone = (value: string) => {
    const phoneClean = value.replace(/\D/g, "");
    if (phoneClean.length <= 2) {
      return phoneClean;
    } else if (phoneClean.length <= 6) {
      return `(${phoneClean.slice(0, 2)}) ${phoneClean.slice(2)}`;
    } else if (phoneClean.length <= 10) {
      return `(${phoneClean.slice(0, 2)}) ${phoneClean.slice(
        2,
        6
      )}-${phoneClean.slice(6)}`;
    } else {
      return `(${phoneClean.slice(0, 2)}) ${phoneClean.slice(
        2,
        7
      )}-${phoneClean.slice(7, 11)}`;
    }
  };

  const cleanPhone = (value: string) => {
    return value.replace(/\D/g, "");
  };

  const formatCEP = (value: string) => {
    const cepClean = value.replace(/\D/g, "");
    if (cepClean.length <= 5) {
      return cepClean;
    } else {
      return `${cepClean.slice(0, 5)}-${cepClean.slice(5, 8)}`;
    }
  };

  const cleanCEP = (value: string) => {
    return value.replace(/\D/g, "");
  };

  useEffect(() => {
    if (driverToEdit) {
      setNome(driverToEdit.nome || "");
      setCnh(driverToEdit.cnh ? driverToEdit.cnh.toLowerCase() : "");
      setStatus(driverToEdit.status || "Ativo");
      setLaudoToxicologico(driverToEdit.laudo_toxicologico || "Aprovado");

      if (driverToEdit.vencimento_cnh) {
        try {
          const vencimentoDate = new Date(driverToEdit.vencimento_cnh);
          if (isValid(vencimentoDate)) {
            setVencimentoCnh(format(vencimentoDate, "yyyy-MM-dd"));
          } else {
            setVencimentoCnh("");
          }
        } catch (error) {
          console.error("Erro ao processar data de vencimento CNH:", error);
          setVencimentoCnh("");
        }
      } else {
        setVencimentoCnh("");
      }

      if (driverToEdit.cpf) {
        setCpf(formatCPF(driverToEdit.cpf));
      } else {
        setCpf("");
      }
      if (driverToEdit.vencimento_mopp) {
        try {
          const moppDate = new Date(driverToEdit.vencimento_mopp);
          if (isValid(moppDate)) {
            setVencimentoMopp(format(moppDate, "yyyy-MM-dd"));
          } else {
            setVencimentoMopp("");
          }
        } catch (error) {
          console.error("Erro ao processar data de vencimento MOPP:", error);
          setVencimentoMopp("");
        }
      } else {
        setVencimentoMopp("");
      }

      // NEW: Handle vencimento_laudo (toxicologico)
      if (driverToEdit.vencimento_laudo) {
        try {
          const laudoDate = new Date(driverToEdit.vencimento_laudo);
          if (isValid(laudoDate)) {
            setVencimentoLaudo(format(laudoDate, "yyyy-MM-dd"));
          } else {
            setVencimentoLaudo("");
          }
        } catch (error) {
          console.error(
            "Erro ao processar data de vencimento Laudo Toxicológico:",
            error
          );
          setVencimentoLaudo("");
        }
      } else {
        setVencimentoLaudo("");
      }
      if (driverToEdit.id) {
        setTelefone(
          driverToEdit.telefone ? formatPhone(driverToEdit.telefone) : ""
        );
        setEmail(driverToEdit.email || "");
        setPassword("");
        setObservacoes(driverToEdit.observacoes || "");
        setCidade(driverToEdit.cidade || "");
        setCep(driverToEdit.cep ? formatCEP(driverToEdit.cep) : "");
        setNumero(driverToEdit.numero || "");
        setEstado(driverToEdit.estado || "");
      } else {
        setTelefone("");
        setEmail("");
        setPassword("");
        setObservacoes("");
        setCidade("");
        setCep("");
        setNumero("");
        setEstado("");
      }
    }
  }, [driverToEdit]);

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
    const maxSize = 10 * 1024 * 1024; // 10MB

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

    setSelectedFiles((prev) => [...prev, ...validFiles]);
    e.target.value = "";
  };
  const handleDeleteAttachment = async (attachmentId: number) => {
    if (!driverToEdit?.id) return;
    try {
      await driverService.deleteAttachment(driverToEdit.id, attachmentId);
      setExistingAttachments((prev) =>
        prev.filter((att) => att.id !== attachmentId)
      );
      toast.success("Anexo excluído com sucesso");
    } catch (error) {
      console.error("Error deleting attachment:", error);
      toast.error("Erro ao excluir anexo");
    }
  };
  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const errors: string[] = [];

    if (!nome.trim()) errors.push("Nome é obrigatório");

    if (!cpf.trim()) {
      errors.push("CPF é obrigatório");
    } else {
      const cpfClean = cleanCPF(cpf);
      if (cpfClean.length !== 11) errors.push("CPF deve ter 11 dígitos");
    }

    if (!rua.trim()) errors.push("A rua é obrigatória");
    if (!cidade.trim()) errors.push("Cidade é obrigatória");
    if (!cep.trim()) {
      errors.push("CEP é obrigatório");
    } else {
      const cepClean = cleanCEP(cep);
      if (cepClean.length !== 8) errors.push("CEP deve ter 8 dígitos");
    }

    if (!numero.trim()) errors.push("Número é obrigatório");
    if (!email.trim()) errors.push("E-mail é obrigatório");
    if (!driverToEdit && !password.trim()) {
      errors.push("A senha é obrigatória");
    }
    if (!estado) errors.push("Estado é obrigatório");
    if (!telefone.trim()) errors.push("Telefone é obrigatório");
    if (!cnh) errors.push("Categoria da CNH é obrigatória");
    if (!status) errors.push("Status é obrigatório");

    if (!mopp) errors.push("MOPP é obrigatório");
    if (!numcnh.trim()) errors.push("Número da CNH é obrigatório");

    if (errors.length > 0) {
      toast.error(`Erro de validação: ${errors.join(", ")}`);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: DriverCreate = {
        nome: nome.trim(),
        cpf: cleanCPF(cpf),
        cidade: cidade.trim(),
        cep: cleanCEP(cep),
        numero: numero.trim(),
        estado,
        telefone: cleanPhone(telefone),
        email: email.trim(),
        cnh: cnh.toUpperCase(),
        vencimento_cnh: vencimentoCnh
          ? (() => {
              try {
                const date = new Date(vencimentoCnh);
                return isValid(date) ? date.toISOString() : undefined;
              } catch {
                return undefined;
              }
            })()
          : undefined,
        laudo_toxicologico: laudoToxicologico,
        observacoes: observacoes.trim() || undefined,
        status,
        rua: rua.trim() || undefined,
        numcnh: numcnh.trim() || undefined,
        vencimento_mopp: vencimentoMopp
          ? (() => {
              try {
                const date = new Date(vencimentoMopp);
                return isValid(date) ? date.toISOString() : undefined;
              } catch {
                return undefined;
              }
            })()
          : undefined,
        vencimento_laudo: vencimentoLaudo
          ? (() => {
              try {
                const date = new Date(vencimentoLaudo);
                return isValid(date) ? date.toISOString() : undefined;
              } catch {
                return undefined;
              }
            })()
          : undefined,
        mopp,
        ...(password.trim() && { password: password.trim() }),
      };
      let savedDriverId: number;

      if (driverToEdit?.id) {
        await driverService.updateDriver(
          driverToEdit.id,
          payload as DriverUpdate
        );
        savedDriverId = driverToEdit.id;
        toast.success("Motorista atualizado com sucesso!");
      } else {
        const newDriver = await driverService.createDriver(payload);
        savedDriverId = newDriver.id;
        toast.success("Motorista cadastrado com sucesso!");
      }

      if (selectedFiles.length > 0) {
        try {
          await driverService.uploadAttachments(savedDriverId, selectedFiles);
          toast.success(
            `✓ ${selectedFiles.length} arquivo(s) anexado(s) com sucesso!`
          );
        } catch (error) {
          console.error("Erro no upload:", error);
          toast.error("Motorista salvo, mas houve erro no upload dos arquivos");
        }
      }

      onClose();
    } catch (error: unknown) {
      console.error("Error saving driver:", error);

      let errorMessage = "Erro ao salvar motorista. Tente novamente.";

      const err = error as {
        response?: { data?: { detail?: Array<{ msg: string }> | string } };
      };
      if (err?.response?.data) {
        const errorData = err.response.data;
        if (errorData.detail && Array.isArray(errorData.detail)) {
          errorMessage = `Erro de validação: ${errorData.detail
            .map((e) => e.msg)
            .join(", ")}`;
        } else if (errorData.detail && typeof errorData.detail === "string") {
          errorMessage = errorData.detail;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in-0"
      onClick={handleOverlayClick}
    >
      <Card
        className="bg-white rounded-2xl w-full max-w-6xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center px-4 md:px-8 py-4 md:py-6 border-b border-gray-200">
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-gray-900">
            {driverToEdit ? "Editar Motorista" : "Cadastro de Motorista"}
          </h2>
          <button
            className="text-gray-400 hover:text-gray-700 text-2xl cursor-pointer transition-colors"
            type="button"
            onClick={onClose}
            aria-label="Fechar"
          >
            ×
          </button>
        </div>

        <CardContent className="flex-1 flex flex-col lg:flex-row gap-6 lg:gap-8 p-4 md:p-6 lg:p-8 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
          <div className="flex-1 lg:flex-[2] flex flex-col gap-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 flex flex-col gap-1">
                <Label
                  htmlFor="nome"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  Nome Completo <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="nome"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: João da Silva"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
              <div className="flex-1 flex flex-col gap-1">
                <Label
                  htmlFor="cpf"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  CPF <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cpf"
                  value={cpf}
                  onChange={(e) => setCpf(formatCPF(e.target.value))}
                  placeholder="000.000.000-00"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <Label
                htmlFor="rua"
                className="text-sm font-semibold text-gray-700 mb-2 block"
              >
                Rua <span className="text-red-500">*</span>
              </Label>
              <Input
                id="rua"
                value={rua}
                onChange={(e) => setRua(e.target.value)}
                placeholder="Digite a rua"
                className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl"
              />
            </div>
            <div className="flex flex-col md:grid md:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="cidade"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  Cidade <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cidade"
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  placeholder="Ex: São Paulo"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="cep"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  CEP <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cep"
                  value={cep}
                  onChange={(e) => setCep(formatCEP(e.target.value))}
                  placeholder="12345-678"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="numero"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  Número <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="numero"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  placeholder="Ex: 123"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="estado"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  Estado <span className="text-red-500">*</span>
                </Label>
                <Select value={estado} onValueChange={setEstado}>
                  <SelectTrigger
                    id="estado"
                    className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl w-full"
                  >
                    <SelectValue placeholder="Selecione o estado" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="AC">AC</SelectItem>
                    <SelectItem value="AL">AL</SelectItem>
                    <SelectItem value="AP">AP</SelectItem>
                    <SelectItem value="AM">AM</SelectItem>
                    <SelectItem value="BA">BA</SelectItem>
                    <SelectItem value="CE">CE</SelectItem>
                    <SelectItem value="DF">DF</SelectItem>
                    <SelectItem value="ES">ES</SelectItem>
                    <SelectItem value="GO">GO</SelectItem>
                    <SelectItem value="MA">MA</SelectItem>
                    <SelectItem value="MT">MT</SelectItem>
                    <SelectItem value="MS">MS</SelectItem>
                    <SelectItem value="MG">MG</SelectItem>
                    <SelectItem value="PA">PA</SelectItem>
                    <SelectItem value="PB">PB</SelectItem>
                    <SelectItem value="PR">PR</SelectItem>
                    <SelectItem value="PE">PE</SelectItem>
                    <SelectItem value="PI">PI</SelectItem>
                    <SelectItem value="RJ">RJ</SelectItem>
                    <SelectItem value="RN">RN</SelectItem>
                    <SelectItem value="RS">RS</SelectItem>
                    <SelectItem value="RO">RO</SelectItem>
                    <SelectItem value="RR">RR</SelectItem>
                    <SelectItem value="SC">SC</SelectItem>
                    <SelectItem value="SP">SP</SelectItem>
                    <SelectItem value="SE">SE</SelectItem>
                    <SelectItem value="TO">TO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 flex flex-col gap-1">
                <Label
                  htmlFor="telefone"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  Telefone <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="telefone"
                  value={telefone}
                  onChange={(e) => setTelefone(formatPhone(e.target.value))}
                  placeholder="(00) 00000-0000"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
              <div className="flex-1 flex flex-col gap-1">
                <Label
                  htmlFor="email"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  Email <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@gmail.com"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
              <div className="flex-1 flex flex-col gap-1">
                <Label
                  htmlFor="password"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  Senha <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="cnh"
                    className="text-sm font-semibold text-gray-700 mb-2 block"
                  >
                    Categoria da CNH <span className="text-red-500">*</span>
                  </Label>
                  <Select value={cnh} onValueChange={setCnh}>
                    <SelectTrigger
                      id="cnh"
                      className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl w-full"
                    >
                      <SelectValue placeholder="Selecione categorias" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="a">A</SelectItem>
                      <SelectItem value="b">B</SelectItem>
                      <SelectItem value="c">C</SelectItem>
                      <SelectItem value="d">D</SelectItem>
                      <SelectItem value="e">E</SelectItem>
                      <SelectItem value="ab">A + B</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="numcnh"
                    className="text-sm font-semibold text-gray-700 mb-2 block"
                  >
                    Número CNH <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="numcnh"
                    value={numcnh}
                    onChange={(e) => setNumCnh(e.target.value)}
                    placeholder="Digite o número da CNH"
                    className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <DateInput
                    id="vencimento-cnh"
                    label="Vencimento da CNH"
                    value={vencimentoCnh}
                    onChange={(value) => setVencimentoCnh(value)}
                    placeholder="Selecione a data de vencimento"
                    className="flex-1"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="mopp"
                    className="text-sm font-semibold text-gray-700 mb-2 block"
                  >
                    MOPP <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={mopp}
                    onValueChange={(v) =>
                      setMopp(v as "Aprovado" | "Reprovado" | "Nao Aplicável")
                    }
                  >
                    <SelectTrigger
                      id="mopp"
                      className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl w-full"
                    >
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="Aprovado">Aprovado</SelectItem>
                      <SelectItem value="Reprovado">Reprovado</SelectItem>
                      <SelectItem value="Nao Aplicável">Nao Aplicável</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <DateInput
                    id="vencimento-mopp"
                    label="Vencimento MOPP"
                    value={vencimentoMopp}
                    onChange={(value) => setVencimentoMopp(value)}
                    placeholder="Selecione a data de vencimento"
                    className="flex-1"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="laudo-toxicologico"
                    className="text-sm font-semibold text-gray-700 mb-2 block"
                  >
                    Laudo Toxicológico
                  </Label>
                  <Select
                    value={laudoToxicologico}
                    onValueChange={(v) =>
                      setLaudoToxicologico(v as "Aprovado" | "Reprovado" | "Nao Aplicável")
                    }
                  >
                    <SelectTrigger
                      id="laudo-toxicologico"
                      className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl  w-full"
                    >
                      <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="Aprovado">Aprovado</SelectItem>
                      <SelectItem value="Reprovado">Reprovado</SelectItem>
                      <SelectItem value="Nao Aplicável">Nao Aplicável</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <DateInput
                    id="vencimento-laudo"
                    label="Vencimento Laudo Toxicológico"
                    value={vencimentoLaudo}
                    onChange={(value) => setVencimentoLaudo(value)}
                    placeholder="Selecione a data de vencimento"
                    className="flex-1"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="status"
                    className="text-sm font-semibold text-gray-700 mb-2 block"
                  >
                    Status <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={status}
                    onValueChange={(v) => setStatus(v as "Ativo" | "Inativo")}
                  >
                    <SelectTrigger
                      id="status"
                      className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl  w-full"
                    >
                      <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="Ativo">Ativo</SelectItem>
                      <SelectItem value="Inativo">Inativo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-sm font-semibold text-gray-700 mb-2 block">
                    Anexos
                  </Label>
                  <div className="h-32 flex flex-col">
                    <label
                      htmlFor="anexos-input"
                      className="flex items-center w-full p-4 border-2 border-[#FFDAE3] rounded-xl cursor-pointer bg-white hover:bg-[#FFDAE3]/20 text-[#FD0544] text-base font-medium gap-2 mb-3"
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
                      <div className="flex-1 space-y-2 overflow-y-auto">
                        <div className="text-sm text-gray-600 font-medium">
                          Arquivos ({selectedFiles.length}):
                        </div>
                        {selectedFiles.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between bg-gray-50 p-2 rounded-lg"
                          >
                            <span className="text-sm text-gray-700 truncate flex-1">
                              {file.name}
                            </span>
                            <span className="text-xs text-gray-500 mx-2">
                              {(file.size / 1024 / 1024).toFixed(2)} MB
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFile(index)}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex-1 flex flex-col gap-1">
                <Label
                  htmlFor="observacoes"
                  className="text-sm font-semibold text-gray-700 mb-2 block"
                >
                  Observações Gerais
                </Label>
                <Textarea
                  id="observacoes"
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Assunto..."
                  className="bg-gray-100 w-full h-full border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400 resize-none min-h-[200px]"
                />
              </div>
            </div>
          </div>

          <div className="w-full lg:w-80 flex flex-col border-t lg:border-t-0 lg:border-l border-gray-200 pt-6 lg:pt-0 lg:pl-8 mt-6 lg:mt-0 max-h-96 overflow-y-auto">
            {driverToEdit?.id ? (
              <Comments
                entityId={driverToEdit.id}
                entityType="driver"
                currentUser={{
                  id: 1,
                  name: "Usuário Atual",
                  email: "usuario@exemplo.com",
                }}
              />
            ) : (
              <div className="flex flex-col h-full">
                <h3 className="font-semibold text-gray-700 text-lg mb-4">
                  Comentários
                </h3>
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-gray-500 text-sm text-center">
                    Salve o motorista primeiro para adicionar comentários
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>

        <div className="flex justify-end items-center px-4 md:px-8 py-4 border-t border-gray-200 gap-4 bg-gray-50 rounded-b-2xl">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="text-base font-semibold px-6 py-2 cursor-pointer"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="bg-red-500 text-white hover:bg-red-600 text-base font-semibold px-6 py-2 flex items-center gap-2 rounded-lg shadow-md cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            {isSubmitting ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
