import { useState, useEffect } from "react"
import CustomSwitch from "../ui/custom-switch"
import { Clipboard, Clock, CalendarX, CheckCircle } from "lucide-react"
import { dashboardRoutesService } from "../../lib/dashboard"

export default function ResumoRotas() {
  const [selectedPeriod, setSelectedPeriod] = useState("1")
  const [loading, setLoading] = useState(true)
  const [routeData, setRouteData] = useState<Record<string, { pendentes: number; canceladas: number; completas: number }>>({
    "1": { pendentes: 0, canceladas: 0, completas: 0 },
    "2": { pendentes: 0, canceladas: 0, completas: 0 }
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const routes = await dashboardRoutesService.getRoutes()
        
        const today = new Date()
        const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
        
        // Filter routes for today
        const todayRoutes = routes.filter(route => {
          const routeDate = new Date(route.created_at)
          return routeDate.toDateString() === today.toDateString()
        })
        
        // Filter routes for last 7 days
        const weekRoutes = routes.filter(route => {
          const routeDate = new Date(route.created_at)
          return routeDate >= sevenDaysAgo
        })
        
        // Count by status for today
        const todayData = {
          pendentes: todayRoutes.filter(r => r.status === "Pendente").length,
          canceladas: todayRoutes.filter(r => r.status === "Cancelado").length,
          completas: todayRoutes.filter(r => r.status === "Concluído").length
        }
        
        // Count by status for last 7 days
        const weekData = {
          pendentes: weekRoutes.filter(r => r.status === "Pendente").length,
          canceladas: weekRoutes.filter(r => r.status === "Cancelado").length,
          completas: weekRoutes.filter(r => r.status === "Concluído").length
        }
        
        setRouteData({
          "1": todayData,
          "2": weekData
        })
      } catch (error) {
        console.error('Erro ao carregar resumo de rotas:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const currentData = routeData[selectedPeriod]

  return (
    <div className="w-full">
      <div className="flex items-center justify-start mb-4">
        <Clipboard className="h-6 w-6 text-red-500" />
        <h1 className="text-base md:text-lg font-bold ml-2" style={{ fontFamily: 'Poppins' }}>
          Resumo de Rotas
        </h1>
      </div>

      <div className="flex items-center justify-center mb-4">
        <CustomSwitch 
          options={[
            { value: "1", label: "Hoje" }, 
            { value: "2", label: "Últimos 7 dias" }
          ]} 
          className="bg-gray-100 rounded-lg shadow-sm"
          value={selectedPeriod}
          onValueChange={setSelectedPeriod}
        />
      </div>
      
      <div className="flex flex-col gap-0 w-full">
        <div className="flex items-stretch justify-between py-2 px-4 bg-white rounded-lg h-10">
          <div className="flex items-center gap-3">
            <div className="flex justify-center items-center w-8 h-8 bg-gray-200 rounded-full shrink-0">
              <Clock className="w-4 h-4 text-[#485B6B]" />
            </div>
            <span 
              className="text-sm font-medium text-[#485B6B] whitespace-nowrap" 
              style={{ fontFamily: 'Poppins' }}
            >
              Pendentes
            </span>
          </div>
          <span 
            className="text-base font-semibold text-[#485B6B] min-w-[24px] text-right flex items-center" 
            style={{ fontFamily: 'Poppins' }}
          >
            {loading ? "..." : currentData.pendentes}
          </span>
        </div>

        <div className="flex items-stretch justify-between py-2 px-4 bg-white rounded-lg h-10">
          <div className="flex items-center gap-3">
            <div className="flex justify-center items-center w-8 h-8 bg-gray-200 rounded-full shrink-0">
              <CalendarX className="w-4 h-4 text-[#485B6B]" />
            </div>
            <span 
              className="text-sm font-medium text-[#485B6B] whitespace-nowrap" 
              style={{ fontFamily: 'Poppins' }}
            >
              Canceladas
            </span>
          </div>
          <span 
            className="text-base font-semibold text-[#485B6B] min-w-[24px] text-right flex items-center" 
            style={{ fontFamily: 'Poppins' }}
          >
            {loading ? "..." : currentData.canceladas}
          </span>
        </div>

        <div className="flex items-stretch justify-between py-2 px-4 bg-white rounded-lg h-10">
          <div className="flex items-center gap-3">
            <div className="flex justify-center items-center w-8 h-8 bg-gray-200 rounded-full shrink-0">
              <CheckCircle className="w-4 h-4 text-[#485B6B]" />
            </div>
            <span 
              className="text-sm font-medium text-[#485B6B] whitespace-nowrap" 
              style={{ fontFamily: 'Poppins' }}
            >
              Completas
            </span>
          </div>
          <span 
            className="text-base font-semibold text-[#485B6B] min-w-[24px] text-right flex items-center" 
            style={{ fontFamily: 'Poppins' }}
          >
            {loading ? "..." : currentData.completas}
          </span>
        </div>
      </div>
    </div>
  )
}