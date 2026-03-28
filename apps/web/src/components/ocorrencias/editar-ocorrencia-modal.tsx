'use client'

import React, { useState, useEffect } from 'react'
import { fetchAddressByCEP as fetchCepData } from '@/lib/external-apis'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Textarea } from '../ui/textarea'
import { Save, X, Calendar, PlusCircle } from 'lucide-react'
import { motion } from 'framer-motion'
import { incidentService, type IncidentUpdate, type Incident } from '@/lib/ocorrencias'
import { driverService, type Driver } from '@/lib/frota'
import { toast } from 'sonner'
import { format } from 'date-fns'

// Brazilian states for dropdown
const BRAZILIAN_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
]

interface EditarOcorrenciaModalProps {
  isOpen: boolean
  onClose: (shouldReload?: boolean) => void
  ocorrenciaData?: Incident
  onSuccess?: () => void
}

export default function EditarOcorrenciaModal({ 
  isOpen, 
  onClose, 
  ocorrenciaData,
  onSuccess 
}: EditarOcorrenciaModalProps) {
  const [formData, setFormData] = useState({
    driver: '',
    status: 'Pendente',
    incident_type: '',
    custom_incident_type: '',
    location: '',
    cidade: '',
    cep: '',
    estado: '',
    number: '0000',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: format(new Date(), 'HH:mm'),
    description: '',
    value: ''
  })

  const [loading, setLoading] = useState(false)
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loadingDrivers, setLoadingDrivers] = useState(false)
  const [loadingCEP, setLoadingCEP] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // --- SOLUÇÃO DEFINITIVA: Estilo Inline ---
  // Força a altura de 56px e o alinhamento vertical para consistência.
  const consistentHeightStyle = {
    height: '56px',
    display: 'flex',
    alignItems: 'center',
    boxSizing: 'border-box' as const
  };

  // Classes comuns para aparência (cor, borda, etc.)
  const baseFieldClasses = "bg-[#E8ECEF] rounded-lg border-0 text-base p-4 w-full placeholder:text-[#5E5B5B] data-placeholder:text-[#5E5B5B]"


  // Load drivers when modal opens
  useEffect(() => {
    if (isOpen) {
      loadDrivers()
    }
  }, [isOpen])

  // Load ocorrencia data when editing
  useEffect(() => {
    if (isOpen && ocorrenciaData) {
      setFormData({
        driver: ocorrenciaData.driver || '',
        status: ocorrenciaData.status || 'Pendente',
        incident_type: ocorrenciaData.incident_type || '',
        custom_incident_type: ocorrenciaData.custom_incident_type || '',
        location: ocorrenciaData.location || '',
        cidade: ocorrenciaData.cidade || '',
        cep: ocorrenciaData.cep || '',
        estado: ocorrenciaData.estado || '',
        number: '0000', // Campo não existe no modelo atual
        date: ocorrenciaData.date || format(new Date(), 'yyyy-MM-dd'),
        time: ocorrenciaData.time || format(new Date(), 'HH:mm'),
        description: ocorrenciaData.description || '',
        value: ocorrenciaData.value ? ocorrenciaData.value.toString() : ''
      })
    }
  }, [isOpen, ocorrenciaData])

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

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
    clearError(field)
  }

  const formatCEP = (value: string) => {
    const cleaned = value.replace(/\D/g, '')
    if (cleaned.length <= 8) {
      return cleaned.replace(/^(\d{5})(\d)/, '$1-$2')
    }
    return value
  }

  // Função para buscar dados do endereço pelo CEP
  const fetchAddressByCEP = async (cep: string) => {
    const cleanedCEP = cep.replace(/\D/g, '')
    if (cleanedCEP.length !== 8) return

    try {
      setLoadingCEP(true)
      const data = await fetchCepData(cleanedCEP)

      if (data) {
        const enderecoCompleto = [
          data.logradouro,
          data.bairro,
          data.complemento
        ].filter(Boolean).join(', ')

        setFormData(prev => ({
          ...prev,
          location: enderecoCompleto || prev.location,
          cidade: data.localidade || prev.cidade,
          estado: data.uf || prev.estado,
        }))

        toast.success('Endereço preenchido automaticamente!')
      } else {
        toast.error('CEP não encontrado. Verifique e tente novamente.')
      }
    } catch (error) {
      console.error('Erro ao buscar dados do CEP:', error)
      toast.error('Erro ao consultar o CEP. Tente novamente.')
    } finally {
      setLoadingCEP(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target
    let formattedValue = value

    if (id === 'value') {
      const cleaned = value.replace(/[^\d.,]/g, '')
      formattedValue = cleaned
    } else if (id === 'cep') {
      formattedValue = formatCEP(value)
      
      const cleanedCEP = formattedValue.replace(/\D/g, '')
      if (cleanedCEP.length === 8) {
        setTimeout(() => {
          fetchAddressByCEP(formattedValue)
        }, 500)
      }
    }

    setFormData(prev => ({ ...prev, [id]: formattedValue }))
    clearError(id)
  }

  const handleSelectChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    clearError(field)
  }

  const formatCurrency = (value: string) => {
    if (!value) return ''
    const numValue = parseFloat(value.replace(/[^\d.,]/g, '').replace(',', '.'))
    if (isNaN(numValue)) return ''
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(numValue)
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.driver.trim()) {
      newErrors.driver = 'Motorista é obrigatório'
    }
    if (!formData.incident_type.trim()) {
      newErrors.incident_type = 'Tipo de ocorrência é obrigatório'
    }
    if (formData.incident_type === 'Outros' && !formData.custom_incident_type.trim()) {
      newErrors.custom_incident_type = 'Especifique o tipo da ocorrência'
    }
    if (!formData.location.trim()) {
      newErrors.location = 'Localização é obrigatória'
    }
    if (!formData.date.trim()) {
      newErrors.date = 'Data é obrigatória'
    }
    if (!formData.time.trim()) {
      newErrors.time = 'Hora é obrigatória'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      toast.error('Por favor, corrija os erros no formulário')
      return
    }

    if (!ocorrenciaData?.id) {
      toast.error('Ocorrência não encontrada')
      return
    }

    setLoading(true)

    try {
      const updateData: IncidentUpdate = {
        incident_type: formData.incident_type,
        custom_incident_type: formData.incident_type === 'Outros' ? formData.custom_incident_type : null,
        driver: formData.driver,
        location: formData.location,
        cidade: formData.cidade || null,
        cep: formData.cep ? formData.cep.replace(/\D/g, '') : null,
        estado: formData.estado || null,
        date: formData.date,
        time: formData.time,
        status: formData.status,
        description: formData.description || null,
        value: formData.value ? parseFloat(formData.value.replace(/[^\d.,]/g, '').replace(',', '.')) : null
      }
      
      await incidentService.updateIncident(ocorrenciaData.id, updateData)
      toast.success('Ocorrência atualizada com sucesso!')
      
      onSuccess?.()
      onClose(true)
    } catch (error) {
      console.error('Erro ao salvar ocorrência:', error)
      toast.error('Erro ao salvar ocorrência')
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    toast.info('Funcionalidade de exportação será implementada')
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

  if (!isOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4"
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
              Editar Ocorrência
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
            {/* Motorista e Status */}
            <div className="flex flex-col md:flex-row items-start gap-4">
              <div className="flex flex-col gap-1 w-full md:flex-1">
                <Label htmlFor="driver" className="text-sm font-medium text-[#485B6B]">
                  Motorista *
                </Label>
                <Select
                  value={formData.driver}
                  onValueChange={(value) => handleInputChange('driver', value)}
                >
                  <SelectTrigger
                    className={`${baseFieldClasses} ${errors.driver ? 'border-2 border-red-500 bg-red-50' : ''}`}
                    style={consistentHeightStyle}
                  >
                    <SelectValue placeholder="Selecione o motorista" />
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
                {errors.driver && (
                  <span className="text-red-500 text-sm">{errors.driver}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-shrink-0 md:w-[200px]">
                <Label htmlFor="status" className="text-sm font-medium text-[#485B6B]">
                  Status
                </Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => handleInputChange('status', value)}
                >
                  <SelectTrigger className={baseFieldClasses} style={consistentHeightStyle}>
                    <SelectValue placeholder="Status" />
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

            {/* Tipo de Ocorrência */}
            <div className="flex flex-col gap-1">
              <Label htmlFor="incident_type" className="text-sm font-medium text-[#485B6B]">
                Tipo de Ocorrência *
              </Label>
              <Select
                value={formData.incident_type}
                onValueChange={(value) => handleInputChange('incident_type', value)}
              >
                <SelectTrigger
                  className={`${baseFieldClasses} ${errors.incident_type ? 'border-2 border-red-500 bg-red-50' : ''}`}
                  style={consistentHeightStyle}
                >
                  <SelectValue placeholder="Selecione o tipo de ocorrência" />
                </SelectTrigger>
                <SelectContent>
                  {incidentTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.incident_type && (
                <span className="text-red-500 text-sm">{errors.incident_type}</span>
              )}
            </div>

            {/* Campo customizado para "Outros" */}
            {formData.incident_type === 'Outros' && (
              <div className="flex flex-col gap-1">
                <Label htmlFor="custom_incident_type" className="text-sm font-medium text-[#485B6B]">
                  Especifique o tipo *
                </Label>
                <Input
                  id="custom_incident_type"
                  placeholder="Descreva o tipo de ocorrência"
                  maxLength={100}
                  className={`${baseFieldClasses} ${errors.custom_incident_type ? 'border-2 border-red-500 bg-red-50' : ''}`}
                  style={consistentHeightStyle}
                  value={formData.custom_incident_type}
                  onChange={handleChange}
                />
                <div className="text-xs text-gray-500 text-right">
                  {formData.custom_incident_type.length}/100
                </div>
                {errors.custom_incident_type && (
                  <span className="text-red-500 text-sm">{errors.custom_incident_type}</span>
                )}
              </div>
            )}

            {/* CEP e Endereço */}
            <div className="flex flex-col md:flex-row items-start gap-4">
              <div className="flex flex-col gap-1 w-full md:flex-shrink-0 md:w-[140px]">
                <Label htmlFor="cep" className="text-sm font-medium text-[#485B6B]">
                  CEP {loadingCEP && <span className="text-blue-500">(buscando...)</span>}
                </Label>
                <div className="relative">
                  <Input
                    id="cep"
                    placeholder="00000-000"
                    maxLength={9}
                    className={baseFieldClasses}
                    style={consistentHeightStyle}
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
                <Label htmlFor="location" className="text-sm font-medium text-[#485B6B]">
                  Endereço *
                </Label>
                <Input
                  id="location"
                  placeholder="Rua, avenida, travessa..."
                  maxLength={200}
                  className={`${baseFieldClasses} ${errors.location ? 'border-2 border-red-500 bg-red-50' : ''}`}
                  style={consistentHeightStyle}
                  value={formData.location}
                  onChange={handleChange}
                />
                <div className="text-xs text-gray-500 text-right">
                  {formData.location.length}/200
                </div>
                {errors.location && (
                  <span className="text-red-500 text-sm">{errors.location}</span>
                )}
              </div>
            </div>

            {/* Cidade, Número e Estado */}
            <div className="flex flex-col md:flex-row items-start gap-4">
              <div className="flex flex-col gap-1 w-full md:flex-1">
                <Label htmlFor="cidade" className="text-sm font-medium text-[#485B6B]">
                  Cidade
                </Label>
                <Input
                  id="cidade"
                  placeholder="São Paulo"
                  maxLength={100}
                  className={baseFieldClasses}
                  style={consistentHeightStyle}
                  value={formData.cidade}
                  onChange={handleChange}
                />
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-shrink-0 md:w-[100px]">
                <Label htmlFor="number" className="text-sm font-medium text-[#485B6B]">
                  Número
                </Label>
                <Input
                  id="number"
                  placeholder="1234"
                  maxLength={10}
                  className={baseFieldClasses}
                  style={consistentHeightStyle}
                  value={formData.number}
                  onChange={handleChange}
                />
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-shrink-0 md:w-[120px]">
                <Label htmlFor="estado" className="text-sm font-medium text-[#485B6B]">
                  Estado
                </Label>
                <Select 
                  value={formData.estado} 
                  onValueChange={(value) => handleSelectChange('estado', value)}
                >
                  <SelectTrigger
                    id="estado"
                    className={baseFieldClasses}
                    style={consistentHeightStyle}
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

            {/* Data, Hora e Valor */}
            <div className="flex flex-col md:flex-row items-start gap-4">
              <div className="flex flex-col gap-1 w-full md:flex-1">
                <Label htmlFor="date" className="text-sm font-medium text-[#485B6B]">
                  Data *
                </Label>
                <Input
                  id="date"
                  type="date"
                  className={`${baseFieldClasses} ${errors.date ? 'border-2 border-red-500 bg-red-50' : ''}`}
                  style={consistentHeightStyle}
                  value={formData.date}
                  onChange={handleChange}
                />
                {errors.date && (
                  <span className="text-red-500 text-sm">{errors.date}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-1">
                <Label htmlFor="time" className="text-sm font-medium text-[#485B6B]">
                  Hora *
                </Label>
                <Input
                  id="time"
                  type="time"
                  className={`${baseFieldClasses} ${errors.time ? 'border-2 border-red-500 bg-red-50' : ''}`}
                  style={consistentHeightStyle}
                  value={formData.time}
                  onChange={handleChange}
                />
                {errors.time && (
                  <span className="text-red-500 text-sm">{errors.time}</span>
                )}
              </div>
              <div className="flex flex-col gap-1 w-full md:flex-1">
                <Label htmlFor="value" className="text-sm font-medium text-[#485B6B]">
                  Valor (opcional)
                </Label>
                <Input
                  id="value"
                  placeholder="0,00"
                  className={baseFieldClasses}
                  style={consistentHeightStyle}
                  value={formData.value}
                  onChange={handleChange}
                />
                {formData.value && (
                  <div className="text-xs text-green-600 text-right">
                    {formatCurrency(formData.value)}
                  </div>
                )}
              </div>
            </div>

            {/* Descrição */}
            <div className="flex flex-col gap-1">
              <Label htmlFor="description" className="text-sm font-medium text-[#485B6B]">
                Descrição
              </Label>
              <Textarea
                id="description"
                placeholder="Descreva a ocorrência..."
                maxLength={500}
                className={`${baseFieldClasses} resize-none`}
                style={{ minHeight: '120px' }}
                value={formData.description}
                onChange={handleChange}
              />
              <div className="text-xs text-gray-500 text-right">
                {formData.description.length}/500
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
              <Save size={20} />
              {loading ? 'Salvando...' : 'Salvar alterações'}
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
  )
}
