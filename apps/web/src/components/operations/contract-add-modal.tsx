'use client';

import React, { useState } from 'react';
import { X, Save, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { DateInput } from '@/components/ui/date-input';
import { toast } from 'sonner';

interface ContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'add' | 'edit';
  contract?: {
    id: number;
    title: string;
    fornecedor_id: number;
    start_date: string;
    end_date: string;
    contract_value: number;
    unit_type: string;
    status: string;
  };
}

export default function ContractModal({
  isOpen,
  onClose,
  mode,
  contract
}: ContractModalProps) {
  const [formData, setFormData] = useState({
    cliente: contract?.fornecedor_id?.toString() || '',
    dataInicio: contract?.start_date ? new Date(contract.start_date).toLocaleDateString('pt-BR') : '01/01/2026',
    dataTermino: contract?.end_date ? new Date(contract.end_date).toLocaleDateString('pt-BR') : '01/01/2026',
    quantidade: contract?.contract_value?.toString() || '25,00',
    unidadeMedida: contract?.unit_type || 'Tonelada',
    status: contract?.status || 'Ativo',
    saldoAtual: '25,00'
  });

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Função para lidar com seleção de arquivos
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    const validFiles: File[] = [];
    
    Array.from(files).forEach(file => {
      if (!allowedTypes.includes(file.type)) {
        toast.error(`Tipo de arquivo não permitido: ${file.name}. Tipos aceitos: PDF, DOC, DOCX, JPG, JPEG, PNG, GIF`);
        return;
      }
      
      if (file.size > maxSize) {
        toast.error(`Arquivo muito grande: ${file.name}. Tamanho máximo: 10MB`);
        return;
      }
      
      validFiles.push(file);
    });

    setSelectedFiles(prev => [...prev, ...validFiles]);
    e.target.value = '';
  };

  // Função para remover arquivo selecionado
  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setLoading(true);

    try {
      // Validações básicas
      if (!formData.cliente.trim()) {
        toast.error('Selecione um cliente');
        return;
      }

      if (!formData.dataInicio || !formData.dataTermino) {
        toast.error('Preencha as datas de início e término');
        return;
      }

      if (!formData.quantidade || parseFloat(formData.quantidade) <= 0) {
        toast.error('Informe uma quantidade válida');
        return;
      }

      // Simular salvamento
      console.log('Salvando contrato:', formData);
      
      // Simular upload de anexos
      if (selectedFiles.length > 0) {
        console.log('Anexos selecionados:', selectedFiles);
        toast.success(`✓ ${selectedFiles.length} arquivo(s) anexado(s) com sucesso!`);
      }

      toast.success(mode === 'add' ? 'Contrato criado com sucesso!' : 'Contrato atualizado com sucesso!');
      onClose();
    } catch (error) {
      console.error('Erro ao salvar contrato:', error);
      toast.error('Erro ao salvar contrato. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-50"
      onClick={handleOverlayClick}
    >
      <Card 
        className="w-full max-w-[1223px] h-[598px] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center py-5 border-b border-gray-200">
          <h2 className="text-2xl font-medium text-gray-900">
            {mode === 'add' ? 'Novo contrato' : 'Editar contrato'}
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

        {/* Form Content */}
        <CardContent className="flex-1 p-6 overflow-y-auto scrollbar-hide">
          <div className="grid grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-4">
              {/* Cliente */}
              <div>
                <Label htmlFor="cliente" className="block mb-1 text-sm font-semibold text-gray-700">Cliente</Label>
                <Select value={formData.cliente} onValueChange={(value) => handleInputChange('cliente', value)}>
                  <SelectTrigger className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg">
                    <SelectValue placeholder="Selecione um cliente" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Empresa Acme LTDA</SelectItem>
                    <SelectItem value="2">Transportes Silva</SelectItem>
                    <SelectItem value="3">Limpeza Industrial</SelectItem>
                    <SelectItem value="4">Manutenção Express</SelectItem>
                    <SelectItem value="5">Segurança Total</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Data de início */}
              <DateInput
                id="dataInicio"
                label="Data de início"
                value={formData.dataInicio}
                onChange={(value) => handleInputChange('dataInicio', value)}
                placeholder="dd/mm/aaaa"
                labelClassName="block mb-1 text-sm font-semibold text-gray-700"
                inputClassName="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
              />

              {/* Quantidade contratada */}
              <div>
                <Label htmlFor="quantidade" className="block mb-1 text-sm font-semibold text-gray-700">Quantidade contratada</Label>
                <Input
                  id="quantidade"
                  type="text"
                  value={formData.quantidade}
                  onChange={(e) => handleInputChange('quantidade', e.target.value)}
                  placeholder="25,00"
                  className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
                />
              </div>

              {/* Anexos */}
              <div className="pt-4">
                <Label className="block mb-2 text-sm font-semibold text-gray-700">Anexos</Label>
                <label htmlFor="anexos-input" className="inline-flex items-center px-4 py-2 border border-[#FD0544] rounded-2xl cursor-pointer bg-white hover:bg-red-50 text-[#FD0544] text-sm font-medium gap-2">
                  <GripVertical className="w-4 h-4" />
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
                  <div className="mt-2 space-y-1">
                    <span className="text-xs text-gray-500">Arquivos selecionados:</span>
                    {selectedFiles.map((file: File, index: number) => (
                      <div key={index} className="flex items-center gap-2 text-xs bg-gray-50 p-2 rounded">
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
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              {/* Unidade de medida */}
              <div>
                <Label htmlFor="unidadeMedida" className="block mb-1 text-sm font-semibold text-gray-700">Unidade de medida</Label>
                <Select value={formData.unidadeMedida} onValueChange={(value) => handleInputChange('unidadeMedida', value)}>
                  <SelectTrigger className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tonelada">Tonelada</SelectItem>
                    <SelectItem value="Quilograma">Quilograma</SelectItem>
                    <SelectItem value="Litro">Litro</SelectItem>
                    <SelectItem value="Metro">Metro</SelectItem>
                    <SelectItem value="Hora">Hora</SelectItem>
                    <SelectItem value="Viagem">Viagem</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Data de término */}
              <DateInput
                id="dataTermino"
                label="Data de término"
                value={formData.dataTermino}
                onChange={(value) => handleInputChange('dataTermino', value)}
                placeholder="dd/mm/aaaa"
                labelClassName="block mb-1 text-sm font-semibold text-gray-700"
                inputClassName="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
              />

              {/* Saldo atual */}
              <div>
                <Label className="block mb-1 text-sm font-semibold text-gray-700">Saldo atual</Label>
                <Card className="bg-white border-[#FD0544]">
                  <CardContent className="p-3">
                    <p className="text-[#FD0544] font-medium text-center">Saldo atual: {formData.saldoAtual}</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </CardContent>

        {/* Footer */}
        <div className="flex justify-center items-center py-4 border-t border-gray-200 gap-4 bg-gray-50">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="text-base font-medium px-6 py-2"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={loading}
            onClick={handleSave}
            className="bg-[#FD0544] hover:bg-[#FD0544]/90 text-white text-base font-medium px-6 py-3 flex items-center gap-2 rounded-xl"
          >
            <Save className="w-5 h-5" />
            {loading ? 'Salvando...' : (mode === 'add' ? 'Criar Contrato' : 'Atualizar Contrato')}
          </Button>
        </div>
      </Card>
    </div>
  );
}