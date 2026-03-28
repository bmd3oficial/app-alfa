import { Truck } from "lucide-react"
import { useState, useEffect } from "react"
import { dashboardRoutesService } from "../../lib/dashboard"

interface Route {
  origin: string;
  company: string;
  destination: string;
  status: string;
}

export default function EmRota() {
  const [routes, setRoutes] = useState<Route[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await dashboardRoutesService.getRoutes()
        // Filter only routes that are "Em andamento"
        const activeRoutes = data.filter(route => route.status === "Em andamento")
        setRoutes(activeRoutes.slice(0, 3)) // Show only first 3
      } catch (error) {
        console.error('Erro ao carregar rotas em andamento:', error)
        // Fallback data
        setRoutes([
          {
            origin: "Goiânia, GO",
            company: "Alfa Transporte de Re...",
            destination: "Pires do Rio, GO",
            status: "Em andamento",
          }
        ])
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  return (
    <div>
      <div className="flex items-center justify-start mb-4">
        <Truck className="h-6 w-6 text-red-500" />
        <h1 className="text-lg font-bold ml-2" style={{ fontFamily: 'Poppins' }}>
          Em Rota
        </h1>
      </div>

      <div className="flex flex-col gap-1" style={{ fontFamily: 'Poppins' }}>
        {/* Header */}
        <div className="flex justify-between items-center px-4 py-1 bg-[#E8ECEF] rounded-lg">
          <span className="flex-1 text-xs font-medium text-[#485B6B]">Partida</span>
          <span className="flex-1 text-center text-xs font-medium text-[#485B6B]">Empresa</span>
          <span className="flex-1 text-right text-xs font-medium text-[#485B6B]">Destino</span>
        </div>

        {/* Rows */}
        <div className="flex flex-col gap-1">
          {loading ? (
            <div className="flex justify-center items-center py-4">
              <span className="text-sm text-[#485B6B]">Carregando...</span>
            </div>
          ) : routes.length === 0 ? (
            <div className="flex justify-center items-center py-4">
              <span className="text-sm text-[#485B6B]">Nenhuma rota em andamento</span>
            </div>
          ) : (
            routes.map((route, index) => (
              <div key={index} className="flex justify-between items-center px-4 py-2 bg-white rounded-lg h-10">
                  <span className="flex-1 text-sm text-[#485B6B] truncate">
                    {route.origin || "N/A"}
                  </span>
                  <span className="flex-1 text-center text-sm text-[#485B6B] truncate">
                    {route.company || "Alfa Transporte"}
                  </span>
                  <span className="flex-1 text-right text-sm text-[#485B6B] truncate">
                    {route.destination || "N/A"}
                  </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}