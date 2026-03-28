"use client"
import { Plus, X, ChevronDown, Save } from "lucide-react"
import { useState, useEffect } from "react"
import { toast } from "sonner"
import api, { financeiroService, userService } from "@/lib/api"

interface NovaContaFormProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  accountType?: "pagar" | "receber"
  account?: Account // Para edição
}

interface Account {
  id: number
  transaction_type: string
  responsible: string
  value: string
  due_date: string
  provider: string
  account_type: string
  status: string
  description?: string
  payment_method?: string
  reference_number?: string
  created_at: string
  updated_at?: string
  paid_at?: string
}

interface FormData {
  tipoConta: string
  data: string
  observacoes: string
  fornecedor: string
  responsavel: string
  categoria: string
  centroCusto: string
  vencimento: string
  contaCartao: string
  parcelamento: string
  pagamentoRealizado: boolean
  dataPagamento: string
  contaPagamento: string
  juros: string
  multa: string
  desconto: string
  valorPago: string
  valor: string
}

interface Fornecedor {
  id: number
  razao_social: string
  documento: string
  categoria?: string
  email?: string
  telefone?: string
}

interface User {
  id: number
  name: string
  email: string
}

interface PaymentMethod {
  id: number
  name: string
  description?: string
  is_active: boolean
}

