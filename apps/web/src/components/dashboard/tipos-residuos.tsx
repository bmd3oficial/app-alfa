import { ResponsivePie } from "@nivo/pie"
import { Trash2, ChevronLeft, ChevronRight, Calendar } from "lucide-react"
import { useState, useEffect, useMemo } from "react"
import { dashboardWasteTypesService } from "../../lib/dashboard"

interface TiposResiduosProps {
  isVisible: boolean
}

export default function TiposResiduos({ isVisible }: TiposResiduosProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState("")
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())

  const [chartData, setChartData] = useState([
    { id: "Carregando...", value: 0 },
  ])
  const [apiData, setApiData] = useState<Array<{ id: string; value: number }>>([])
  const [monthlyApiData, setMonthlyApiData] = useState<Record<string, Array<{ id: string; value: number }>>>({})

  const colors: Record<string, string> = {
    "Resíduo Orgânico": "#4CAF50",
    "Plástico PET": "#2196F3", 
    "Papel e Papelão": "#FF9800",
    "Vidro": "#9C27B0",
    "Metal": "#FDBFCF",
    "Plástico": "#FFD260",
    "Papel": "#B7FDAC",
    "Orgânico": "#B7FDAC",
  }

  const months = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ]

  // Fetch data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        const wasteTypes = await dashboardWasteTypesService.getWasteTypes()
        
        if (wasteTypes.length > 0) {
          const processedData = wasteTypes.map(waste => ({
            id: waste.name,
            value: parseFloat(waste.quantity_tons.replace(',', '.'))
          }))
          
          // Armazenar dados da API
          setApiData(processedData)
          
          // Se não há data selecionada, usar dados gerais da API
          if (!selectedDate) {
            setChartData(processedData)
          }
          
          // Simular dados mensais baseados nos dados da API
          // Em um sistema real, isso viria de uma API específica para dados mensais
          const currentDate = new Date()
          const monthlyData: Record<string, Array<{ id: string; value: number }>> = {}
          
          // Gerar dados para os últimos 12 meses
          for (let i = 0; i < 12; i++) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1)
            const dateKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`
            
            // Simular variação nos dados (±20% do valor base)
            monthlyData[dateKey] = processedData.map(item => ({
              id: item.id,
              value: Math.round(item.value * (0.8 + Math.random() * 0.4))
            }))
          }
          
          setMonthlyApiData(monthlyData)
        } else {
          setChartData([
            { id: "Sem dados", value: 1 }
          ])
        }
      } catch (error) {
        console.error('Erro ao carregar tipos de resíduos:', error)
        setChartData([
          { id: "Erro ao carregar", value: 1 }
        ])
      } finally {
        // Loading completo
      }
    }

    fetchData()
  }, [selectedDate])

  // Legacy monthly data (kept for backwards compatibility)
  const monthlyData = useMemo((): Record<string, Array<{ id: string; value: number }>> => ({
    "2025-01": [
      { id: "Plástico", value: 120 },
      { id: "Papel", value: 65 },
      { id: "Metal", value: 30 },
      { id: "Vidro", value: 20 },
      { id: "Orgânico", value: 15 },
    ],
    "2024-02": [
      { id: "Plástico", value: 95 },
      { id: "Papel", value: 55 },
      { id: "Metal", value: 28 },
      { id: "Vidro", value: 18 },
      { id: "Orgânico", value: 12 },
    ],
    "2024-03": [
      { id: "Plástico", value: 110 },
      { id: "Papel", value: 60 },
      { id: "Metal", value: 32 },
      { id: "Vidro", value: 22 },
      { id: "Orgânico", value: 14 },
    ],
    "2024-04": [
      { id: "Plástico", value: 105 },
      { id: "Papel", value: 58 },
      { id: "Metal", value: 29 },
      { id: "Vidro", value: 19 },
      { id: "Orgânico", value: 13 },
    ],
    "2024-05": [
      { id: "Plástico", value: 115 },
      { id: "Papel", value: 62 },
      { id: "Metal", value: 31 },
      { id: "Vidro", value: 21 },
      { id: "Orgânico", value: 16 },
    ],
    "2024-06": [
      { id: "Plástico", value: 100 },
      { id: "Papel", value: 50 },
      { id: "Metal", value: 25 },
      { id: "Vidro", value: 15 },
      { id: "Orgânico", value: 10 },
    ],
    "2024-07": [
      { id: "Plástico", value: 125 },
      { id: "Papel", value: 70 },
      { id: "Metal", value: 35 },
      { id: "Vidro", value: 25 },
      { id: "Orgânico", value: 18 },
    ],
    "2024-08": [
      { id: "Plástico", value: 130 },
      { id: "Papel", value: 75 },
      { id: "Metal", value: 38 },
      { id: "Vidro", value: 28 },
      { id: "Orgânico", value: 20 },
    ],
    "2024-09": [
      { id: "Plástico", value: 140 },
      { id: "Papel", value: 80 },
      { id: "Metal", value: 40 },
      { id: "Vidro", value: 30 },
      { id: "Orgânico", value: 22 },
    ],
    "2024-10": [
      { id: "Plástico", value: 135 },
      { id: "Papel", value: 78 },
      { id: "Metal", value: 39 },
      { id: "Vidro", value: 29 },
      { id: "Orgânico", value: 21 },
    ],
    "2024-11": [
      { id: "Plástico", value: 145 },
      { id: "Papel", value: 85 },
      { id: "Metal", value: 42 },
      { id: "Vidro", value: 32 },
      { id: "Orgânico", value: 24 },
    ],
    "2024-12": [
      { id: "Plástico", value: 150 },
      { id: "Papel", value: 90 },
      { id: "Metal", value: 45 },
      { id: "Vidro", value: 35 },
      { id: "Orgânico", value: 25 },
    ],
  }), [])

  // Atualiza os dados do gráfico quando a data muda
  useEffect(() => {
    if (selectedDate) {
      // Usar dados mensais da API se disponível
      if (monthlyApiData[selectedDate]) {
        setChartData(monthlyApiData[selectedDate])
      } else if (monthlyData[selectedDate]) {
        // Fallback para dados mockados se não houver dados da API
        setChartData(monthlyData[selectedDate])
      } else {
        // Se não há dados para a data específica, mostrar dados gerais
        setChartData(apiData.length > 0 ? apiData : [
          { id: "Sem dados para este período", value: 1 }
        ])
      }
    } else {
      // Quando nenhuma data é selecionada, usar dados gerais da API
      if (apiData.length > 0) {
        setChartData(apiData)
      } else {
        setChartData([
          { id: "Carregando...", value: 1 }
        ])
      }
    }
  }, [selectedDate, monthlyApiData, monthlyData, apiData])

  const handleDateSelect = (month: number) => {
    const monthStr = (month + 1).toString().padStart(2, '0')
    const dateValue = `${currentYear}-${monthStr}`
    setSelectedDate(dateValue)
    setIsOpen(false)
  }

  const getDisplayText = () => {
    if (!selectedDate) return "Dados gerais (todos os períodos)"
    const month = parseInt(selectedDate.split('-')[1]) - 1
    const year = selectedDate.split('-')[0]
    return `${months[month]} ${year}`
  }

  const clearDateSelection = () => {
    setSelectedDate("")
    setIsOpen(false)
  }

  // Calcula o total de resíduos para exibir
  const totalWaste = chartData.reduce((sum, item) => sum + item.value, 0)
  
  const PieChart = () => {
    if (!isVisible) {
      return (
        <div className="flex items-center justify-center h-full min-h-[200px]">
          <div className="text-gray-500">Carregando gráfico...</div>
        </div>
      )
    }

    return (
      <ResponsivePie
        data={chartData}
        innerRadius={0.5}
        padAngle={0.7}
        cornerRadius={3}
        colors={Object.values(colors)}
        borderWidth={1}
        borderColor={{ from: "color" }}
        enableArcLabels={false}
        arcLinkLabelsSkipAngle={10}
        arcLinkLabelsTextColor="#333333"
        tooltip={({ datum }) => (
          <div className="bg-white p-3 rounded-lg shadow-lg border">
            <div className="font-medium text-gray-900">{datum.label}</div>
            <div className="text-sm text-gray-600">
              {datum.value} toneladas ({((datum.value / totalWaste) * 100).toFixed(1)}%)
            </div>
          </div>
        )}
      />
    )
  }
  
  return (
    <div>
      <div className="flex items-center justify-start mb-4">
        <Trash2 className="h-6 w-6 text-red-500" />
        <h1 className="text-base md:text-lg font-bold mt-2 ml-2" style={{ fontFamily: 'Poppins' }}>
          Tipos de resíduos transportados
        </h1>
      </div>
      <div className="">
        <div className="mb-4 relative">
          {/* Custom Date Picker */}
          <div className="relative">
            <div className="flex gap-2">
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex-1 px-4 py-3 bg-white border border-gray-200 rounded-lg shadow-sm hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 flex items-center justify-between group"
              >
                <div className="flex items-center space-x-3">
                  <Calendar className="h-5 w-5 text-gray-400 group-hover:text-blue-500 transition-colors" />
                  <span className={`text-sm ${selectedDate ? 'text-gray-900' : 'text-gray-500'}`}>
                    {getDisplayText()}
                  </span>
                </div>
                <div className={`transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                </div>
              </button>
              
              {selectedDate && (
                <button
                  onClick={clearDateSelection}
                  className="px-3 py-3 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-lg transition-colors text-sm text-gray-600 hover:text-gray-800"
                  title="Limpar seleção"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Dropdown Calendar */}
            {isOpen && (
              <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-lg shadow-xl">
                <div className="flex items-center justify-between p-3 border-b">
                  <button onClick={() => setCurrentYear(currentYear - 1)} className="p-2 rounded-full hover:bg-gray-100">
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <div className="font-semibold text-sm">{currentYear}</div>
                  <button onClick={() => setCurrentYear(currentYear + 1)} className="p-2 rounded-full hover:bg-gray-100">
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 p-3">
                  {months.map((month, index) => {
                    const dateKey = `${currentYear}-${(index + 1).toString().padStart(2, '0')}`
                    const hasData = monthlyApiData[dateKey] || monthlyData[dateKey]
                    const isCurrentMonth = selectedDate === dateKey
                    
                    return (
                      <button
                        key={month}
                        onClick={() => handleDateSelect(index)}
                        className={`px-3 py-2 text-sm text-center rounded-md transition-colors ${
                          isCurrentMonth 
                            ? 'bg-blue-500 text-white' 
                            : hasData 
                              ? 'hover:bg-blue-500 hover:text-white text-gray-700' 
                              : 'text-gray-400 cursor-not-allowed'
                        }`}
                        disabled={!hasData}
                        title={hasData ? `Ver dados de ${month} ${currentYear}` : `Sem dados para ${month} ${currentYear}`}
                      >
                        {month}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Click outside to close */}
          {isOpen && (
            <div 
              className="fixed inset-0 z-0" 
              onClick={() => setIsOpen(false)}
            />
          )}
        </div>

        {/* Total de resíduos */}
        <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="text-sm text-blue-800">
            <span className="font-medium">
              {selectedDate 
                ? `Total de resíduos em ${getDisplayText()}:` 
                : "Total geral de resíduos:"
              }
            </span> {totalWaste.toLocaleString()} toneladas
          </div>
          {!selectedDate && (
            <div className="text-xs text-blue-600 mt-1">
              Selecione um mês específico para ver dados detalhados
            </div>
          )}
        </div>

        <div className="h-[250px] w-full">
          <PieChart />
        </div>

        <div className="mt-4 space-y-2">
          {chartData.map(item => (
            <div key={item.id} className="flex items-center justify-between text-xs">
              <div className="flex items-center">
                <div
                  className="h-3 w-3 rounded-full mr-2"
                  style={{ backgroundColor: colors[item.id] || "#ccc" }}
                />
                <span>{item.id}</span>
              </div>
              <span>{item.value} t</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}