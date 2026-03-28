import { Box } from "lucide-react"
import { useState, useEffect } from "react"
import { dashboardRoutesService } from "../../lib/dashboard"

export default function CargasColetadas() {
  const [loading, setLoading] = useState(true)
  const [cargasData, setCargasData] = useState({
    emAndamento: {
      rotas: 0,
      peso: 0,
    },
    pendentes: {
      rotas: 0,
      peso: 0,
    },
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const routes = await dashboardRoutesService.getRoutes()
        
        const emAndamento = routes.filter(route => route.status === "Em andamento")
        const pendentes = routes.filter(route => route.status === "Pendente")
        
        const pesoEmAndamento = emAndamento.reduce((total, route) => {
          return total + parseFloat(route.weight_tons.replace(',', '.'))
        }, 0)
        
        const pesoPendentes = pendentes.reduce((total, route) => {
          return total + parseFloat(route.weight_tons.replace(',', '.'))
        }, 0)
        
        setCargasData({
          emAndamento: {
            rotas: emAndamento.length,
            peso: Math.round(pesoEmAndamento),
          },
          pendentes: {
            rotas: pendentes.length,
            peso: Math.round(pesoPendentes),
          },
        })
      } catch (error) {
        console.error('Erro ao carregar dados de cargas:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  return (
    <div style={{ fontFamily: 'Poppins' }}>
        <div className="flex items-center justify-start mb-4">
            <Box className="h-6 w-6 text-red-500" />
            <h1 className="text-base md:text-lg font-bold ml-2">
                Cargas Coletadas
            </h1>
      </div>
      <div className="flex flex-col gap-2">
        <div 
          className="flex justify-around items-center p-4 rounded-lg" 
          style={{ backgroundColor: '#9BE7FC' }}
        >
          <div className="text-center">
            <p className="text-xs font-medium text-[#5E5B5B]">Em andamento:</p>
            <p className="text-base md:text-lg font-semibold text-[#1B2228]">
              {loading ? "..." : `${cargasData.emAndamento.rotas} rotas`}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs font-medium text-[#5E5B5B]">Peso total:</p>
            <p className="text-base md:text-lg font-semibold text-[#1B2228]">
              {loading ? "..." : `${cargasData.emAndamento.peso} toneladas`}
            </p>
          </div>
        </div>
        <div 
          className="flex justify-around items-center p-4 rounded-lg" 
          style={{ backgroundColor: '#FFD260' }}
        >
          <div className="text-center">
            <p className="text-xs font-medium text-[#5E5B5B]">Pendentes hoje:</p>
            <p className="text-base md:text-lg font-semibold text-[#1B2228]">
              {loading ? "..." : `${cargasData.pendentes.rotas} rotas`}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs font-medium text-[#5E5B5B]">Peso total:</p>
            <p className="text-base md:text-lg font-semibold text-[#1B2228]">
              {loading ? "..." : `${cargasData.pendentes.peso} toneladas`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}