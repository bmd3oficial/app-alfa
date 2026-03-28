"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle, X } from "lucide-react";
import { financeiroService, operationsService } from "@/lib/api";
import { parametersService } from "@/lib/parametros";
import { toast } from "sonner";

interface Account {
  id: number;
  transaction_type: string;
  description: string;
  status: string;
  value: number;
  due_date: string;
  provider: string;
  account_type: string;
  created_at: string;
  responsible?: string;
  category?: string;
  cost_center?: string;
  payment_method?: string;
  observations?: string;
}

interface PopupContasPagarProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editingAccount?: Account | null;
  mode?: 'add' | 'edit' | 'view';
}

export default function PopupContasPagar({
  isOpen,
  onClose,
  onSuccess,
  editingAccount = null,
  mode = 'add'
}: PopupContasPagarProps) {
  const [loading, setLoading] = useState(false);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<string>("");
  const [categories, setCategories] = useState<any[]>([]);
  const [costCenters, setCostCenters] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    description: '',
    value: '',
    due_date: '',
    category: '',
    cost_center: '',
    payment_method: '',
    status: 'pendente',
    observations: ''
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  // Load form data when editing
  useEffect(() => {
    if (editingAccount && (mode === 'edit' || mode === 'view')) {
      setFormData({
        description: editingAccount.description || '',
        value: editingAccount.value?.toString() || '',
        due_date: editingAccount.due_date?.split('T')[0] || '',
        category: editingAccount.category || '',
        cost_center: editingAccount.cost_center || '',
        payment_method: editingAccount.payment_method || '',
        status: editingAccount.status || 'pendente',
        observations: editingAccount.observations || ''
      });
      setSelectedSupplier(editingAccount.provider || '');
    } else {
      // Reset form for add mode
      setFormData({
        description: '',
        value: '',
        due_date: '',
        category: '',
        cost_center: '',
        payment_method: '',
        status: 'pendente',
        observations: ''
      });
      setSelectedSupplier('');
      setSelectedFiles([]);
    }
  }, [editingAccount, mode, isOpen]);

  // Load suppliers from API
  const loadSuppliers = async () => {
    try {
      const response = await operationsService.getFornecedores()
        .catch(err => {
          console.error("API Error:", err.response?.data || err.message);
          throw new Error(err.response?.data?.message || 'Erro ao conectar com o servidor');
        });

      let suppliersData = [];
      
      if (Array.isArray(response)) {
        suppliersData = response;
      } else if (response?.data) {
        suppliersData = Array.isArray(response.data) ? response.data : [response.data];
      } else if (response?.results) {
        suppliersData = Array.isArray(response.results) ? response.results : [response.results];
      } else if (response) {
        suppliersData = [response];
      }

      suppliersData = suppliersData.map(supplier => ({
        id: supplier.id || supplier._id || Math.random().toString(36).substr(2, 9),
        name: supplier.razao_social || supplier.nome_fantasia || 'Fornecedor sem nome'
      }));

      if (suppliersData.length === 0) {
        toast.warning("Nenhum fornecedor cadastrado ainda");
      }

      setSuppliers(suppliersData);
    } catch (error) {
      console.error("Failed to load suppliers:", error);
      toast.error(`Falha ao carregar fornecedores: ${error.message}`);
      setSuppliers([]);
    }
  };

  // Load parameters from API
  const loadParameters = async () => {
    try {
      const [categoriesData, costCentersData, paymentMethodsData] = await Promise.all([
        parametersService.categories.getCategories({ is_active: true }),
        parametersService.costCenters.getCostCenters({ is_active: true }),
        parametersService.paymentMethods.getPaymentMethods({ is_active: true })
      ]);
      
      setCategories(categoriesData);
      setCostCenters(costCentersData);
      setPaymentMethods(paymentMethodsData);
    } catch (error) {
      console.error("Erro ao carregar parâmetros:", error);
      toast.error("Erro ao carregar parâmetros do sistema");
      
      // Fallback data
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadSuppliers();
      loadParameters();
    }
  }, [isOpen]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      setSelectedFiles(Array.from(files));
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedSupplier && mode !== 'view') {
      toast.error('Selecione um fornecedor');
      return;
    }

    if (!formData.description && mode !== 'view') {
      toast.error('Informe o resumo da conta');
      return;
    }

    if (!formData.value && mode !== 'view') {
      toast.error('Informe o valor da conta');
      return;
    }

    if (!formData.due_date && mode !== 'view') {
      toast.error('Informe a data de vencimento');
      return;
    }

    setLoading(true);

    try {
      const data = {
        transaction_type: "Conta a Pagar",
        description: formData.description,
        status: formData.status,
        value: parseFloat(formData.value) || 0,
        due_date: formData.due_date,
        provider: selectedSupplier,
        account_type: "pagar",
        category: formData.category,
        cost_center: formData.cost_center,
        payment_method: formData.payment_method,
        observations: formData.observations,
        attachments: selectedFiles.length > 0 ? selectedFiles.map(f => f.name) : undefined
      };

      let accountId: number;
      
      if (mode === 'edit' && editingAccount) {
        const result = await financeiroService.updateConta(editingAccount.id, data);
        accountId = editingAccount.id;
        toast.success('Conta atualizada com sucesso!');
      } else {
        const result = await financeiroService.createConta(data);
        accountId = result.id || result.data?.id;
        toast.success('Conta adicionada com sucesso!');
      }
      
      // Upload files if any were selected
      if (selectedFiles.length > 0 && accountId) {
        try {
          await financeiroService.uploadFiles(selectedFiles, accountId);
          toast.success('Arquivos anexados com sucesso!');
        } catch (fileError) {
          console.error('Erro ao fazer upload dos arquivos:', fileError);
          toast.warning('Conta salva, mas houve erro ao anexar arquivos');
        }
      }

      onSuccess();
      onClose();
      
      // Reset form
      setFormData({
        description: '',
        value: '',
        due_date: '',
        category: '',
        cost_center: '',
        payment_method: '',
        status: 'pendente',
        observations: ''
      });
      setSelectedSupplier("");
      setSelectedFiles([]);
    } catch (error) {
      console.error("Erro ao salvar conta:", error);
      toast.error(mode === 'edit' ? "Erro ao atualizar conta" : "Erro ao adicionar conta");
    } finally {
      setLoading(false);
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const getStatusColor = (status: string) => {
      switch (status.toLowerCase()) {
        case 'pago':
          return 'bg-green-100 text-green-800';
        case 'pendente':
        case 'em aberto':
          return 'bg-gray-100 text-gray-800';
        case 'vencido':
          return 'bg-red-100 text-red-800';
        default:
          return 'bg-gray-100 text-gray-800';
      }
    };

    return (
      <Badge className={`text-xs px-2 py-1 rounded-md ${getStatusColor(status)}`}>
        {status}
      </Badge>
    );
  };

  const getModalTitle = () => {
    switch (mode) {
      case 'edit':
        return 'Editar Conta a Pagar';
      case 'view':
        return 'Detalhes da Conta';
      default:
        return 'Adicionar Conta a Pagar';
    }
  };

  const getSubmitButtonText = () => {
    if (mode === 'view') return 'Fechar';
    return mode === 'edit' ? 'Atualizar Conta' : 'Salvar Conta';
  };

  if (!isOpen) return null;

  return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 flex items-center justify-center bg-black/50 lg:bg-black/50 bg-black/30 -z-10 lg:z-50 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            console.log('Closing popup via overlay click');
            onClose();
          }
        }}
      >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-[32px] p-4 md:p-8 w-full max-w-[969px] max-h-[90vh] overflow-y-auto scrollbar-hide"
      >
        <div className="flex justify-between items-center w-full mb-6">
          <h2 className="font-medium text-lg md:text-2xl leading-9 text-black">
            {getModalTitle()}
          </h2>
          <button
            className="text-[#5E5B5B] text-xl md:text-2xl font-bold cursor-pointer"
            type="button"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          {/* Fornecedor e Descrição */}
          <div className="flex flex-col md:flex-row items-start gap-4">
            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label htmlFor="fornecedor" className="text-sm font-medium text-[#485B6B]">
                Fornecedor <span className="text-red-500">*</span>
              </Label>
              {mode === 'view' ? (
                <div className="h-14 bg-[#F8F9FA] rounded-lg border-0 text-base p-4 flex items-center">
                  {selectedSupplier ? suppliers.find(s => s.id.toString() === selectedSupplier)?.name || selectedSupplier : 'Não informado'}
                </div>
              ) : (
                <Select 
                  onOpenChange={(open) => open && loadSuppliers()} 
                  value={selectedSupplier} 
                  onValueChange={setSelectedSupplier}
                  disabled={mode === 'view'}
                >
                  <SelectTrigger id="fornecedor" className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base data-[placeholder]:text-[#5E5B5B] px-4">
                    <SelectValue placeholder="Selecione o fornecedor" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.length > 0 ? (
                      suppliers.map((supplier) => (
                        <SelectItem key={supplier.id} value={supplier.id.toString()}>
                          {supplier.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="loading" disabled>
                        Carregando fornecedores...
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label htmlFor="descricao" className="text-sm font-medium text-[#485B6B]">
                Resumo <span className="text-red-500">*</span>
              </Label>
              {mode === 'view' ? (
                <div className="h-14 bg-[#F8F9FA] rounded-lg border-0 text-base p-4 flex items-center">
                  {formData.description || 'Não informado'}
                </div>
              ) : (
                <Input
                  id="descricao"
                  placeholder="Resumo da conta"
                  maxLength={100}
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                  required
                  disabled={mode === 'view'}
                />
              )}
            </div>
          </div>

          {/* Valor e Data de Vencimento */}
          <div className="flex flex-col md:flex-row items-start gap-4">
            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label htmlFor="valor" className="text-sm font-medium text-[#485B6B]">
                Valor (R$) <span className="text-red-500">*</span>
              </Label>
              {mode === 'view' ? (
                <div className="h-14 bg-[#F8F9FA] rounded-lg border-0 text-base p-4 flex items-center font-semibold">
                  {formData.value ? new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL'
                  }).format(parseFloat(formData.value)) : 'Não informado'}
                </div>
              ) : (
                <Input
                  id="valor"
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                  value={formData.value}
                  onChange={(e) => handleInputChange('value', e.target.value)}
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                  required
                  disabled={mode === 'view'}
                />
              )}
            </div>
            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label htmlFor="vencimento" className="text-sm font-medium text-[#485B6B]">
                Data de Vencimento <span className="text-red-500">*</span>
              </Label>
              {mode === 'view' ? (
                <div className="h-14 bg-[#F8F9FA] rounded-lg border-0 text-base p-4 flex items-center">
                  {formData.due_date ? new Date(formData.due_date).toLocaleDateString('pt-BR') : 'Não informado'}
                </div>
              ) : (
                <Input
                  id="vencimento"
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => handleInputChange('due_date', e.target.value)}
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                  required
                  disabled={mode === 'view'}
                />
              )}
            </div>
          </div>

          {/* Categoria e Centro de Custo */}
          <div className="flex flex-col md:flex-row items-start gap-4">
            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label htmlFor="categoria" className="text-sm font-medium text-[#485B6B]">
                Categoria
              </Label>
              {mode === 'view' ? (
                <div className="h-14 bg-[#F8F9FA] rounded-lg border-0 text-base p-4 flex items-center">
                  {formData.category || 'Não informado'}
                </div>
              ) : (
                <Select value={formData.category} onValueChange={(value) => handleInputChange('category', value)}>
                  <SelectTrigger id="categoria" className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base data-[placeholder]:text-[#5E5B5B] px-4">
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.length > 0 ? (
                      categories.map((category) => (
                        <SelectItem key={category.id} value={category.id.toString()}>
                          {category.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="loading" disabled>
                        Carregando categorias...
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label htmlFor="centro-custo" className="text-sm font-medium text-[#485B6B]">
                Centro de Custo
              </Label>
              {mode === 'view' ? (
                <div className="h-14 bg-[#F8F9FA] rounded-lg border-0 text-base p-4 flex items-center">
                  {formData.cost_center || 'Não informado'}
                </div>
              ) : (
                <Select value={formData.cost_center} onValueChange={(value) => handleInputChange('cost_center', value)}>
                  <SelectTrigger id="centro-custo" className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base data-[placeholder]:text-[#5E5B5B] px-4">
                    <SelectValue placeholder="Selecione um centro" />
                  </SelectTrigger>
                  <SelectContent>
                    {costCenters.length > 0 ? (
                      costCenters.map((costCenter) => (
                        <SelectItem key={costCenter.id} value={costCenter.id.toString()}>
                          {costCenter.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="loading" disabled>
                        Carregando centros de custo...
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          {/* Método de Pagamento e Status */}
          <div className="flex flex-col md:flex-row items-start gap-4">
            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label htmlFor="metodo-pagamento" className="text-sm font-medium text-[#485B6B]">
                Método de Pagamento
              </Label>
              {mode === 'view' ? (
                <div className="h-14 bg-[#F8F9FA] rounded-lg border-0 text-base p-4 flex items-center">
                  {formData.payment_method || 'Não informado'}
                </div>
              ) : (
                <Select value={formData.payment_method} onValueChange={(value) => handleInputChange('payment_method', value)}>
                  <SelectTrigger id="metodo-pagamento" className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base data-[placeholder]:text-[#5E5B5B] px-4">
                    <SelectValue placeholder="Selecione o método" />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethods.length > 0 ? (
                      paymentMethods.map((method) => (
                        <SelectItem key={method.id} value={method.id.toString()}>
                          {method.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="loading" disabled>
                        Carregando métodos...
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label htmlFor="status" className="text-sm font-medium text-[#485B6B]">
                Status
              </Label>
              {mode === 'view' ? (
                <div className="h-14 bg-[#F8F9FA] rounded-lg border-0 text-base p-4 flex items-center">
                  <StatusBadge status={formData.status} />
                </div>
              ) : (
                <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
                  <SelectTrigger id="status" className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-base data-[placeholder]:text-[#5E5B5B] px-4">
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="placeholder">Selecione o status</SelectItem>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value="pago">Pago</SelectItem>
                    <SelectItem value="vencido">Vencido</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          {/* Observações */}
          <div className="flex flex-col gap-1">
            <Label htmlFor="observacoes" className="text-sm font-medium text-[#485B6B]">
              Observações
            </Label>
            {mode === 'view' ? (
              <div className="min-h-32 bg-[#F8F9FA] rounded-lg border-0 text-base p-4">
                {formData.observations || 'Nenhuma observação'}
              </div>
            ) : (
              <Textarea
                id="observacoes"
                placeholder="Adicione observações relevantes"
                maxLength={500}
                value={formData.observations}
                onChange={(e) => handleInputChange('observations', e.target.value)}
                className="h-32 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 resize-none"
                disabled={mode === 'view'}
              />
            )}
          </div>

          {/* Anexos (apenas para add e edit) */}
          {mode !== 'view' && (
            <div className="flex flex-col gap-1">
              <Label htmlFor="anexos" className="text-sm font-medium text-[#485B6B]">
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
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                  onChange={handleFileChange}
                />
                
                {/* Lista de arquivos selecionados */}
                {selectedFiles.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <Label className="text-xs text-[#485B6B]">Arquivos selecionados:</Label>
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-[#F8F9FA] rounded-lg p-2">
                        <span className="text-sm text-[#5E5B5B] truncate flex-1">{file.name}</span>
                        <span className="text-xs text-[#9CA3AF] mx-2">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="p-1 h-6 w-6 hover:bg-red-50 rounded"
                          onClick={() => removeFile(index)}
                        >
                          <X className="w-3 h-3 text-red-500" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <hr className="border-t border-[#E6E6E6] my-4" />

          <div className="flex flex-col md:flex-row items-center gap-4">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="w-full md:w-[107px] rounded-xl h-12 text-base font-semibold text-[#5E5B5B] cursor-pointer"
            >
              Cancelar
            </Button>
            {mode !== 'view' && (
              <Button
                type="submit"
                disabled={loading}
                className="w-full md:w-[226px] bg-[#FD0544] text-white hover:bg-[#FD0544]/90 rounded-xl h-12 text-base font-semibold gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Salvando...' : getSubmitButtonText()}
              </Button>
            )}
            {mode === 'view' && editingAccount && (
              <Button
                type="button"
                onClick={() => {
                  onClose();
                  // Trigger edit mode for this account
                  setTimeout(() => {
                    // This would need to be handled by the parent component
                  }, 100);
                }}
                className="w-full md:w-[226px] bg-[#FD0544] text-white hover:bg-[#FD0544]/90 rounded-xl h-12 text-base font-semibold gap-2 cursor-pointer"
              >
                Editar Conta
              </Button>
            )}
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
