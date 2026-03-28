'use client'

import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Search, Save, X } from 'lucide-react'
import { measurementService, type MeasurementUpdate, type ContractInfo } from '@/lib/medicoes'
import { driverService, vehicleService, type Driver, type Vehicle } from '@/lib/frota'
import { clientService, type Client } from '@/lib/clients'
import { toast } from 'sonner'

interface EditarMedicaoModalProps {
  isOpen: boolean
  onClose: () => void
  medicaoData?: Record<string, unknown>
  onSuccess?: () => void
}

// Helper function to format quantity based on contract type
function formatQuantity(quantity: number | string | null | undefined, unitType?: string): string {
  if (quantity === null || quantity === undefined) {
    // Return contextual messages based on contract type
    switch (unitType) {
      case "TONELADA":
        return "Não definido";
      case "FIXO":
        return "Não definido";
      case "VIAGEM":
        return "Não aplicável";
      default:
        return "Não definido";
    }
  }

  const numericQuantity = Number(quantity);
  const formattedQuantity = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericQuantity);

  switch (unitType) {
    case "TONELADA":
      return `${formattedQuantity} t`;
    case "FIXO":
      return `${formattedQuantity} km`;
    case "VIAGEM":
      return formattedQuantity;
    default:
      return formattedQuantity;
  }
}

