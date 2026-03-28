'use client'

import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Textarea } from '../ui/textarea'
import { Save, X } from 'lucide-react'
import { incidentService, type IncidentCreate, type IncidentUpdate } from '@/lib/ocorrencias'
import { driverService, type Driver } from '@/lib/frota'
import { toast } from 'sonner'
import { format } from 'date-fns'

import { Incident } from '@/lib/ocorrencias'

interface AdicionarOcorrenciaModalProps {
  isOpen: boolean
  onClose: () => void
  editMode?: boolean
  ocorrenciaData?: Incident
  onSuccess?: () => void
}

export default function AdicionarOcorrenciaModal({ 
  isOpen, 
  onClose, 
  editMode = false, 
  ocorrenciaData,
  onSuccess 
}: AdicionarOcorrenciaModalProps) {
  const [formData, setFormData] = useState({
    incident_type: '',
    custom_incident_type: '',
    driver: '',
    location: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: format(new Date(), 'HH:mm'),
    status: 'Pendente',
    description: '',
    value: ''
  })

  const [loading, setLoading] = useState(false)
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loadingDrivers, setLoadingDrivers] = useState(false)

  // Load drivers when modal opens
  useEffect(() => {
    if (isOpen) {
      loadDrivers()
    }
  }, [isOpen])

  const loadDrivers = async () => {
    try {
      setLoadingDrivers(true)
      const driversData = await driverService.getDrivers({ status: 'Ativo', limit: 100 })
      setDrivers(driversData)
    } catch (error) {
      console.error('Erro ao carregar motoristas:', error)
      toast.error('Erro ao carregar motoristas')
    } finally {
      setLoadingDrivers(false)
    }
  }

  useEffect(() => {
    if (editMode && ocorrenciaData) {
      setFormData({
        incident_type: ocorrenciaData.incident_type || '',
        custom_incident_type: ocorrenciaData.custom_incident_type || '',
        driver: ocorrenciaData.driver || '',
        location: ocorrenciaData.location || '',
        date: ocorrenciaData.date || format(new Date(), 'yyyy-MM-dd'),
        time: ocorrenciaData.time || format(new Date(), 'HH:mm'),
        status: ocorrenciaData.status || 'Pendente',
        description: ocorrenciaData.description || '',
        value: ocorrenciaData.value ? String(ocorrenciaData.value) : ''
      })
    }
  }, [editMode, ocorrenciaData])

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSave = async () => {
    try {
      setLoading(true)
      
      if (!formData.incident_type || !formData.driver || !formData.location) {
        toast.error('Por favor, preencha todos os campos obrigatórios')
        return
      }

      if (editMode && ocorrenciaData?.id) {
        const updateData: IncidentUpdate = {
          incident_type: formData.incident_type,
          custom_incident_type: formData.incident_type === 'Outros' ? formData.custom_incident_type : null,
          driver: formData.driver,
          location: formData.location,
          date: formData.date,
          time: formData.time,
          status: formData.status,
          description: formData.description,
          value: formData.value ? parseFloat(formData.value) : null
        }
        await incidentService.updateIncident(ocorrenciaData.id, updateData)
        toast.success('Ocorrência atualizada com sucesso!')
      } else {
        const createData: IncidentCreate = {
          incident_type: formData.incident_type,
          custom_incident_type: formData.incident_type === 'Outros' ? formData.custom_incident_type : null,
          driver: formData.driver,
          location: formData.location,
          date: formData.date,
          time: formData.time,
          status: formData.status,
          description: formData.description,
          value: formData.value ? parseFloat(formData.value) : null
        }
        await incidentService.createIncident(createData)
        toast.success('Ocorrência criada com sucesso!')
      }
      
      onSuccess?.()
      onClose()
    } catch (error) {
      console.error('Erro ao salvar ocorrência:', error)
      toast.error('Erro ao salvar ocorrência')
    } finally {
      setLoading(false)
    }
  }

  const incidentTypes = [
    'Acidente de trânsito',
    'Problema mecânico',
    'Atraso na entrega',
    'Avaria na carga',
    'Desvio de rota',
    'Parada não programada',
    'Outros'
  ]

  const statusOptions = [
    'Pendente',
    'Em andamento',
    'Concluída',
    'Não resolvida'
  ]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
              <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] p-0 bg-white rounded-2xl overflow-y-auto scrollbar-hide">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-[#333333]">
              {editMode ? 'Editar Ocorrência' : 'Nova Ocorrência'}
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 rounded-full hover:bg-gray-100"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="px-6 pb-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333333]">
                Tipo de Ocorrência *
              </Label>
              <Select
                value={formData.incident_type}
                onValueChange={(value) => {
                  handleInputChange('incident_type', value)
                  if (value !== 'Outros') {
                    handleInputChange('custom_incident_type', '')
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  {incidentTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formData.incident_type === 'Outros' && (
                <div className="mt-2">
                  <Input
                    type="text"
                    placeholder="Especifique o tipo de ocorrência"
                    value={formData.custom_incident_type}
                    onChange={(e) => handleInputChange('custom_incident_type', e.target.value)}
                    className="w-full"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333333]">
                Motorista *
              </Label>
              <Select
                value={formData.driver}
                onValueChange={(value) => handleInputChange('driver', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione um motorista" />
                </SelectTrigger>
                <SelectContent>
                  {loadingDrivers ? (
                    <SelectItem value="loading" disabled>Carregando motoristas...</SelectItem>
                  ) : drivers.length === 0 ? (
                    <SelectItem value="no-data" disabled>Nenhum motorista encontrado</SelectItem>
                  ) : (
                    drivers.map((driver) => (
                      <SelectItem key={driver.id} value={driver.nome}>
                        {driver.nome}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333333]">
              Localização *
            </Label>
            <Input
              type="text"
              placeholder="Local da ocorrência"
              value={formData.location}
              onChange={(e) => handleInputChange('location', e.target.value)}
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333333]">
                Data
              </Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => handleInputChange('date', e.target.value)}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333333]">
                Hora
              </Label>
              <Input
                type="time"
                value={formData.time}
                onChange={(e) => handleInputChange('time', e.target.value)}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333333]">
                Status
              </Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleInputChange('status', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333333]">
              Descrição
            </Label>
            <Textarea
              placeholder="Descreva a ocorrência"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              className="w-full min-h-[100px]"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333333]">
              Valor (R$)
            </Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder="0,00"
              value={formData.value}
              onChange={(e) => handleInputChange('value', e.target.value)}
              className="w-full"
            />
            <p className="text-xs text-gray-500">
              Valor da ocorrência para integração com o financeiro (opcional)
            </p>
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              onClick={handleSave}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Salvando...' : (editMode ? 'Atualizar' : 'Salvar')}
            </Button>
            <Button
              variant="ghost"
              onClick={onClose}
              className="text-gray-600 hover:text-gray-800 px-6 py-2"
            >
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}