import { Receipt, TrendingUp, ArrowRight } from "lucide-react"
import { useState, useEffect } from "react"
import { financeiroService } from "@/lib/api" // Adicione esta importação
import DetalhesContratosModal from "./detalhes-contratos-modal"

export default function SaldoContratos() {
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [saldo, setSaldo] = useState({
    total: 0,
    lucroPercentual: 0,
  })

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const transactions = await financeiroService.getTransactions()
        
        console.log('Transações recebidas:', transactions)

        // Filtra apenas transações do tipo Receita
        const receitas = transactions
          .filter((t: any) => t.transaction_type === 'Receita')
          .map((t: any) => ({
            value: parseFloat(t.amount.replace(/[^\d,]/g, '').replace(',', '.')),
            percentage: parseFloat(t.profit_percentage || '0')
          }))

        const totalValue = receitas.reduce((sum: number, item: any) => sum + item.value, 0)
        const avgProfitPercentage = receitas.length > 0 
          ? receitas.reduce((sum: number, item: any) => sum + item.percentage, 0) / receitas.length
          : 0

        setSaldo({
          total: totalValue,
          lucroPercentual: Math.round(avgProfitPercentage),
        })

      } catch (error) {
        console.error('Erro ao carregar transações:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  return (
    <div>
        <div className="flex items-center gap-2">
            <Receipt className="h-6 w-6 text-red-500" />
            <h1 className="text-base md:text-lg font-bold ml-2" style={{ fontFamily: 'Poppins' }}>
                Saldo de contratos
            </h1>
        </div>
        <br /><br />

        <div className="grow flex flex-col justify-center items-center">
            <p className="text-2xl md:text-4xl font-semibold text-[#1B2228]">
                {loading ? "Carregando..." : formatCurrency(saldo.total)}
            </p>
        </div>
        <br />
        <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-full" style={{ backgroundColor: 'rgba(20, 175, 6, 0.15)'}}>
                    <TrendingUp className="h-3 w-3" style={{ color: '#229E17'}} />
                </div>
                <span className="text-xs font-medium text-[#485B6B]">
                    {loading ? "Carregando..." : `Lucro de +${saldo.lucroPercentual}%`}
                </span>
            </div>

            <button 
              className="flex items-center gap-1.5 px-3 py-2 border border-[#E6E6E6] rounded-lg hover:bg-gray-50 transition-colors"
              onClick={() => setIsModalOpen(true)}
            >
                <span className="text-sm text-[#1B2228]">Ver detalhes</span>
                <ArrowRight className="h-3 w-3 text-[#485B6B]" />
            </button>
        </div>
        
        <DetalhesContratosModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />
    </div>
  );
}