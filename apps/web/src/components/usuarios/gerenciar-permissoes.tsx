'use client'

import React, { useState, useEffect } from 'react'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import {
  Checkbox
} from '../ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '../ui/dialog'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '../ui/tabs'
import {
  ScrollArea
} from '../ui/scroll-area'
import { toast } from 'sonner'
import { permissionService } from '@/lib/api'

import { X, Plus, Save, ShieldCheck, ShieldAlert, Search, Trash2, Edit, Loader2 } from 'lucide-react'

interface Permission {
  id: number
  code: string
  name: string
  description: string | null
  module: string
}

interface PermissionGroup {
  id: number
  name: string
  description: string | null
  permissions: Permission[]
  created_at?: string
  updated_at?: string | null
}

// Permission modules - these should match backend modules
const permissionModules = [
  'Dashboard',
  'Usuários',
  'Operações',
  'Frota',
  'Financeiro',
  'Ocorrências',
  'Medições',
  'Configurações'
]

interface GerenciarPermissoesProps {
  isOpen: boolean
  onClose: () => void
}

export default function GerenciarPermissoes({ isOpen, onClose }: GerenciarPermissoesProps) {
  const [isClosing, setIsClosing] = useState(false)
  const [permissionGroups, setPermissionGroups] = useState<PermissionGroup[]>([])
  const [allPermissions, setAllPermissions] = useState<Permission[]>([])
  const [activeTab, setActiveTab] = useState<string>(permissionModules[0])
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)

  const [isEditingGroup, setIsEditingGroup] = useState(false)
  const [newGroupData, setNewGroupData] = useState({
    name: '',
    description: ''
  })

  // Track permission changes for the selected group
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<Set<number>>(new Set())
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

  const selectedGroup = selectedGroupId ? permissionGroups.find(g => g.id === selectedGroupId) : null

  // Load data when modal opens
  useEffect(() => {
    if (isOpen) {
      loadData()
    }
  }, [isOpen])

  // Update selectedPermissionIds when group changes
  useEffect(() => {
    if (selectedGroup) {
      const permIds = new Set(selectedGroup.permissions.map(p => p.id))
      setSelectedPermissionIds(permIds)
      setHasUnsavedChanges(false)
    }
  }, [selectedGroupId, selectedGroup?.permissions])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [groupsData, permissionsData] = await Promise.all([
        permissionService.getPermissionGroups(),
        permissionService.getPermissions()
      ])
      setPermissionGroups(groupsData)
      setAllPermissions(permissionsData)
    } catch (error) {
      console.error('Error loading permissions data:', error)
      toast.error('Erro ao carregar dados de permissões')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // Reset form when modal closes
    if (!isOpen && !isClosing) {
      setSearchTerm('')
      setSelectedGroupId(null)
      setIsEditingGroup(false)
      setNewGroupData({ name: '', description: '' })
      setHasUnsavedChanges(false)
    }
  }, [isOpen, isClosing])

  const handleClose = () => {
    if (hasUnsavedChanges) {
      if (!confirm('Existem alterações não salvas. Deseja sair mesmo assim?')) {
        return
      }
    }
    setIsClosing(true)
    setTimeout(() => {
      setIsClosing(false)
      onClose()
    }, 300)
  }

  const togglePermission = (permissionId: number) => {
    if (!selectedGroupId) return

    setSelectedPermissionIds(prev => {
      const newSet = new Set(prev)
      if (newSet.has(permissionId)) {
        newSet.delete(permissionId)
      } else {
        newSet.add(permissionId)
      }
      return newSet
    })
    setHasUnsavedChanges(true)
  }

  const filteredPermissions = (module: string) => {
    return allPermissions
      .filter(permission => permission.module === module)
      .filter(permission =>
        permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (permission.description && permission.description.toLowerCase().includes(searchTerm.toLowerCase()))
      )
  }

  const handleAddNewGroup = async () => {
    if (!newGroupData.name.trim()) {
      toast.error('Nome do grupo é obrigatório')
      return
    }

    setIsSaving(true)
    try {
      const newGroup = await permissionService.createPermissionGroup({
        name: newGroupData.name.trim(),
        description: newGroupData.description.trim() || undefined,
        permission_ids: []
      })

      setPermissionGroups(prev => [...prev, newGroup])
      setSelectedGroupId(newGroup.id)
      setNewGroupData({ name: '', description: '' })
      setIsAddDialogOpen(false)
      toast.success('Grupo criado com sucesso!')
    } catch (error) {
      console.error('Error creating permission group:', error)
      toast.error('Erro ao criar grupo de permissões')
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdateGroupInfo = async () => {
    if (!selectedGroupId || !newGroupData.name.trim()) {
      toast.error('Nome do grupo é obrigatório')
      return
    }

    setIsSaving(true)
    try {
      const updatedGroup = await permissionService.updatePermissionGroup(selectedGroupId, {
        name: newGroupData.name.trim(),
        description: newGroupData.description.trim() || undefined
      })

      setPermissionGroups(prev =>
        prev.map(group => group.id === selectedGroupId ? updatedGroup : group)
      )
      setIsEditingGroup(false)
      setNewGroupData({ name: '', description: '' })
      toast.success('Grupo atualizado com sucesso!')
    } catch (error) {
      console.error('Error updating permission group:', error)
      toast.error('Erro ao atualizar grupo')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteGroup = async (groupId: number) => {
    if (!confirm('Deseja realmente excluir este grupo? Esta ação não pode ser desfeita.')) {
      return
    }

    setIsSaving(true)
    try {
      await permissionService.deletePermissionGroup(groupId)
      setPermissionGroups(prev => prev.filter(group => group.id !== groupId))
      if (selectedGroupId === groupId) {
        setSelectedGroupId(null)
      }
      toast.success('Grupo excluído com sucesso!')
    } catch (error) {
      console.error('Error deleting permission group:', error)
      toast.error('Erro ao excluir grupo')
    } finally {
      setIsSaving(false)
    }
  }

  const handleStartEditGroup = () => {
    if (!selectedGroup) return

    setNewGroupData({
      name: selectedGroup.name,
      description: selectedGroup.description || ''
    })
    setIsEditingGroup(true)
  }

  const selectAllInModule = (module: string, value: boolean) => {
    if (!selectedGroupId) return

    const modulePermissionIds = allPermissions
      .filter(p => p.module === module)
      .map(p => p.id)

    setSelectedPermissionIds(prev => {
      const newSet = new Set(prev)
      modulePermissionIds.forEach(id => {
        if (value) {
          newSet.add(id)
        } else {
          newSet.delete(id)
        }
      })
      return newSet
    })
    setHasUnsavedChanges(true)
  }

  const handleSavePermissions = async () => {
    if (!selectedGroupId) return

    setIsSaving(true)
    try {
      const updatedGroup = await permissionService.updatePermissionGroup(selectedGroupId, {
        permission_ids: Array.from(selectedPermissionIds)
      })

      setPermissionGroups(prev =>
        prev.map(group => group.id === selectedGroupId ? updatedGroup : group)
      )
      setHasUnsavedChanges(false)
      toast.success('Permissões salvas com sucesso!')
    } catch (error) {
      console.error('Error saving permissions:', error)
      toast.error('Erro ao salvar permissões')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen && !isClosing) return null

  return (
    <div className={`fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300 ${
      isOpen && !isClosing ? 'animate-fadeIn' : 'animate-fadeOut'
    }`}>
      <div
        className={`bg-white p-4 sm:p-8 rounded-2xl shadow-lg w-full max-w-[95vw] sm:max-w-6xl max-h-[90vh] overflow-y-auto scrollbar-hide`}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl sm:text-3xl font-semibold text-[#1B2228] flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 sm:h-7 sm:w-7 text-red-500" />
            <span className="truncate">Gerenciar Grupos de Permissões</span>
          </h2>
          <button
            className="text-gray-500 hover:text-gray-700 cursor-pointer bg-transparent p-1 rounded-full hover:bg-gray-100"
            onClick={handleClose}
          >
            <X className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-red-500" />
            <span className="ml-2 text-gray-500">Carregando...</span>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 h-[calc(80vh-8rem)]">
            {/* Left side - Permission Groups */}
            <div className="w-full lg:w-1/3 flex flex-col h-full">
              <div className="bg-gray-50 p-3 sm:p-4 rounded-lg flex justify-between items-center mb-4">
                <h3 className="text-sm sm:text-lg font-medium text-gray-700 flex items-center gap-2">
                  <span className="truncate">Grupos de Permissões</span>
                </h3>
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <button
                      className="bg-red-500 hover:bg-red-600 text-white text-xs sm:text-sm px-2 py-1 sm:px-3 sm:py-2 rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span className="hidden xs:inline">Novo Grupo</span>
                    </button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md bg-white">
                    <div>
                      <DialogHeader>
                        <DialogTitle>Novo Grupo de Permissões</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="groupName">Nome do Grupo</Label>
                          <Input
                            id="groupName"
                            value={newGroupData.name}
                            onChange={(e) => setNewGroupData({...newGroupData, name: e.target.value})}
                            placeholder="Ex: Administrador, Gerente, etc."
                            className="cursor-text"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="groupDescription">Descrição</Label>
                          <Input
                            id="groupDescription"
                            value={newGroupData.description}
                            onChange={(e) => setNewGroupData({...newGroupData, description: e.target.value})}
                            placeholder="Descreva o propósito deste grupo"
                            className="cursor-text"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <button
                          type="button"
                          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 text-sm cursor-pointer"
                          onClick={() => {
                            setIsAddDialogOpen(false)
                            setNewGroupData({ name: '', description: '' })
                          }}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md text-sm cursor-pointer disabled:opacity-50"
                          onClick={handleAddNewGroup}
                          disabled={isSaving}
                        >
                          {isSaving ? 'Criando...' : 'Criar'}
                        </button>
                      </DialogFooter>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              <ScrollArea className="flex-grow bg-white rounded-lg border">
                <div className="space-y-1 p-2">
                  {permissionGroups.map((group) => (
                    <div
                      key={group.id}
                      className={`p-3 rounded-lg flex justify-between items-center cursor-pointer transition-all duration-200
                        ${selectedGroupId === group.id ? 'bg-red-100 border border-red-300' : ''}`}
                      onClick={() => setSelectedGroupId(group.id)}
                    >
                      <div className="flex-1 min-w-0">
                        <h4 className={`font-medium truncate ${selectedGroupId === group.id ? 'text-red-600' : 'text-gray-700'}`}>
                          {group.name}
                        </h4>
                        <p className="text-xs text-gray-500 truncate">{group.description || 'Sem descrição'}</p>
                        <p className="text-xs text-gray-400">{group.permissions.length} permissões</p>
                      </div>

                      {selectedGroupId === group.id && (
                        <div className="flex items-center gap-1 ml-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <button
                                className="h-8 w-8 p-0 opacity-70 hover:opacity-100 hover:bg-red-100 rounded-full flex items-center justify-center cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleStartEditGroup()
                                }}
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md bg-white">
                              <div>
                                <DialogHeader>
                                  <DialogTitle>Editar Grupo</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                  <div className="space-y-2">
                                    <Label htmlFor="editGroupName">Nome do Grupo</Label>
                                    <Input
                                      id="editGroupName"
                                      value={newGroupData.name}
                                      onChange={(e) => setNewGroupData({...newGroupData, name: e.target.value})}
                                      placeholder="Ex: Administrador, Gerente, etc."
                                      className="cursor-text"
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label htmlFor="editGroupDescription">Descrição</Label>
                                    <Input
                                      id="editGroupDescription"
                                      value={newGroupData.description}
                                      onChange={(e) => setNewGroupData({...newGroupData, description: e.target.value})}
                                      placeholder="Descreva o propósito deste grupo"
                                      className="cursor-text"
                                    />
                                  </div>
                                </div>
                                <DialogFooter>
                                  <button
                                    type="button"
                                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 text-sm cursor-pointer"
                                    onClick={() => {
                                      setIsEditingGroup(false)
                                      setNewGroupData({ name: '', description: '' })
                                    }}
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md text-sm cursor-pointer disabled:opacity-50"
                                    onClick={handleUpdateGroupInfo}
                                    disabled={isSaving}
                                  >
                                    {isSaving ? 'Salvando...' : 'Atualizar'}
                                  </button>
                                </DialogFooter>
                              </div>
                            </DialogContent>
                          </Dialog>
                          <button
                            className="h-8 w-8 p-0 opacity-70 hover:opacity-100 hover:bg-red-100 text-red-600 rounded-full flex items-center justify-center cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteGroup(group.id)
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}

                  {permissionGroups.length === 0 && (
                    <div
                      className="p-4 text-center text-gray-500"
                    >
                      Nenhum grupo de permissões encontrado
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Right side - Permissions */}
            <div className="w-full lg:w-2/3 flex flex-col h-full">
              <div className="bg-gray-50 p-3 sm:p-4 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                <h3 className="text-base sm:text-lg font-medium text-gray-700 truncate">
                  {selectedGroup ? `Permissões: ${selectedGroup.name}` : 'Selecione um grupo'}
                </h3>
                <div className="relative w-full sm:w-auto">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Buscar permissões"
                    className="pl-9 h-9 w-full sm:w-[250px] bg-white cursor-text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    disabled={!selectedGroup}
                  />
                </div>
              </div>

              {selectedGroup ? (
                <div className="flex-grow flex flex-col">
                  <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-grow flex flex-col">
                    <div className="overflow-x-auto">
                      <TabsList className="flex justify-start w-full min-w-max p-1 bg-gray-100 rounded-lg">
                        {permissionModules.map((module) => (
                          <TabsTrigger
                            key={module}
                            value={module}
                            className="px-3 py-1.5 whitespace-nowrap data-[state=active]:bg-red-100 data-[state=active]:text-red-700 cursor-pointer transition-all duration-200"
                          >
                            {module}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </div>

                    {permissionModules.map((module) => (
                      <TabsContent
                        key={module}
                        value={module}
                        className="flex-grow bg-white rounded-lg border overflow-hidden mt-4"
                      >
                        <div>
                          <div className="p-2 bg-gray-50 border-b flex flex-col xs:flex-row items-start xs:items-center justify-between gap-2">
                            <h4 className="font-medium text-sm text-gray-600">
                              Módulo: {module}
                            </h4>
                            <div className="flex items-center gap-2 w-full xs:w-auto">
                              <button
                                className="flex-1 xs:flex-none h-7 text-xs px-2 border border-gray-300 rounded-md bg-white cursor-pointer"
                                onClick={() => selectAllInModule(module, true)}
                              >
                                Marcar Todos
                              </button>
                              <button
                                className="flex-1 xs:flex-none h-7 text-xs px-2 border border-gray-300 rounded-md bg-white cursor-pointer"
                                onClick={() => selectAllInModule(module, false)}
                              >
                                Desmarcar Todos
                              </button>
                            </div>
                          </div>
                            <ScrollArea className="h-[calc(80vh-18rem)] sm:h-[calc(80vh-22rem)]">
                              <div className="space-y-2 p-4">
                                {filteredPermissions(module).map((permission) => {
                                  const isChecked = selectedPermissionIds.has(permission.id)

                                  return (
                                    <div
                                      key={permission.id}
                                      className="flex items-start space-x-2 p-2 rounded transition-all duration-200"
                                    >
                                      <Checkbox
                                        id={`perm-${permission.id}`}
                                        checked={isChecked}
                                        onCheckedChange={() => togglePermission(permission.id)}
                                        className="mt-0.5 data-[state=checked]:bg-red-500 data-[state=checked]:border-red-500 cursor-pointer"
                                      />
                                      <div className="flex-1">
                                        <Label
                                          htmlFor={`perm-${permission.id}`}
                                          className="font-medium cursor-pointer"
                                        >
                                          {permission.name}
                                        </Label>
                                        <p className="text-xs text-gray-500">
                                          {permission.description || 'Sem descrição'}
                                        </p>
                                        <p className="text-xs text-gray-400">
                                          Código: {permission.code}
                                        </p>
                                      </div>
                                    </div>
                                  )
                                })}

                                {filteredPermissions(module).length === 0 && (
                                  <div
                                    className="p-4 text-center text-gray-500"
                                  >
                                    {searchTerm
                                      ? 'Nenhuma permissão encontrada com os termos de busca'
                                      : 'Nenhuma permissão disponível neste módulo'}
                                  </div>
                                )}
                              </div>
                            </ScrollArea>
                          </div>
                        </TabsContent>
                      ))}
                    </Tabs>

                  <div className="flex justify-between items-center mt-4">
                    {hasUnsavedChanges && (
                      <span className="text-sm text-amber-600">
                        * Existem alterações não salvas
                      </span>
                    )}
                    <div className="flex gap-2 ml-auto">
                      <button
                        className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg flex items-center gap-2 cursor-pointer"
                        onClick={handleClose}
                      >
                        Fechar
                      </button>
                      <button
                        className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        onClick={handleSavePermissions}
                        disabled={isSaving || !hasUnsavedChanges}
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Salvando...</span>
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4" />
                            <span>Salvar Alterações</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-grow flex items-center justify-center bg-gray-50 rounded-lg border border-dashed">
                  <div
                    className="text-center p-4 sm:p-8"
                  >
                    <ShieldAlert className="h-10 w-10 sm:h-12 sm:w-12 text-gray-300 mx-auto mb-2" />
                    <h3 className="text-gray-500 text-lg font-medium">Selecione um Grupo</h3>
                    <p className="text-gray-400 max-w-md mx-auto mt-2">
                      Selecione um grupo de permissões da lista para visualizar e editar as permissões associadas
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes fadeOut {
          from { opacity: 1; }
          to { opacity: 0; }
        }

        @keyframes slideInScale {
          from { opacity: 0; transform: scale(0.95) translateY(-20px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }

        @keyframes slideOutScale {
          from { opacity: 1; transform: scale(1) translateY(0); }
          to { opacity: 0; transform: scale(0.95) translateY(20px); }
        }

        .animate-fadeIn { animation: fadeIn 0.3s ease-out; }
        .animate-fadeOut { animation: fadeOut 0.3s ease-out; }
        .animate-slideInScale { animation: slideInScale 0.3s ease-out; }
        .animate-slideOutScale { animation: slideOutScale 0.3s ease-out; }
      `}</style>
    </div>
  )
}
