"use client";


import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format, isValid } from "date-fns";
import { ptBR } from "date-fns/locale";
import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DateInput } from "@/components/ui/date-input";

import { Plus, Save, CalendarDays, X } from "lucide-react";
import { toast } from "sonner";
import { vehicleService, VehicleCreate } from "@/lib/frota";
import { Comments } from "@/components/ui/comments";
import api from "@/lib/api";

interface VehicleToEdit {
  id: number;
  marca?: string;
  montadora?: string;
  modelo: string;
  ano?: number;
  placa: string;
  chassi: string;
  renavam: string;
  status_ipva: string;
  status_antt?: string;
  status_tacografo?: string;
  data_vencimento?: string;
  data_vencimento2?: string;
  data_vencimento3?: string;
  observacoes?: string;
  status: string;
}

interface NewVehiclePopupProps {
  onClose: () => void;
  vehicleToEdit?: VehicleToEdit;
}

function NewVehiclePopup({ onClose, vehicleToEdit }: Readonly<NewVehiclePopupProps>) {
  // Estados
  const [montadora, setMontadora] = useState(vehicleToEdit?.montadora || "");
  const [modelo, setModelo] = useState(vehicleToEdit?.modelo || "");
  const [ano, setAno] = useState(vehicleToEdit?.ano?.toString() || "");  // toString() para converter number para string no input
  const [placa, setPlaca] = useState(vehicleToEdit?.placa || "");
  const [chassi, setChassi] = useState(vehicleToEdit?.chassi || "");
  const [renavam, setRenavam] = useState(vehicleToEdit?.renavam || "");
  const [statusIPVA, setStatusIPVA] = useState(vehicleToEdit?.status_ipva || "");
  const [statusANTT, setStatusANTT] = useState(vehicleToEdit?.status_antt || "");
  const [statusTacografo, setStatusTacografo] = useState(vehicleToEdit?.status_tacografo || "");
  const [dataVencimento, setDataVencimento] = useState(
    vehicleToEdit?.data_vencimento ? (() => {
      try {
        const date = new Date(vehicleToEdit.data_vencimento);
        return isValid(date) ? format(date, "yyyy-MM-dd") : "";
      } catch {
        return "";
      }
    })() : ""
  );
  const [dataVencimento2, setDataVencimento2] = useState(
    vehicleToEdit?.data_vencimento2 ? (() => {
      try {
        const date = new Date(vehicleToEdit.data_vencimento2);
        return isValid(date) ? format(date, "yyyy-MM-dd") : "";
      } catch {
        return "";
      }
    })() : ""
  );
  const [dataVencimento3, setDataVencimento3] = useState(
    vehicleToEdit?.data_vencimento3 ? (() => {
      try {
        const date = new Date(vehicleToEdit.data_vencimento3);
        return isValid(date) ? format(date, "yyyy-MM-dd") : "";
      } catch {
        return "";
      }
    })() : ""
  );
  const [observacoes, setObservacoes] = useState(vehicleToEdit?.observacoes || "");
  const [anexos, setAnexos] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // useEffect para atualizar os estados quando vehicleToEdit mudar
  React.useEffect(() => {
    if (vehicleToEdit) {
      setMontadora(vehicleToEdit.montadora || "");
      setModelo(vehicleToEdit.modelo || "");
      setAno(vehicleToEdit?.ano?.toString() || "");
      setPlaca(vehicleToEdit.placa || "");
      setChassi(vehicleToEdit.chassi || "");
      setRenavam(vehicleToEdit.renavam || "");
      setStatusIPVA(vehicleToEdit.status_ipva || "");
      setStatusANTT(vehicleToEdit.status_antt || "");
      setStatusTacografo(vehicleToEdit.status_tacografo || "");
      setDataVencimento(vehicleToEdit.data_vencimento ? (() => {
        try {
          const date = new Date(vehicleToEdit.data_vencimento);
          return isValid(date) ? format(date, "yyyy-MM-dd") : "";
        } catch {
          return "";
        }
      })() : "");
      setDataVencimento2(vehicleToEdit.data_vencimento2 ? (() => {
        try {
          const date = new Date(vehicleToEdit.data_vencimento2);
          return isValid(date) ? format(date, "yyyy-MM-dd") : "";
        } catch {
          return "";
        }
      })() : "");
      setDataVencimento3(vehicleToEdit.data_vencimento3 ? (() => {
        try {
          const date = new Date(vehicleToEdit.data_vencimento3);
          return isValid(date) ? format(date, "yyyy-MM-dd") : "";
        } catch {
          return "";
        }
      })() : "");
      setObservacoes(vehicleToEdit.observacoes || "");
    }
  }, [vehicleToEdit]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAnexos([...anexos, ...Array.from(e.target.files)]);
    }
  };

  const handleRemoveFile = (indexToRemove: number) => {
    setAnexos(anexos.filter((_, index) => index !== indexToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validação manual para statusIPVA
    if (!statusIPVA) {
      toast.error("Por favor, selecione o status do IPVA.");
      return;
    }

    // Validação manual para ano (agora obrigatório)
    if (!ano) {
      toast.error("Por favor, informe o ano do veículo.");
      return;
    }

    setIsLoading(true);
    
    try {
      const vehicleData: VehicleCreate = {
        marca: montadora || "Não informado",
        montadora: montadora || undefined,
        modelo,
        ano: ano ? parseInt(ano) : undefined,
        placa,
        chassi,
        renavam,
        status_ipva: statusIPVA as 'Pago' | 'Pendente' | 'Isento' | 'Parcelado',
        status_antt: statusANTT ? statusANTT as 'Pago' | 'Pendente' | 'Isento' | 'Parcelado' : undefined,
        status_tacografo: statusTacografo ? statusTacografo as 'Pago' | 'Pendente' | 'Isento' | 'Parcelado' : undefined,
        data_vencimento: dataVencimento ? (() => {
          try {
            const date = new Date(dataVencimento);
            return isValid(date) ? date.toISOString() : undefined;
          } catch {
            return undefined;
          }
        })() : undefined,
        data_vencimento2: dataVencimento2 ? (() => {
          try {
            const date = new Date(dataVencimento2);
            return isValid(date) ? date.toISOString() : undefined;
          } catch {
            return undefined;
          }
        })() : undefined,
        data_vencimento3: dataVencimento3 ? (() => {
          try {
            const date = new Date(dataVencimento3);
            return isValid(date) ? date.toISOString() : undefined;
          } catch {
            return undefined;
          }
        })() : undefined,
        observacoes,
      };

      console.log('Enviando dados do veículo:', vehicleData);

      let savedVehicle;
      if (vehicleToEdit) {
        savedVehicle = await vehicleService.updateVehicle(vehicleToEdit.id, vehicleData);
        toast.success("Veículo atualizado com sucesso!");
      } else {
        savedVehicle = await vehicleService.createVehicle(vehicleData);
        toast.success("Cadastro de veículo realizado com sucesso!");
      }

      // Upload anexos se houver
      if (anexos.length > 0 && savedVehicle?.id) {
        try {
          const formData = new FormData();
          anexos.forEach((file) => {
            formData.append('files', file);
          });

          await api.post(`/api/v1/fleet/vehicles/${savedVehicle.id}/attachments`, formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          
          toast.success("Anexos enviados com sucesso!");
        } catch (attachmentError) {
          console.error('Erro ao enviar anexos:', attachmentError);
          toast.error("Veículo salvo, mas houve erro ao enviar anexos.");
        }
      }
      
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao salvar veículo:', error);
      const err = error as { response?: { data?: { detail?: Array<{ loc: string[]; msg: string }> | string } } };
      if (err.response?.data?.detail) {
        if (Array.isArray(err.response.data.detail)) {
          const fieldErrors = err.response.data.detail.map((e) => 
            `${e.loc[e.loc.length - 1]}: ${e.msg}`
          ).join('\n');
          toast.error(`Erro de validação:\n${fieldErrors}`);
        } else {
          toast.error(err.response.data.detail as string);
        }
      } else {
        toast.error('Erro ao salvar veículo. Tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 animate-in fade-in-0 p-4"
      onClick={handleOverlayClick}
    >
      <Card className="bg-white rounded-2xl animate-in fade-in-90 zoom-in-95 w-full max-w-6xl max-h-[90vh] flex flex-col shadow-xl">
        <div className="flex justify-between items-center px-8 py-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">
            {vehicleToEdit ? "Editar Veículo" : "Cadastro de Veículo"}
          </h2>
          <button
            className="text-gray-400 hover:text-gray-700 text-2xl"
            type="button"
            onClick={onClose}
            aria-label="Fechar"
          >
            ×
          </button>
        </div>

        <CardContent className="hidden md:grid flex-1 md:grid-cols-5 gap-6 px-8 py-6 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
          <form onSubmit={handleSubmit} className="md:col-span-3 flex flex-col gap-6">
            {/* Primeira linha - Montadora, Modelo, Ano, Placa */}
            <div className="grid md:grid-cols-4 gap-6">
              <div className="flex flex-col gap-1">
                <Label htmlFor="montadora" className="text-sm font-semibold text-gray-700">
                  Montadora
                </Label>
                <Input
                  id="montadora"
                  value={montadora}
                  onChange={(e) => setMontadora(e.target.value)}
                  placeholder="Ex: Mercedes-Benz"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="modelo" className="text-sm font-semibold text-gray-700">
                  Modelo
                </Label>
                <Input
                  id="modelo"
                  value={modelo}
                  onChange={(e) => setModelo(e.target.value)}
                  placeholder="Ex: Delivery"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="ano" className="text-sm font-semibold text-gray-700">
                  Ano *
                </Label>
                <Input
                  id="ano"
                  type="number"
                  value={ano}
                  onChange={(e) => setAno(e.target.value)}
                  placeholder="2024"
                  min="1900"
                  max={new Date().getFullYear() + 1}
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="placa" className="text-sm font-semibold text-gray-700">
                  Placa
                </Label>
                <Input
                  id="placa"
                  value={placa}
                  onChange={(e) => setPlaca(e.target.value)}
                  placeholder="ABC1D23"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                  required
                />
              </div>
            </div>

            {/* Segunda linha - Chassi completo */}
           <div className="grid md:grid-cols-2 gap-6">
  <div className="flex flex-col gap-1">
    <Label htmlFor="chassi" className="text-sm font-semibold text-gray-700">
      Chassi
    </Label>
    <Input
      id="chassi"
      value={chassi}
      onChange={(e) => setChassi(e.target.value)}
      placeholder="9BWZZZ377VT004251"
      className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
      required
    />
  </div>
  <div className="flex flex-col gap-1">
    <Label htmlFor="renavam" className="text-sm font-semibold text-gray-700">
      Renavam
    </Label>
    <Input
      id="renavam"
      value={renavam}
      onChange={(e) => setRenavam(e.target.value)}
      placeholder="Digite o Renavam"
      className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
      required
    />
  </div>
</div>
            {/* Terceira linha - Status IPVA e Data de vencimento */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label
                  htmlFor="ipva"
                  className="text-sm mb-2 font-semibold text-gray-700"
                >
                  Status do IPVA 
                </Label>
                <Select value={statusIPVA} onValueChange={setStatusIPVA}>
                  <SelectTrigger
                    id="ipva"
                    className="bg-gray-100 w-full border-[1px] text-base py-6 px-4 rounded-xl placeholder:text-gray-400"
                  >
                    <SelectValue placeholder="Selecione o status do IPVA" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="Pago">Pago</SelectItem>
                    <SelectItem value="Pendente">Pendente</SelectItem>
                    <SelectItem value="Isento">Isento</SelectItem>
                    <SelectItem value="Parcelado">Parcelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <DateInput
                  id="data-vencimento-ipva"
                  label="Data de vencimento"
                  value={dataVencimento}
                  onChange={(value) => setDataVencimento(value)}
                  placeholder="Selecione a data de vencimento"
                  className="w-full"
                />
              </div>
            </div>

            {/* Quarta linha - Status ANTT */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label
                  htmlFor="antt"
                  className="text-sm mb-2 font-semibold text-gray-700"
                >
                  Status do ANTT
                </Label>
                <Select value={statusANTT} onValueChange={setStatusANTT}>
                  <SelectTrigger
                    id="antt"
                    className="bg-gray-100 w-full border-[1px] text-base py-6 px-4 rounded-xl placeholder:text-gray-400"
                  >
                    <SelectValue placeholder="Selecione o status do ANTT" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="Pago">Pago</SelectItem>
                    <SelectItem value="Pendente">Pendente</SelectItem>
                    <SelectItem value="Isento">Isento</SelectItem>
                    <SelectItem value="Parcelado">Parcelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <DateInput
                  id="data-vencimento-antt"
                  label="Data de vencimento"
                  value={dataVencimento2}
                  onChange={(value) => setDataVencimento2(value)}
                  placeholder="Selecione a data de vencimento"
                  className="w-full"
                />
              </div>
            </div>

            {/* Quinta linha - Status Tacógrafo */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label
                  htmlFor="tacografo"
                  className="text-sm mb-2 font-semibold text-gray-700"
                >
                  Status do Tacógrafo
                </Label>
                <Select value={statusTacografo} onValueChange={setStatusTacografo}>
                  <SelectTrigger
                    id="tacografo"
                    className="bg-gray-100 w-full border-[1px] text-base py-6 px-4 rounded-xl placeholder:text-gray-400"
                  >
                    <SelectValue placeholder="Selecione o status do Tacógrafo" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="Pago">Pago</SelectItem>
                    <SelectItem value="Pendente">Pendente</SelectItem>
                    <SelectItem value="Isento">Isento</SelectItem>
                    <SelectItem value="Parcelado">Parcelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <DateInput
                  id="data-vencimento-tacografo"
                  label="Data de vencimento"
                  value={dataVencimento3}
                  onChange={(value) => setDataVencimento3(value)}
                  placeholder="Selecione a data de vencimento"
                  className="w-full"
                />
              </div>
            </div>

            {/* Sexta linha - Anexos e Observações */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label className="text-sm font-semibold text-gray-700 mb-2 block">
                  Anexos
                </Label>
                <div className="h-32 flex flex-col">
                  <label
                    htmlFor="anexos-input"
                    className="flex items-center w-full p-4 border-2 border-[#FFDAE3] rounded-lg cursor-pointer bg-white hover:bg-[#FFDAE3]/20 text-[#FD0544] text-base font-medium gap-2 mb-3"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Anexar documentos</span>
                  </label>
                  <Input
                    ref={fileInputRef}
                    id="anexos-input"
                    type="file"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  {anexos.length > 0 && (
                    <div className="flex-1 space-y-2 overflow-y-auto">
                      <div className="text-sm text-gray-600 font-medium">
                        Arquivos ({anexos.length}):
                      </div>
                      {anexos.map((file, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded-lg">
                          <span className="text-sm text-gray-700 truncate flex-1">
                            {file.name}
                          </span>
                          <span className="text-xs text-gray-500 mx-2">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(index)}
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

              <div>
                <Label htmlFor="observacoes" className="text-sm font-semibold text-gray-700">
                  Observações Gerais
                </Label>
                <Textarea
                  id="observacoes"
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Assunto..."
                  className="bg-gray-100 w-full h-32 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400 resize-none"
                />
              </div>
            </div>

            {/* Botão de submit */}
            <div className="flex justify-end gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="px-6 py-2"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2 bg-[#FD0544] hover:bg-[#FD0544]/90"
              >
                {isLoading ? "Salvando..." : vehicleToEdit ? "Atualizar" : "Salvar"}
              </Button>
            </div>
          </form>

          {/* Coluna de Comentários */}
          <div className="md:col-span-2 space-y-4 flex flex-row">
            <div className="border-none bg-gray-200 w-px h-full flex mr-4"></div>
            <div className="flex-1">
              {vehicleToEdit?.id ? (
                <Comments
                  entityId={vehicleToEdit.id}
                  entityType="vehicle"
                  currentUser={{
                    id: 1,
                    name: "Usuário Atual",
                    email: "usuario@exemplo.com"
                  }}
                />
              ) : (
                <div className="flex flex-col h-full">
                  <h3 className="font-semibold text-gray-700 text-lg mb-4">Comentários</h3>
                  <div className="flex-1 flex items-center justify-center">
                    <p className="text-gray-500 text-sm text-center">
                      Salve o veículo primeiro para adicionar comentários
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>

        {/* Mobile View */}
        <CardContent className="flex flex-1 flex-col gap-6 p-4 overflow-y-auto md:hidden scrollbar-hide">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="montadora-mobile" className="text-sm font-semibold text-gray-700">Montadora</Label>
              <Input id="montadora-mobile" value={montadora} onChange={e => setMontadora(e.target.value)} placeholder="Ex: Mercedes-Benz" className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400" />
            </div>
            <div>
              <Label htmlFor="modelo-mobile" className="text-sm font-semibold text-gray-700">Modelo</Label>
              <Input id="modelo-mobile" value={modelo} onChange={e => setModelo(e.target.value)} placeholder="Ex: Delivery" className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400" required />
            </div>
            <div>
              <Label htmlFor="ano-mobile" className="text-sm font-semibold text-gray-700">Ano </Label>
              <Input 
                id="ano-mobile" 
                type="number" 
                value={ano} 
                onChange={e => setAno(e.target.value)} 
                placeholder="2024" 
                min="1900"
                max={new Date().getFullYear() + 1}
                className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                required
              />
            </div>
            <div>
              <Label htmlFor="placa-mobile" className="text-sm font-semibold text-gray-700">Placa</Label>
              <Input id="placa-mobile" value={placa} onChange={e => setPlaca(e.target.value)} placeholder="ABC1D23" className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400" required />
            </div>
            <div>
              <Label htmlFor="chassi-mobile" className="text-sm font-semibold text-gray-700">Chassi</Label>
              <Input id="chassi-mobile" value={chassi} onChange={e => setChassi(e.target.value)} placeholder="9BWZZZ377VT004251" className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400" required />
            </div>
            <div>
              <Label htmlFor="renavam-mobile" className="text-sm font-semibold text-gray-700">Renavam</Label>
              <Input id="renavam-mobile" value={renavam} onChange={e => setRenavam(e.target.value)} placeholder="9BWZZZ377VT004251" className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400" required />
            </div>
            
            <div>
              <Label htmlFor="ipva-mobile" className="text-sm mb-2 font-semibold text-gray-700">Status do IPVA *</Label>
              <Select value={statusIPVA} onValueChange={setStatusIPVA}>
                <SelectTrigger id="ipva-mobile" className="bg-gray-100 w-full border-[1px] text-base py-6 px-4 rounded-xl placeholder:text-gray-400">
                  <SelectValue placeholder="Selecione o status do IPVA" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="Pago">Pago</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  <SelectItem value="Isento">Isento</SelectItem>
                  <SelectItem value="Parcelado">Parcelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="antt-mobile" className="text-sm mb-2 font-semibold text-gray-700">Status do ANTT</Label>
              <Select value={statusANTT} onValueChange={setStatusANTT}>
                <SelectTrigger id="antt-mobile" className="bg-gray-100 w-full border-[1px] text-base py-6 px-4 rounded-xl placeholder:text-gray-400">
                  <SelectValue placeholder="Selecione o status do ANTT" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="Pago">Pago</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  <SelectItem value="Isento">Isento</SelectItem>
                  <SelectItem value="Parcelado">Parcelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="tacografo-mobile" className="text-sm mb-2 font-semibold text-gray-700">Status do Tacógrafo</Label>
              <Select value={statusTacografo} onValueChange={setStatusTacografo}>
                <SelectTrigger id="tacografo-mobile" className="bg-gray-100 w-full border-[1px] text-base py-6 px-4 rounded-xl placeholder:text-gray-400">
                  <SelectValue placeholder="Selecione o status do Tacógrafo" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="Pago">Pago</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  <SelectItem value="Isento">Isento</SelectItem>
                  <SelectItem value="Parcelado">Parcelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 block">Data de vencimento</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="bg-gray-100 w-full border-[1px] text-base py-6 px-4 rounded-xl justify-start text-gray-400">
                    {dataVencimento ? (
                      <span className="text-gray-900">{format(dataVencimento, "dd/MM/yyyy")}</span>
                    ) : (
                      <span className="text-gray-400">Selecione a data</span>
                    )}
                    <CalendarDays className="ml-auto h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dataVencimento}
                    onSelect={setDataVencimento}
                    disabled={(date) => date < new Date()}
                    captionLayout="dropdown"
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <Label htmlFor="observacoes-mobile" className="text-sm font-semibold text-gray-700">Observações Gerais</Label>
              <Textarea
                id="observacoes-mobile"
                value={observacoes}
                onChange={e => setObservacoes(e.target.value)}
                placeholder="Assunto..."
                className="bg-gray-100 w-full h-32 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400 resize-none"
              />
            </div>

            <div className="flex justify-end gap-4 pt-4">
              <Button type="button" variant="outline" onClick={onClose} className="px-6 py-2">
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading} className="px-6 py-2 bg-[#FD0544] hover:bg-[#FD0544]/90">
                {isLoading ? "Salvando..." : vehicleToEdit ? "Atualizar" : "Salvar"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export { NewVehiclePopup };