export default function NovaContaForm({ isOpen, onClose, onSuccess, accountType, account }: NovaContaFormProps) {
  const isEditing = !!account;
  
  const [formData, setFormData] = useState<FormData>({
    tipoConta: accountType === "pagar" ? "Conta a Pagar" : accountType === "receber" ? "Conta a Receber" : "",
    data: new Date().toISOString().split('T')[0],
    observacoes: "",
    fornecedor: "",
    responsavel: "",
    categoria: "",
    centroCusto: "",
    vencimento: new Date().toISOString().split('T')[0],
    contaCartao: "",
    parcelamento: "",
    pagamentoRealizado: false,
    dataPagamento: new Date().toISOString().split('T')[0],
    contaPagamento: "",
    juros: "R$ 0,00",
    multa: "R$ 0,00",
    desconto: "R$ 0,00",
    valorPago: "R$ 0,00",
    valor: "R$ 0,00",
  })

  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [loadingProviders, setLoadingProviders] = useState(false)
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false)
  const [attachments, setAttachments] = useState<File[]>([])
  const [categories, setCategories] = useState<{ id: number; name: string; description?: string; color?: string; is_active: boolean }[]>([])
  const [costCenters, setCostCenters] = useState<{ id: number; name: string; description?: string; is_active: boolean }[]>([])
  const [loadingCategories, setLoadingCategories] = useState(false)
  const [loadingCostCenters, setLoadingCostCenters] = useState(false)

  // Carregar dados da conta quando estiver editando
  useEffect(() => {
    if (account && isOpen) {
      try {
        setFormData({
          tipoConta: account.transaction_type,
          data: new Date(account.created_at).toISOString().split('T')[0],
          observacoes: account.description || "",
          fornecedor: account.provider,
          responsavel: account.responsible,
          categoria: "",
          centroCusto: "",
          vencimento: new Date(account.due_date).toISOString().split('T')[0],
          contaCartao: account.payment_method || "",
          parcelamento: "",
          pagamentoRealizado: account.status === "Pago",
          dataPagamento: account.paid_at ? new Date(account.paid_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          contaPagamento: "",
          juros: "R$ 0,00",
          multa: "R$ 0,00",
          desconto: "R$ 0,00",
          valorPago: account.status === "Pago" ? account.value : "R$ 0,00",
          valor: account.value,
        })
      } catch (error) {
        console.error('Erro ao carregar dados da conta:', error)
        toast.error('Erro ao carregar dados da conta')
      }
    }
  }, [account, isOpen])

  // Carregar fornecedores
  useEffect(() => {
    const loadFornecedores = async () => {
      setLoadingProviders(true)
      try {
        const response = await api.get('/api/v1/suppliers')
        const data = response.data?.data ?? response.data
        setFornecedores(data)
      } catch (error) {
        console.error('Erro ao carregar fornecedores:', error)
        toast.error('Erro ao carregar fornecedores')
      } finally {
        setLoadingProviders(false)
      }
    }

    if (isOpen) {
      loadFornecedores()
    }
  }, [isOpen])

  // Carregar usuários
  useEffect(() => {
    const loadUsers = async () => {
      setLoadingUsers(true)
      try {
        const data = await userService.getUsers()
        setUsers(data)
      } catch (error) {
        console.error('Erro ao carregar usuários:', error)
        toast.error('Erro ao carregar usuários')
      } finally {
        setLoadingUsers(false)
      }
    }

    if (isOpen) {
      loadUsers()
    }
  }, [isOpen])

  // Carregar métodos de pagamento
  useEffect(() => {
    const loadPaymentMethods = async () => {
      setLoadingPaymentMethods(true)
      try {
        const data = await financeiroService.getPaymentMethods()
        setPaymentMethods(data.filter((pm: PaymentMethod) => pm.is_active))
      } catch (error) {
        console.error('Erro ao carregar métodos de pagamento:', error)
        toast.error('Erro ao carregar métodos de pagamento')
      } finally {
        setLoadingPaymentMethods(false)
      }
    }

    if (isOpen) {
      loadPaymentMethods()
    }
  }, [isOpen])

  // Carregar categorias
  useEffect(() => {
    const loadCategories = async () => {
      setLoadingCategories(true)
      try {
        const data = await financeiroService.getCategories()
        setCategories(data)
      } catch (error) {
        console.error('Erro ao carregar categorias:', error)
        toast.error('Erro ao carregar categorias')
      } finally {
        setLoadingCategories(false)
      }
    }

    if (isOpen) {
      loadCategories()
    }
  }, [isOpen])

  // Carregar centros de custo
  useEffect(() => {
    const loadCostCenters = async () => {
      setLoadingCostCenters(true)
      try {
        const data = await financeiroService.getCostCenters()
        setCostCenters(data)
      } catch (error) {
        console.error('Erro ao carregar centros de custo:', error)
        toast.error('Erro ao carregar centros de custo')
      } finally {
        setLoadingCostCenters(false)
      }
    }

    if (isOpen) {
      loadCostCenters()
    }
  }, [isOpen])

  const updateFormData = (field: keyof FormData, value: string | boolean) => {
    setFormData((prev) => {
      const newData = { ...prev, [field]: value }
      
      // Reset payment fields when pagamentoRealizado is turned off
      if (field === 'pagamentoRealizado' && value === false) {
        newData.dataPagamento = new Date().toISOString().split('T')[0]
        newData.contaPagamento = ''
        newData.juros = 'R$ 0,00'
        newData.multa = 'R$ 0,00'
        newData.desconto = 'R$ 0,00'
        newData.valorPago = 'R$ 0,00'
      }
      
      // Auto-calculate valorPago when other values change
      if (field === 'valor' || field === 'juros' || field === 'multa' || field === 'desconto') {
        if (newData.pagamentoRealizado) {
          const parseValue = (str: string) => {
            const num = parseFloat(str.replace(/[R$\s,]/g, '').replace('.', '')) / 100
            return isNaN(num) ? 0 : num
          }
          
          const valor = parseValue(newData.valor)
          const juros = parseValue(newData.juros)
          const multa = parseValue(newData.multa)
          const desconto = parseValue(newData.desconto)
          
          const total = valor + juros + multa - desconto
          newData.valorPago = formatCurrency(String(total * 100))
        }
      }
      
      return newData
    })
  }

  const toggleDropdown = (dropdownName: string) => {
    setOpenDropdown(openDropdown === dropdownName ? null : dropdownName)
  }

  const selectOption = (field: keyof FormData, value: string) => {
    updateFormData(field, value)
    setOpenDropdown(null)
  }

  const formatCurrency = (value: string) => {
    const numbers = value.replace(/\D/g, "")
    const amount = Number.parseFloat(numbers) / 100
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(amount)
  }



  const handleCurrencyChange = (field: keyof FormData, value: string) => {
    const formatted = formatCurrency(value)
    updateFormData(field, formatted)
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files) {
      const newFiles = Array.from(files)
      
      // Validate files
      const maxSize = 10 * 1024 * 1024 // 10MB
      const allowedTypes = [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'application/pdf', 'text/plain', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ]
      
      const validFiles = newFiles.filter(file => {
        if (file.size > maxSize) {
          toast.error(`Arquivo ${file.name} é muito grande (máximo 10MB)`)
          return false
        }
        if (!allowedTypes.includes(file.type)) {
          toast.error(`Tipo de arquivo ${file.name} não permitido`)
          return false
        }
        return true
      })
      
      setAttachments(prev => [...prev, ...validFiles])
    }
    // Reset input
    event.target.value = ''
  }

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  const uploadAttachments = async (accountId: number) => {
    if (attachments.length === 0) return

    setLoading(true) // Use setLoading for overall form loading
    try {
      for (const file of attachments) {
        const formData = new FormData()
        formData.append('file', file)
        
        await api.post(`/api/v1/financeiro/contas/${accountId}/attachments`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
      }
      toast.success(`${attachments.length} arquivo(s) anexado(s) com sucesso!`)
      setAttachments([])
    } catch (error) {
      console.error('Erro ao fazer upload dos anexos:', error)
      toast.error('Erro ao fazer upload dos anexos')
    } finally {
      setLoading(false) // Use setLoading for overall form loading
    }
  }

  const validateForm = () => {
    if (!formData.tipoConta) {
      toast.error('Selecione o tipo de conta')
      return false
    }
    if (!formData.fornecedor.trim()) {
      toast.error('Selecione um fornecedor')
      return false
    }
    if (!formData.responsavel.trim()) {
      toast.error('Selecione um responsável')
      return false
    }
    if (!formData.valor || formData.valor === "R$ 0,00" || formData.valor.trim() === "") {
      toast.error('Informe o valor')
      return false
    }
    if (!formData.vencimento) {
      toast.error('Informe a data de vencimento')
      return false
    }
    
    // Validate date format
    try {
      const dueDate = new Date(formData.vencimento)
      if (isNaN(dueDate.getTime())) {
        toast.error('Data de vencimento inválida')
        return false
      }
      
      // Check if due date is not in the past (for new accounts)
      if (!isEditing) {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        if (dueDate < today) {
          toast.error('Data de vencimento não pode ser anterior a hoje')
          return false
        }
      }
    } catch {
      toast.error('Data de vencimento inválida')
      return false
    }
    
    // Validate payment fields if payment is marked as done
    if (formData.pagamentoRealizado) {
      if (!formData.dataPagamento) {
        toast.error('Informe a data do pagamento')
        return false
      }
      
      try {
        const paymentDate = new Date(formData.dataPagamento)
        const today = new Date()
        if (paymentDate > today) {
          toast.error('Data de pagamento não pode ser futura')
          return false
        }
      } catch {
        toast.error('Data de pagamento inválida')
        return false
      }
    }
    
    return true
  }

  const handleSubmit = async () => {
    if (!validateForm()) return

    setLoading(true)
    try {
      // Convert date strings to ISO format
      const dueDate = new Date(formData.vencimento + 'T00:00:00')
      
      // Convert currency string to decimal
      const convertCurrencyToDecimal = (currencyStr: string) => {
        return parseFloat(currencyStr.replace(/[R$\s,]/g, '').replace('.', '')) / 100
      }

      const accountData = {
        transaction_type: formData.tipoConta,
        responsible: formData.responsavel,
        value: convertCurrencyToDecimal(formData.valor),
        due_date: dueDate.toISOString(),
        provider: formData.fornecedor,
        account_type: formData.tipoConta === "Conta a Pagar" ? "pagar" : "receber",
        description: formData.observacoes || null,
        payment_method: formData.contaCartao || null,
        reference_number: "",
        category: formData.categoria || null,
        cost_center: formData.centroCusto || null,
        installments: formData.parcelamento || null,
        ...(formData.pagamentoRealizado && {
          payment_date: new Date(formData.dataPagamento + 'T00:00:00').toISOString(),
          payment_account: formData.contaPagamento || null,
          interest: convertCurrencyToDecimal(formData.juros),
          fine: convertCurrencyToDecimal(formData.multa),
          discount: convertCurrencyToDecimal(formData.desconto),
          amount_paid: convertCurrencyToDecimal(formData.valorPago)
        })
      }

      let accountId: number
      
      if (isEditing && account) {
        // Atualizar conta existente
        await api.put(`/api/v1/financeiro/contas/${account.id}`, accountData)
        accountId = account.id
        toast.success('Conta atualizada com sucesso!')
      } else {
        // Criar nova conta
        const response = await api.post('/api/v1/financeiro/contas', accountData)
        accountId = response.data.id
        toast.success('Conta criada com sucesso!')
      }
      
      // Upload attachments if any
      if (attachments.length > 0) {
        await uploadAttachments(accountId)
      }
      
      onSuccess?.()
      onClose()
    } catch (error: unknown) {
      console.error('Erro ao salvar conta:', error)
      const err = error as { response?: { data?: { detail?: string | { msg: string }[] } } }
      let errorMessage = 'Erro ao salvar conta'
      
      if (err?.response?.data?.detail) {
        if (typeof err.response.data.detail === 'string') {
          errorMessage = err.response.data.detail
        } else if (Array.isArray(err.response.data.detail)) {
          errorMessage = err.response.data.detail.map(e => e.msg).join(', ')
        }
      }
      
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const DropdownComponent = ({
    field,
    placeholder,
    options,
    label,
    loading = false,
  }: {
    field: keyof FormData
    placeholder: string
    options: string[]
    label: string
    loading?: boolean
  }) => (
    <div className="flex flex-col items-start gap-2 sm:gap-4 flex-1">
      <div className="flex flex-col justify-center items-start gap-1 w-full">
        <div className="flex items-center gap-1 w-full h-[21px]">
          <label className="font-medium text-sm leading-[21px] text-[#485B6B] flex-1">{label}</label>
        </div>
        <div className="relative w-full">
          <button
            type="button"
            onClick={() => toggleDropdown(field)}
            disabled={loading}
            className="flex justify-between items-center p-3 sm:p-4 gap-2 sm:gap-4 w-full h-12 sm:h-14 bg-[#E8ECEF] border-[1.5px] border-[#5E5B5B] rounded-xl sm:rounded-2xl hover:bg-[#dde1e4] transition-colors disabled:opacity-50"
          >
            <span className="font-normal text-sm sm:text-base leading-6 text-[#5E5B5B]">
              {loading ? "Carregando..." : formData[field] || placeholder}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#5E5B5B] transition-transform ${openDropdown === field ? "rotate-180" : ""}`}
            />
          </button>
          {openDropdown === field && !loading && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#E8ECEF] rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
              {options.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => selectOption(field, option)}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 text-left hover:bg-[#E8ECEF] font-normal text-sm sm:text-base leading-6 text-[#333333] border-b border-[#E8ECEF] last:border-b-0"
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4 lg:p-5">
      <div
        className="bg-white rounded-[16px] sm:rounded-[24px] lg:rounded-[32px] w-full max-w-[95vw] lg:max-w-[1323px] max-h-[95vh] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400"
        style={{ fontFamily: "Poppins, sans-serif" }}
      >
        {/* Modal Content */}
        <div className="flex flex-col items-start p-4 sm:p-5 lg:p-6 gap-3 sm:gap-4 min-h-[500px] lg:min-h-[769px]">
          {/* Header */}
          <div className="flex flex-col items-start gap-4 w-full">
            <div className="flex justify-between items-center w-full h-9">
              <h2 className="font-medium text-lg sm:text-xl lg:text-2xl leading-9 text-black m-0">
                {isEditing ? "Editar conta" : "Nova conta"}
              </h2>
              <button
                className="w-6 h-6 flex items-center justify-center text-[#5E5B5B] hover:text-gray-700"
                onClick={onClose}
                disabled={loading}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tipo de conta dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown("tipoConta")}
                disabled={loading}
                className="flex justify-center items-center p-3 sm:p-4 gap-2 sm:gap-4 w-full sm:w-[174px] h-12 sm:h-14 bg-[#E8ECEF] border-[1.5px] border-[#5E5B5B] rounded-xl sm:rounded-2xl hover:bg-[#dde1e4] transition-colors disabled:opacity-50"
              >
                <span className="font-normal text-base leading-6 text-[#5E5B5B]">
                  {formData.tipoConta || "Tipo de conta"}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#5E5B5B] transition-transform ${openDropdown === "tipoConta" ? "rotate-180" : ""}`}
                />
              </button>
              {openDropdown === "tipoConta" && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#E8ECEF] rounded-lg shadow-lg z-10">
                  {["Conta a Pagar", "Conta a Receber", "Transferência"].map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => selectOption("tipoConta", option)}
                      className="w-full px-4 py-3 text-left hover:bg-[#E8ECEF] font-normal text-base leading-6 text-[#333333] border-b border-[#E8ECEF] last:border-b-0"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Main Content */}
          <div className="flex flex-col lg:flex-row items-start gap-4 w-full">
            {/* Left Section */}
            <div className="flex flex-col items-start gap-4 w-full lg:w-[805px]">
              {/* Dados Section */}
              <div className="flex flex-col items-start gap-4 w-full">
                <h3 className="font-semibold text-base leading-6 text-[#1B2228]">Dados</h3>

                {/* Date and Observations Row */}
                <div className="flex flex-col sm:flex-row items-start gap-4 w-full">
                  {/* Date Input */}
                  <div className="flex flex-col items-start gap-1 w-full sm:w-[158px]">
                    <div className="flex justify-end items-start gap-1 w-[35px] h-[21px]">
                      <label className="font-medium text-sm leading-[21px] text-[#485B6B]">Data</label>
                    </div>
                    <div className="relative">
                      <input
                        type="date"
                        value={formData.data}
                        onChange={(e) => updateFormData("data", e.target.value)}
                        disabled={loading}
                        className="flex justify-center items-center p-3 gap-3 w-full sm:w-[158px] h-12 border-[1.5px] border-[#E8ECEF] rounded-xl sm:rounded-2xl font-normal text-base leading-6 text-[#333333] bg-white focus:outline-none focus:border-[#5E5B5B] disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {/* Observations */}
                  <div className="flex flex-col items-start gap-1 flex-1">
                    <div className="flex items-center gap-1 w-full h-[21px]">
                      <label className="font-medium text-sm leading-[21px] text-[#485B6B] flex-1">Observações</label>
                    </div>
                    <textarea
                      placeholder="Assunto..."
                      value={formData.observacoes}
                      onChange={(e) => updateFormData("observacoes", e.target.value)}
                      disabled={loading}
                      className="flex items-start p-3 gap-2.5 w-full h-12 bg-[#E8ECEF] rounded-lg font-normal text-base leading-6 text-[#333333] placeholder-[#5E5B5B] resize-none focus:outline-none focus:bg-[#dde1e4] disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* 2x2 Grid for dropdowns */}
                <div className="flex flex-col sm:flex-row items-start gap-4 w-full">
                  <DropdownComponent
                    field="fornecedor"
                    placeholder="Selecione"
                    label="Fornecedor"
                    options={fornecedores.map(f => f.razao_social)}
                    loading={loadingProviders}
                  />
                  <DropdownComponent
                    field="responsavel"
                    placeholder="Selecione"
                    label="Responsável"
                    options={users.map(u => u.name)}
                    loading={loadingUsers}
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-start gap-4 w-full">
                  <DropdownComponent
                    field="categoria"
                    placeholder="Selecione"
                    label="Categoria"
                    options={categories.map(c => c.name)}
                    loading={loadingCategories}
                  />
                  <DropdownComponent
                    field="centroCusto"
                    placeholder="Selecione"
                    label="Centro de custo"
                    options={costCenters.map(cc => cc.name)}
                    loading={loadingCostCenters}
                  />
                </div>

                {/* Valor */}
                <div className="flex items-start gap-4 w-full">
                  <div className="flex flex-col items-start gap-1 w-full sm:w-[158px]">
                    <div className="flex justify-end items-start gap-1 w-[35px] h-[21px]">
                      <label className="font-medium text-sm leading-[21px] text-[#485B6B]">Valor</label>
                    </div>
                    <input
                      type="text"
                      value={formData.valor}
                      onChange={(e) => handleCurrencyChange("valor", e.target.value)}
                      disabled={loading}
                      placeholder="R$ 0,00"
                      className="flex justify-center items-center p-3 gap-3 w-full sm:w-[158px] h-12 border-[1.5px] border-[#E8ECEF] rounded-xl sm:rounded-2xl font-normal text-base leading-6 text-[#333333] bg-white focus:outline-none focus:border-[#5E5B5B] disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="w-full h-px bg-[#E8ECEF]"></div>

              {/* Condição de Pagamento Section */}
              <div className="flex flex-col items-start gap-4 w-full">
                <h3 className="font-semibold text-base leading-6 text-[#1B2228]">Condição de Pagamento</h3>

                <div className="flex flex-col items-start gap-2 w-full">
                                    {/* Vencimento */}
                  <div className="flex flex-col justify-center items-start gap-4 w-full sm:w-[158px]">
                    <div className="flex flex-col items-start gap-1 w-full sm:w-[158px]">
                      <div className="flex justify-end items-start gap-1 w-[86px] h-[21px]">
                        <label className="font-medium text-sm leading-[21px] text-[#485B6B]">Vencimento</label>
                      </div>
                      <input
                        type="date"
                        value={formData.vencimento}
                        onChange={(e) => updateFormData("vencimento", e.target.value)}
                        disabled={loading}
                        className="flex justify-center items-center p-3 gap-3 w-full sm:w-[158px] h-12 border-[1.5px] border-[#E8ECEF] rounded-xl sm:rounded-2xl font-normal text-base leading-6 text-[#333333] bg-white focus:outline-none focus:border-[#5E5B5B] disabled:opacity-50"
                      />
              </div>
            </div>

                  {/* Conta/Cartão and Parcelamento Row */}
                  <div className="flex flex-col sm:flex-row items-start gap-4 w-full">
                    <DropdownComponent
                      field="contaCartao"
                      placeholder="Selecione"
                      label="Conta/Cartão"
                      options={paymentMethods.map(pm => pm.name)}
                      loading={loadingPaymentMethods}
                    />
                    <DropdownComponent
                      field="parcelamento"
                      placeholder="Selecione"
                      label="Parcelamento"
                      options={["1x", "2x", "3x", "6x", "12x"]}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="flex flex-col items-start p-3 gap-2 w-full lg:w-[438px] bg-[#E8ECEF] rounded-xl sm:rounded-2xl">
              {/* Pagamento realizado toggle */}
              <div className="flex items-center gap-2 w-[201px] h-[33px]">
                <label className="flex items-center cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.pagamentoRealizado}
                    onChange={() => updateFormData("pagamentoRealizado", !formData.pagamentoRealizado)}
                    className="sr-only"
                  />
                  <span
                    className={`relative inline-block w-10 h-6 transition-colors duration-200 ease-in-out rounded-full ${
                      formData.pagamentoRealizado ? "bg-[#FD0544]" : "bg-[#A8A8A8]"
                    }`}
                  >
                    <span
                      className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-200 ${
                        formData.pagamentoRealizado ? "translate-x-4" : ""
                      }`}
                    />
                  </span>
                  <span className="ml-3 font-medium text-sm leading-[21px] text-[#485B6B]">
                    Pagamento realizado?
                  </span>
                </label>
              </div>

              {/* Date and Payment Account Row */}
              <div className="flex flex-col sm:flex-row items-start gap-4 w-full">
                <div className="flex flex-col items-start gap-1 w-full sm:w-[158px]">
                  <div className="flex justify-end items-start gap-1 w-[35px] h-[21px]">
                    <label className="font-medium text-sm leading-[21px] text-[#485B6B]">Data</label>
                  </div>
                  <input
                    type="date"
                    value={formData.dataPagamento}
                    onChange={(e) => updateFormData("dataPagamento", e.target.value)}
                    disabled={loading || !formData.pagamentoRealizado}
                    className="flex justify-center items-center p-3 gap-3 w-full sm:w-[158px] h-12 bg-[#FEFEFE] rounded-lg font-normal text-base leading-6 text-[#333333] focus:outline-none focus:ring-1 focus:ring-[#5E5B5B] disabled:opacity-50"
                  />
                </div>

                <div className="flex flex-col items-start gap-4 flex-1">
                  <div className="flex flex-col justify-center items-start gap-1 w-full">
                    <div className="flex items-center gap-1 w-full h-[21px]">
                      <label className="font-medium text-sm leading-[21px] text-[#485B6B] flex-1">
                        Conta de pagamento
                      </label>
                    </div>
                    <div className="relative w-full">
                      <button
                        type="button"
                        onClick={() => toggleDropdown("contaPagamento")}
                        disabled={loading || !formData.pagamentoRealizado}
                        className="flex justify-between items-center p-3 gap-4 w-full h-12 bg-[#FEFEFE] border-[1.5px] border-[#5E5B5B] rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                      >
                        <span className="font-normal text-base leading-6 text-[#5E5B5B]">
                          {formData.contaPagamento || "Selecione"}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#5E5B5B] transition-transform ${openDropdown === "contaPagamento" ? "rotate-180" : ""}`}
                        />
                      </button>
                      {openDropdown === "contaPagamento" && formData.pagamentoRealizado && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#E8ECEF] rounded-lg shadow-lg z-10">
                          {loadingPaymentMethods ? (
                            <div className="w-full px-4 py-3 text-center text-[#5E5B5B]">Carregando...</div>
                          ) : (
                            paymentMethods.map((method) => (
                              <button
                                key={method.id}
                                type="button"
                                onClick={() => selectOption("contaPagamento", method.name)}
                                className="w-full px-4 py-3 text-left hover:bg-[#E8ECEF] font-normal text-base leading-6 text-[#333333] border-b border-[#E8ECEF] last:border-b-0"
                              >
                                {method.name}
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>
            </div>
          </div>

              {/* Financial Fields */}
              <div className="flex flex-col items-start gap-2 w-full">
                {/* Juros */}
                <div className="flex flex-col justify-center items-start gap-1 w-full">
                  <div className="flex items-center gap-1 w-full h-[21px]">
                    <label className="font-medium text-sm leading-[21px] text-[#485B6B] flex-1">Juros</label>
                  </div>
                  <input
                    type="text"
                    value={formData.juros}
                    onChange={(e) => handleCurrencyChange("juros", e.target.value)}
                    disabled={loading || !formData.pagamentoRealizado}
                    className="flex items-center p-3 gap-2.5 w-full h-[42px] bg-[#FEFEFE] border border-[#A8A8A8] rounded-lg font-normal text-xs leading-[18px] text-[#333333] focus:outline-none focus:ring-1 focus:ring-[#5E5B5B] disabled:opacity-50"
                  />
                </div>

                {/* Multa */}
                <div className="flex flex-col justify-center items-start gap-1 w-full">
                  <div className="flex items-center gap-1 w-full h-[21px]">
                    <label className="font-medium text-sm leading-[21px] text-[#485B6B] flex-1">Multa</label>
                  </div>
                  <input
                    type="text"
                    value={formData.multa}
                    onChange={(e) => handleCurrencyChange("multa", e.target.value)}
                    disabled={loading || !formData.pagamentoRealizado}
                    className="flex items-center p-3 gap-2.5 w-full h-[43px] bg-[#FEFEFE] border border-[#A8A8A8] rounded-lg font-normal text-xs leading-[18px] text-[#333333] focus:outline-none focus:ring-1 focus:ring-[#5E5B5B] disabled:opacity-50"
                  />
                </div>

                {/* Desconto */}
                <div className="flex flex-col justify-center items-start gap-1 w-full">
                  <div className="flex items-center gap-1 w-full h-[21px]">
                    <label className="font-medium text-sm leading-[21px] text-[#485B6B] flex-1">Desconto</label>
                  </div>
                  <input
                    type="text"
                    value={formData.desconto}
                    onChange={(e) => handleCurrencyChange("desconto", e.target.value)}
                    disabled={loading || !formData.pagamentoRealizado}
                    className="flex items-center p-3 gap-2.5 w-full h-[43px] bg-[#FEFEFE] border border-[#A8A8A8] rounded-lg font-normal text-xs leading-[18px] text-[#333333] focus:outline-none focus:ring-1 focus:ring-[#5E5B5B] disabled:opacity-50"
                  />
                </div>

                {/* Valor pago */}
                <div className="flex flex-col justify-center items-start gap-1 w-full">
                  <div className="flex items-center gap-1 w-full h-[21px]">
                    <label className="font-medium text-sm leading-[21px] text-[#485B6B] flex-1">Valor pago</label>
                  </div>
                  <input
                    type="text"
                    value={formData.valorPago}
                    onChange={(e) => handleCurrencyChange("valorPago", e.target.value)}
                    disabled={loading || !formData.pagamentoRealizado}
                    className="flex items-center p-3 gap-2.5 w-full h-[42px] bg-[#FEFEFE] border border-[#A8A8A8] rounded-lg font-normal text-xs leading-[18px] text-[#333333] focus:outline-none focus:ring-1 focus:ring-[#5E5B5B] disabled:opacity-50"
                  />
            </div>
            </div>

              {/* Anexar arquivos section */}
              <div className="flex flex-col gap-3 w-full">
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.txt"
                  onChange={handleFileSelect}
                  disabled={loading}
                  className="hidden"
                  id="file-input"
                />
                <label
                  htmlFor="file-input"
                  className="flex justify-center items-center p-4 gap-3 w-full h-14 border-[1.5px] border-[#FDBFCF] rounded-2xl hover:bg-[#FD0544]/5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4 text-[#FD0544]" />
                  <span className="font-normal text-base leading-6 text-[#FD0544]">Anexar arquivos, foto, etc.</span>
                </label>
                
                {/* Show selected files */}
                {attachments.length > 0 && (
                  <div className="flex flex-col gap-2 max-h-32 overflow-y-auto">
                    {attachments.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-[#FEFEFE] rounded-lg border border-[#E8ECEF]">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className="w-2 h-2 bg-[#FD0544] rounded-full flex-shrink-0" />
                          <span className="font-normal text-sm text-[#333333] truncate">{file.name}</span>
                          <span className="font-normal text-xs text-[#5E5B5B] flex-shrink-0">
                            ({(file.size / 1024).toFixed(1)} KB)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(index)}
                          disabled={loading}
                          className="w-5 h-5 flex items-center justify-center text-[#5E5B5B] hover:text-[#FD0544] disabled:opacity-50"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-3 sm:gap-4 w-full h-auto sm:h-12 bg-white">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex justify-center items-center p-3 gap-2 w-full sm:w-[107px] h-12 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              <span className="font-semibold text-base leading-6 text-[#5E5B5B]">Cancelar</span>
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="flex justify-center items-center p-3 gap-2 w-full sm:w-[226px] h-12 bg-[#FD0544] rounded-xl hover:bg-[#e8004c] transition-colors disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save className="w-5 h-5 text-[#FEFEFE]" />
              )}
              <span className="font-semibold text-base leading-6 text-[#FEFEFE]">
                {loading ? (isEditing ? "Atualizando..." : "Criando...") : (isEditing ? "Salvar alterações" : "Completar cadastro")}
              </span>
            </button>
          </div>
        </div>
      </div>
      
    </div>
  )
}
