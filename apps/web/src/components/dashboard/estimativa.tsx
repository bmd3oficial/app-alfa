import { TrendingUp, ArrowRight } from "lucide-react"
import { useState, useEffect } from "react"
import { transactionsService } from "../../lib/dashboard"
import DetalhesFinanceiroModal from "./detalhes-financeiro-modal"

export default function Estimativa() {
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [saldo, setSaldo] = useState({
    total: "0",
    lucroPercentual: 0,
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const transactions = await transactionsService.getTransactions()
        
        const receitas = transactions.filter(t => t.transaction_type === "Receita")
        const despesas = transactions.filter(t => t.transaction_type === "Despesa")
        
        const totalReceitas = receitas.reduce((total, t) => {
          const value = parseFloat(t.amount.replace(/[R$.,\s]/g, '').replace(',', '.'))
          return total + value
        }, 0)
        
        const totalDespesas = despesas.reduce((total, t) => {
          const value = parseFloat(t.amount.replace(/[R$.,\s]/g, '').replace(',', '.'))
          return total + value
        }, 0)
        
        const lucro = totalReceitas - totalDespesas
        const percentual = totalReceitas > 0 ? ((lucro / totalReceitas) * 100) : 0
        
        setSaldo({
          total: lucro.toLocaleString('pt-BR'),
          lucroPercentual: Math.round(percentual),
        })
      } catch (error) {
        console.error('Erro ao carregar estimativa:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  return (
    <div>
      
        <div className="flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-red-500" />
            <h1 className="text-base md:text-lg font-bold ml-2" style={{ fontFamily: 'Poppins' }}>
                Estimativa de lucro do mês
            </h1>
        </div>
<br />
<br />

        <div className="grow flex flex-col justify-center items-center">
            <p className="text-2xl md:text-4xl font-semibold text-[#1B2228]">
                <span className="text-xl md:text-3xl align-middle">R$</span>
                {loading ? "..." : saldo.total}
            </p>
        </div>
<br />
        <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-full" style={{ backgroundColor: 'rgba(20, 175, 6, 0.15)'}}>
                    <TrendingUp className="h-3 w-3" style={{ color: '#229E17'}} />
                </div>
                <span className="text-xs font-medium text-[#485B6B]">
                    {loading ? "Carregando..." : `Margem de ${saldo.lucroPercentual >= 0 ? '+' : ''}${saldo.lucroPercentual}%`}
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
        
        <DetalhesFinanceiroModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />
    </div>
  );
}