export default function EditarMedicaoModal({ isOpen, onClose, medicaoData, onSuccess }: EditarMedicaoModalProps) {
  const [formData, setFormData] = useState({
    contrato: '',
    cliente: '',
    hora: '',
    ticket: '',
    pesoLiquido: '',
    disposicaoFinal: '',
    aliquota: '',
    ir: '',
    iss: '',
    valorPagar: '',
    motorista: '',
    placa: '',
    kmInicial: '',
    kmFinal: '',
    custoViagem: '',
    observations: ''
  })

  const [loading, setLoading] = useState(false)
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loadingData, setLoadingData] = useState(false)
  const [contractInfo, setContractInfo] = useState<ContractInfo | null>(null)
  const [loadingContract, setLoadingContract] = useState(false)
  const [weightWarning, setWeightWarning] = useState<string | null>(null)

  // Load API data when modal opens
  useEffect(() => {
    if (isOpen) {
      loadApiData()
    }
  }, [isOpen])

  const loadApiData = async () => {
    try {
      setLoadingData(true)
      const [driversData, vehiclesData, clientsData] = await Promise.all([
        driverService.getDrivers({ status: 'Ativo', limit: 100 }),
        vehicleService.getVehicles({ limit: 100 }),
        clientService.getClients({ limit: 100 })
      ])
      setDrivers(driversData)
      setVehicles(vehiclesData)
      setClients(clientsData)
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
      toast.error('Erro ao carregar dados do sistema')
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    if (medicaoData && clients.length > 0) {
      console.log('Dados recebidos no modal:', medicaoData)
      
      // Find matching client by name
      const matchingClient = clients.find(client => 
        client.razao_social === medicaoData.client || 
        client.razao_social?.includes(medicaoData.client as string) ||
        (medicaoData.client as string)?.includes(client.razao_social || '')
      );
      
      // Find matching driver by name
      const matchingDriver = drivers.find(driver => 
        driver.nome === medicaoData.driver
      );
      
      // Find matching vehicle by plate
      const matchingVehicle = vehicles.find(vehicle => 
        vehicle.placa === medicaoData.plate
      );
      
      setFormData({
        contrato: (medicaoData.contractDate as string) || '',
        cliente: matchingClient?.razao_social || (medicaoData.client as string) || '',
        hora: (medicaoData.time as string) || '',
        ticket: (medicaoData.ticket as string) || '',
        pesoLiquido: ((medicaoData.netWeight as string) || '').toString().replace(' ton', ''),
        disposicaoFinal: (medicaoData.finalDisp as string) || '',
        aliquota: ((medicaoData.aliquot as string) || '').toString().replace('%', ''),
        ir: ((medicaoData.ir as string) || '').toString().replace(/[^0-9.,]/g, '').replace(',', '.'),
        iss: ((medicaoData.iss as string) || '').toString().replace(/[^0-9.,]/g, '').replace(',', '.'),
        valorPagar: ((medicaoData.amountToPay as string) || '').toString().replace(/[^0-9.,]/g, '').replace(',', '.'),
        motorista: matchingDriver?.nome || (medicaoData.driver as string) || '',
        placa: matchingVehicle?.placa || (medicaoData.plate as string) || '',
        kmInicial: (medicaoData.km_inicial as string) || '',
        kmFinal: (medicaoData.km_final as string) || '',
        custoViagem: medicaoData.custoViagem ? String(medicaoData.custoViagem) : '',
        observations: (medicaoData.observations as string) || ''
      })

      // Load contract info if contract_id exists
      console.log('📋 DEBUG - medicaoData.contract_id:', medicaoData.contract_id)
      if (medicaoData.contract_id) {
        console.log('📋 DEBUG - Calling loadContractInfo with ID:', Number(medicaoData.contract_id))
        loadContractInfo(Number(medicaoData.contract_id))
      } else {
        console.log('📋 DEBUG - No contract_id found, skipping loadContractInfo')
      }
    }
  }, [medicaoData, clients, drivers, vehicles])

  const loadContractInfo = async (contractId: number) => {
    try {
      setLoadingContract(true)
      const info = await measurementService.getContractInfo(contractId)
      console.log('🔍 DEBUG - Contract Info received:', info)
      console.log('🔍 DEBUG - progressPercentage:', info.progressPercentage)
      console.log('🔍 DEBUG - totalQuantity:', info.totalQuantity)
      console.log('🔍 DEBUG - consumedQuantity:', info.consumedQuantity)
      console.log('🔍 DEBUG - remainingQuantity:', info.remainingQuantity)
      setContractInfo(info)
    } catch (error) {
      console.error('Erro ao carregar informações do contrato:', error)
      // Don't show error toast, just fail silently
    } finally {
      setLoadingContract(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSave = async () => {
    try {
      setLoading(true)
      
      if (!medicaoData?.id) {
        toast.error('ID da medição não encontrado')
        return
      }

      // Helper function to parse numeric values in Brazilian format
      // Handles: 39.960 → 39.96, 39,960 → 39.96, 1.234,56 → 1234.56
      const parseNumericBR = (value: string | number): number | undefined => {
        if (typeof value === 'number') return value;
        if (!value) return undefined;

        let cleaned = String(value).replace(/[R$%\s]/g, '').trim();
        if (!cleaned) return undefined;

        const hasComma = cleaned.includes(',');
        const hasDot = cleaned.includes('.');

        if (hasComma && hasDot) {
          // Formato BR completo: 1.234,56 → ponto é milhar, vírgula é decimal
          cleaned = cleaned.replace(/\./g, '').replace(',', '.');
        } else if (hasComma) {
          // Só vírgula: 39,96 → vírgula é decimal
          cleaned = cleaned.replace(',', '.');
        } else if (hasDot) {
          // Só ponto: verificar se é milhar ou decimal
          const parts = cleaned.split('.');
          // Se tem 4+ dígitos antes do ponto E exatamente 3 depois, é milhar
          if (parts.length === 2 && parts[0].length >= 4 && parts[1].length === 3) {
            cleaned = cleaned.replace(/\./g, '');
          }
          // Caso contrário, mantém ponto como decimal
        }

        const parsed = parseFloat(cleaned);
        return isNaN(parsed) ? undefined : parsed;
      };

      const updateData: MeasurementUpdate = {
        client: formData.cliente,
        contract_date: formData.contrato,
        time: formData.hora,
        ticket: formData.ticket,
        net_weight: parseNumericBR(formData.pesoLiquido),
        final_disposition: formData.disposicaoFinal,
        amount_to_pay: formData.valorPagar,
        aliquot: formData.aliquota,
        iss: formData.iss,
        ir: formData.ir,
        driver: formData.motorista,
        plate: formData.placa,
        km_inicial: formData.kmInicial ? parseFloat(formData.kmInicial) : undefined,
        km_final: formData.kmFinal ? parseFloat(formData.kmFinal) : undefined,
        custoViagem: parseNumericBR(formData.custoViagem),
        observations: formData.observations
      }

      await measurementService.updateMeasurement(Number(medicaoData.id), updateData)
      toast.success('Medição atualizada com sucesso!')
      
      onSuccess?.()
      onClose()
    } catch (error) {
      console.error('Erro ao atualizar medição:', error)
      toast.error('Erro ao atualizar medição')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
              <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] p-0 bg-white rounded-2xl overflow-y-auto scrollbar-hide">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-semibold text-[#333333]">
                Editar Medição
              </DialogTitle>
              <DialogDescription className="text-sm text-gray-600 mt-1">
                Edite os dados da medição selecionada
              </DialogDescription>
            </div>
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
          {/* Contract Information Box */}
          {contractInfo && !loadingContract && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-blue-800 mb-3">
                Informações do Contrato
              </h3>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="flex justify-between text-xs text-blue-600 mb-1">
                  <span>Progresso</span>
                  <span>{contractInfo.progressPercentage || 0}%</span>
                </div>
                <div className="w-full bg-blue-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${contractInfo.progressPercentage || 0}%`,
                    }}
                  ></div>
                </div>
              </div>

              {/* Main highlight: Available quantity */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                <span className="text-green-700 font-medium text-xs">
                  Quantidade Disponível:
                </span>
                <p className="text-green-800 font-bold text-lg">
                  {formatQuantity(contractInfo.remainingQuantity, contractInfo.contractType)}
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-blue-600 font-medium">
                    Total do Contrato:
                  </span>
                  <p className="text-blue-800 font-semibold">
                    {formatQuantity(contractInfo.totalQuantity, contractInfo.contractType)}
                  </p>
                </div>
                <div>
                  <span className="text-blue-600 font-medium">Consumido:</span>
                  <p className="text-blue-800 font-semibold">
                    {formatQuantity(contractInfo.consumedQuantity, contractInfo.contractType)}
                  </p>
                </div>
                <div>
                  <span className="text-blue-600 font-medium">Status:</span>
                  <p className="text-blue-800 font-semibold">
                    {contractInfo.status}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Informações do Contrato e Cliente */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333333]">
                Contrato
              </Label>
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Pesquise aqui dados do contrato (Ex: Número)"
                  value={formData.contrato}
                  onChange={(e) => handleInputChange('contrato', e.target.value)}
                  className="pl-10 pr-3 h-10 rounded-lg border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333333]">
                Cliente
              </Label>
              <Select value={formData.cliente} onValueChange={(value) => handleInputChange('cliente', value)}>
                <SelectTrigger className="h-10 rounded-lg border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]">
                  <SelectValue placeholder="Selecione um cliente" />
                </SelectTrigger>
                <SelectContent>
                  {loadingData ? (
                    <SelectItem value="loading" disabled>Carregando clientes...</SelectItem>
                  ) : clients.length === 0 ? (
                    <SelectItem value="no-clients" disabled>Nenhum cliente encontrado</SelectItem>
                  ) : (
                    clients.map((client) => (
                      <SelectItem key={client.id} value={client.razao_social || `Cliente ${client.id}`}>
                        {client.razao_social || `Cliente ${client.id}`}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Detalhes da Medição */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-gray-600 uppercase">
                  Hora
                </Label>
                <Input
                  type="time"
                  value={formData.hora}
                  onChange={(e) => handleInputChange('hora', e.target.value)}
                  className="h-8 px-3 py-1 text-sm rounded border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                />
              </div>
              
              <div className="space-y-1">
                <Label className="text-xs font-medium text-gray-600 uppercase">
                  Ticket
                </Label>
                <Input
                  type="text"
                  placeholder="Número do ticket"
                  value={formData.ticket}
                  onChange={(e) => handleInputChange('ticket', e.target.value)}
                  className="h-8 px-3 py-1 text-sm rounded border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                />
              </div>
              
              <div className="space-y-1">
                <Label className="text-xs font-medium text-gray-600 uppercase">
                  Peso Líquido (Ton.)
                </Label>
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex: 39,96"
                  value={formData.pesoLiquido}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Permitir apenas números, vírgula e ponto
                    const sanitized = value.replace(/[^0-9.,]/g, '');
                    handleInputChange('pesoLiquido', sanitized);

                    // Verificar se o valor parece estar em kg ao invés de toneladas
                    let cleaned = sanitized.replace(/[R$%\s]/g, '').trim();
                    if (cleaned.includes(',') && cleaned.includes('.')) {
                      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
                    } else if (cleaned.includes(',')) {
                      cleaned = cleaned.replace(',', '.');
                    }
                    const numericValue = parseFloat(cleaned) || 0;

                    if (!isNaN(numericValue) && numericValue > 100) {
                      setWeightWarning(`Você digitou ${numericValue}. Tem certeza que não é em kg? Se for, divida por 1000 (ex: ${(numericValue / 1000).toFixed(3)} ton)`);
                    } else {
                      setWeightWarning(null);
                    }
                  }}
                  className={`h-8 px-3 py-1 text-sm rounded border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B] ${weightWarning ? 'ring-2 ring-orange-400' : ''}`}
                />
                {weightWarning && (
                  <p className="text-xs text-orange-600 mt-1 bg-orange-50 p-2 rounded">
                    ⚠️ {weightWarning}
                  </p>
                )}
              </div>
              
              <div className="space-y-1">
                <Label className="text-xs font-medium text-gray-600 uppercase">
                  Disposição Final
                </Label>
                <Input
                  type="text"
                  placeholder="Disposição final"
                  value={formData.disposicaoFinal}
                  onChange={(e) => handleInputChange('disposicaoFinal', e.target.value)}
                  className="h-8 px-3 py-1 text-sm rounded border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                />
              </div>
              
              <div className="space-y-1">
                <Label className="text-xs font-medium text-gray-600 uppercase">
                  Alíquota (%)
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.aliquota}
                  onChange={(e) => handleInputChange('aliquota', e.target.value)}
                  className="h-8 px-3 py-1 text-sm rounded border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                />
              </div>
              
              <div className="space-y-1">
                <Label className="text-xs font-medium text-gray-600 uppercase">
                  IR (Ton)
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.ir}
                  onChange={(e) => handleInputChange('ir', e.target.value)}
                  className="h-8 px-3 py-1 text-sm rounded border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                />
              </div>
              
              <div className="space-y-1">
                <Label className="text-xs font-medium text-gray-600 uppercase">
                  ISS (Ton)
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.iss}
                  onChange={(e) => handleInputChange('iss', e.target.value)}
                  className="h-8 px-3 py-1 text-sm rounded border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                />
              </div>
            </div>
          </div>

          {/* Peso Total */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333333]">
              Peso Total (Ton)
            </Label>
            <Input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={formData.valorPagar}
              onChange={(e) => handleInputChange('valorPagar', e.target.value)}
              className="h-12 px-4 py-2 text-lg font-semibold text-gray-700 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-gray-400 focus:ring-1 focus:ring-gray-400"
            />
          </div>

          {/* Informações do Motorista e Veículo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333333]">
                Motorista
              </Label>
              <Select value={formData.motorista} onValueChange={(value) => handleInputChange('motorista', value)}>
                <SelectTrigger className="h-10 rounded-lg border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]">
                  <SelectValue placeholder="Selecione um motorista" />
                </SelectTrigger>
                <SelectContent>
                  {loadingData ? (
                    <SelectItem value="loading" disabled>Carregando motoristas...</SelectItem>
                  ) : drivers.length === 0 ? (
                    <SelectItem value="no-drivers" disabled>Nenhum motorista encontrado</SelectItem>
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
            
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333333]">
                Placa
              </Label>
              <Select value={formData.placa} onValueChange={(value) => handleInputChange('placa', value)}>
                <SelectTrigger className="h-10 rounded-lg border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]">
                  <SelectValue placeholder="Selecione uma placa" />
                </SelectTrigger>
                <SelectContent>
                  {loadingData ? (
                    <SelectItem value="loading" disabled>Carregando veículos...</SelectItem>
                  ) : vehicles.length === 0 ? (
                    <SelectItem value="no-vehicles" disabled>Nenhum veículo encontrado</SelectItem>
                  ) : (
                    vehicles.map((vehicle) => (
                      <SelectItem key={vehicle.id} value={vehicle.placa}>
                        {vehicle.placa} - {vehicle.modelo}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Kilometragem e Custo */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#485B6B] uppercase tracking-wide">
              TRANSPORTE
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#333333]">
                  Kilometragem
                </Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Inicial"
                    value={formData.kmInicial}
                    onChange={(e) => handleInputChange('kmInicial', e.target.value)}
                    className="h-10 rounded-lg border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                  />
                  <Input
                    type="number"
                    placeholder="Final"
                    value={formData.kmFinal}
                    onChange={(e) => handleInputChange('kmFinal', e.target.value)}
                    className="h-10 rounded-lg border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#333333]">
                  Custo da Viagem (R$)
                </Label>
                <Input
                  type="text"
                  placeholder="R$ 0,00"
                  value={formData.custoViagem}
                  onChange={(e) => handleInputChange('custoViagem', e.target.value)}
                  className="h-10 rounded-lg border border-gray-200 focus:border-[#485B6B] focus:ring-1 focus:ring-[#485B6B]"
                />
              </div>
            </div>
          </div>

          {/* Observações */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333333]">
              Observações
            </Label>
            <Input
              type="text"
              placeholder="Observações adicionais"
              value={formData.observations}
              onChange={(e) => handleInputChange('observations', e.target.value)}
              className="w-full"
            />
          </div>

          {/* Botões de Ação */}
          <div className="flex items-center gap-3 pt-4">
            <Button
              onClick={handleSave}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Salvando...' : 'Salvar dados'}
            </Button>
            <Button
              variant="ghost"
              onClick={handleCancel}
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