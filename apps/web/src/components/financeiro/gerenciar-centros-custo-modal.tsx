"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Edit, Trash2, Building2 } from "lucide-react";
import { financeiroService } from "../../lib/api";

interface CostCenter {
  id: number;
  code: string;
  name: string;
  description?: string;
  budget?: number;
  manager?: string;
  is_active: boolean;
}

interface GerenciarCentrosCustoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GerenciarCentrosCustoModal({
  isOpen,
  onClose
}: GerenciarCentrosCustoModalProps) {
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCostCenter, setEditingCostCenter] = useState<CostCenter | null>(null);
  const [newCostCenter, setNewCostCenter] = useState({ 
    code: '', 
    name: '', 
    description: '', 
    budget: 0,
    manager: ''
  });

  useEffect(() => {
    if (isOpen) {
      loadCostCenters();
    }
  }, [isOpen]);

  const loadCostCenters = async () => {
    try {
      setLoading(true);
      const data = await financeiroService.getCostCenters();
      setCostCenters(data || []);
    } catch (error) {
      console.error('Erro ao carregar centros de custo:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCostCenter = async () => {
    try {
      await financeiroService.createCostCenter(newCostCenter);
      setNewCostCenter({ code: '', name: '', description: '', budget: 0, manager: '' });
      setIsAddModalOpen(false);
      loadCostCenters();
    } catch (error) {
      console.error('Erro ao criar centro de custo:', error);
      alert('Erro ao criar centro de custo. Tente novamente.');
    }
  };

  const handleUpdateCostCenter = async () => {
    if (!editingCostCenter) return;
    
    try {
      await financeiroService.updateCostCenter(editingCostCenter.id, {
        code: editingCostCenter.code,
        name: editingCostCenter.name,
        description: editingCostCenter.description,
        budget: editingCostCenter.budget,
        manager: editingCostCenter.manager
      });
      setEditingCostCenter(null);
      loadCostCenters();
    } catch (error) {
      console.error('Erro ao atualizar centro de custo:', error);
      alert('Erro ao atualizar centro de custo. Tente novamente.');
    }
  };

  const handleDeleteCostCenter = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir este centro de custo?')) return;
    
    try {
      await financeiroService.deleteCostCenter(id);
      loadCostCenters();
    } catch (error) {
      console.error('Erro ao deletar centro de custo:', error);
      alert('Erro ao deletar centro de custo. Tente novamente.');
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Gerenciar Centros de Custo
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              Crie e gerencie centros de custo para organizar suas despesas.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-medium text-gray-900">Centros de Custo Existentes</h3>
              <Button
                size="sm"
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Novo Centro de Custo
              </Button>
            </div>

            {loading ? (
              <div className="text-center py-8 text-gray-500">
                Carregando centros de custo...
              </div>
            ) : costCenters.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Nenhum centro de custo encontrado.
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {costCenters.map((costCenter) => (
                  <div
                    key={costCenter.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                        {costCenter.code}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{costCenter.name}</p>
                        {costCenter.description && (
                          <p className="text-sm text-gray-600">{costCenter.description}</p>
                        )}
                        <div className="flex gap-4 text-xs text-gray-500 mt-1">
                          {costCenter.budget && costCenter.budget > 0 && (
                            <span>Orçamento: {formatCurrency(costCenter.budget)}</span>
                          )}
                          {costCenter.manager && (
                            <span>Responsável: {costCenter.manager}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingCostCenter(costCenter)}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteCostCenter(costCenter.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal para adicionar centro de custo */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Novo Centro de Custo</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="code">Código</Label>
                <Input
                  id="code"
                  value={newCostCenter.code}
                  onChange={(e) => setNewCostCenter({ ...newCostCenter, code: e.target.value })}
                  placeholder="Ex: FROTA"
                />
              </div>
              <div>
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  value={newCostCenter.name}
                  onChange={(e) => setNewCostCenter({ ...newCostCenter, name: e.target.value })}
                  placeholder="Nome do centro"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="description">Descrição (opcional)</Label>
              <Input
                id="description"
                value={newCostCenter.description}
                onChange={(e) => setNewCostCenter({ ...newCostCenter, description: e.target.value })}
                placeholder="Descrição do centro de custo"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="budget">Orçamento (opcional)</Label>
                <Input
                  id="budget"
                  type="number"
                  value={newCostCenter.budget}
                  onChange={(e) => setNewCostCenter({ ...newCostCenter, budget: Number(e.target.value) })}
                  placeholder="0,00"
                  step="0.01"
                />
              </div>
              <div>
                <Label htmlFor="manager">Responsável (opcional)</Label>
                <Input
                  id="manager"
                  value={newCostCenter.manager}
                  onChange={(e) => setNewCostCenter({ ...newCostCenter, manager: e.target.value })}
                  placeholder="Nome do responsável"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAddCostCenter} disabled={!newCostCenter.code.trim() || !newCostCenter.name.trim()}>
              Criar Centro de Custo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal para editar centro de custo */}
      <Dialog open={!!editingCostCenter} onOpenChange={() => setEditingCostCenter(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Centro de Custo</DialogTitle>
          </DialogHeader>
          
          {editingCostCenter && (
            <>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-code">Código</Label>
                    <Input
                      id="edit-code"
                      value={editingCostCenter.code}
                      onChange={(e) => setEditingCostCenter({ ...editingCostCenter, code: e.target.value })}
                      placeholder="Ex: FROTA"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-name">Nome</Label>
                    <Input
                      id="edit-name"
                      value={editingCostCenter.name}
                      onChange={(e) => setEditingCostCenter({ ...editingCostCenter, name: e.target.value })}
                      placeholder="Nome do centro"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="edit-description">Descrição (opcional)</Label>
                  <Input
                    id="edit-description"
                    value={editingCostCenter.description || ''}
                    onChange={(e) => setEditingCostCenter({ ...editingCostCenter, description: e.target.value })}
                    placeholder="Descrição do centro de custo"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-budget">Orçamento (opcional)</Label>
                    <Input
                      id="edit-budget"
                      type="number"
                      value={editingCostCenter.budget || ''}
                      onChange={(e) => setEditingCostCenter({ ...editingCostCenter, budget: Number(e.target.value) })}
                      placeholder="0,00"
                      step="0.01"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-manager">Responsável (opcional)</Label>
                    <Input
                      id="edit-manager"
                      value={editingCostCenter.manager || ''}
                      onChange={(e) => setEditingCostCenter({ ...editingCostCenter, manager: e.target.value })}
                      placeholder="Nome do responsável"
                    />
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setEditingCostCenter(null)}>
                  Cancelar
                </Button>
                <Button onClick={handleUpdateCostCenter} disabled={!editingCostCenter.code.trim() || !editingCostCenter.name.trim()}>
                  Salvar Alterações
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
} 