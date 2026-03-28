'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { contractsAPI, Contract, ContractCreate } from '@/lib/contracts';
import { clientService } from '@/lib/clients';
import { toast } from 'sonner';

interface ContratosPopupRegisterProps {
  isOpen: boolean;
  onClose: () => void;
  contrato?: Contract;
  isEdit?: boolean;
}

export default function ContratosPopupRegister({
  isOpen,
  onClose,
  contrato,
  isEdit = false
}: ContratosPopupRegisterProps) {
  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<any[]>([]);
  const [formData, setFormData] = useState<ContractCreate>({
    title: '',
    description: '',
    client_id: 0,
    contract_type: '',
    contract_number: '',
    contract_value: 0,
    monthly_value: 0,
    unit_type: '',
    total_quantity: 0,
    start_date: '',
    end_date: '',
    status: 'Ativo',
    payment_terms: '',
    delivery_terms: '',
    observations: ''
  });

  useEffect(() => {
    if (isOpen) {
      loadClients();
      if (isEdit && contrato) {
        setFormData({
          title: contrato.title,
          description: contrato.description || '',
          client_id: contrato.client_id,
          contract_type: contrato.contract_type || '',
          contract_number: contrato.contract_number || '',
          contract_value: contrato.contract_value || 0,
          monthly_value: contrato.monthly_value || 0,
          unit_type: contrato.unit_type || '',
          total_quantity: contrato.total_quantity || 0,
          start_date: contrato.start_date.split('T')[0],
          end_date: contrato.end_date.split('T')[0],
          status: contrato.status,
          payment_terms: contrato.payment_terms || '',
          delivery_terms: contrato.delivery_terms || '',
          observations: contrato.observations || ''
        });
      } else {
        setFormData({
          title: '',
          description: '',
          client_id: 0,
          contract_type: '',
          contract_number: '',
          contract_value: 0,
          monthly_value: 0,
          unit_type: '',
          total_quantity: 0,
          start_date: '',
          end_date: '',
          status: 'Ativo',
          payment_terms: '',
          delivery_terms: '',
          observations: ''
        });
      }
    }
  }, [isOpen, isEdit, contrato]);

  const loadClients = async () => {
    try {
      const response = await clientService.getClients({ limit: 100 });
      // Handle both array and paginated response formats
      if (Array.isArray(response)) {
        setClients(response);
      } else {
        setClients(response.items || []);
      }
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      
      if (isEdit && contrato) {
        await contractsAPI.updateContract(contrato.id, formData);
        toast.success('Contrato atualizado com sucesso!');
      } else {
        if (!formData.client_id) {
          toast.error('Selecione um cliente para o contrato');
          return;
        }
        await contractsAPI.createContract(formData);
        toast.success('Contrato criado com sucesso!');
      }
      
      onClose();
    } catch (error) {
      console.error('Erro ao salvar contrato:', error);
      toast.error('Erro ao salvar contrato');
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
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleOverlayClick}
    >
      <div 
        className="bg-gray-800 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-700 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">
            {isEdit ? 'Editar Contrato' : 'Novo Contrato'}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[calc(90vh-8rem)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="client_id">Cliente</Label>
              <Select 
                value={formData.client_id && formData.client_id > 0 ? formData.client_id.toString() : ''} 
                onValueChange={(value) => setFormData({ ...formData, client_id: parseInt(value) })}
              >
                <SelectTrigger className="bg-gray-700 border-gray-600">
                  <SelectValue placeholder="Selecione um cliente" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id.toString()}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="title">Título do Contrato</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                className="bg-gray-700 border-gray-600"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contract_number">Número do Contrato</Label>
              <Input
                id="contract_number"
                value={formData.contract_number || ''}
                onChange={(e) => setFormData({ ...formData, contract_number: e.target.value })}
                className="bg-gray-700 border-gray-600"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contract_value">Valor do Contrato</Label>
              <Input
                id="contract_value"
                type="number"
                value={formData.contract_value}
                onChange={(e) => setFormData({ ...formData, contract_value: parseFloat(e.target.value) || 0 })}
                className="bg-gray-700 border-gray-600"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: 'Ativo' | 'Inativo' | 'Finalizado') => 
                  setFormData({ ...formData, status: value })
                }
              >
                <SelectTrigger className="bg-gray-700 border-gray-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Inativo">Inativo</SelectItem>
                  <SelectItem value="Finalizado">Finalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="start_date">Data de Início</Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                required
                className="bg-gray-700 border-gray-600"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_date">Data de Fim</Label>
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                required
                className="bg-gray-700 border-gray-600"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="bg-gray-700 border-gray-600"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="observations">Observações</Label>
              <Textarea
                id="observations"
                value={formData.observations || ''}
                onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                rows={3}
                className="bg-gray-700 border-gray-600"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : isEdit ? 'Salvar Alterações' : 'Criar Contrato'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}