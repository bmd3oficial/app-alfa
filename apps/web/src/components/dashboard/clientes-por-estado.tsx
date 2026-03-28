import { Map, MapPin } from "lucide-react"
import { useState, useEffect } from "react"
import { dashboardClientLocationsService } from "../../lib/dashboard"

interface EstadoData {
  nome: string
  cidades: Array<{
    nome: string
    clientes: number
  }>
}

export default function ClientesPorEstado() {
  const [loading, setLoading] = useState(true)
  const [estadosData, setEstadosData] = useState<EstadoData[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const locations = await dashboardClientLocationsService.getClientLocations()
        
        if (locations.length > 0) {
          // Group by state
          const stateMap: Record<string, Array<{nome: string; clientes: number}>> = {}
          
          locations.forEach(location => {
            if (!stateMap[location.state]) {
              stateMap[location.state] = []
            }
            stateMap[location.state].push({
              nome: location.city,
              clientes: location.client_count
            })
          })
          
          // Convert to array
          const processedData: EstadoData[] = Object.entries(stateMap).map(([state, cities]) => ({
            nome: state,
            cidades: cities
          }))
          
          setEstadosData(processedData)
        } else {
          setEstadosData([])
        }
      } catch (error) {
        console.error('Erro ao carregar clientes por estado:', error)
        setEstadosData([])
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])
  return (
    <div style={{ fontFamily: 'Poppins' }}>
      <div className="flex items-center justify-start mb-4">
        <Map className="h-6 w-6 text-red-500" />
        <h1 className="text-base md:text-lg font-bold ml-2">
          Clientes por estado
        </h1>
      </div>
      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="text-center text-gray-500">Carregando...</div>
        ) : estadosData.length === 0 ? (
          <div className="text-center text-gray-500">Nenhum cliente cadastrado por estado</div>
        ) : (
          estadosData.map((estado) => {
            const totalClientes = estado.cidades.reduce((acc, cidade) => acc + cidade.clientes, 0);
            return (
              <div key={estado.nome} className="bg-white rounded-lg shadow-sm overflow-hidden">
                <div className="flex justify-between items-center p-3" style={{ backgroundColor: '#F3F4F6' }}>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-gray-500" />
                    <span className="font-semibold text-gray-800">{estado.nome}</span>
                  </div>
                  <span className="font-semibold text-gray-800">{totalClientes}</span>
                </div>
                <div className="p-4 flex flex-col gap-2">
                  {estado.cidades.map((cidade) => (
                    <div key={cidade.nome} className="flex justify-between text-sm">
                      <span className="text-gray-600">{cidade.nome}</span>
                      <span className="text-gray-500">
                        {cidade.clientes} {cidade.clientes > 1 ? 'clientes' : 'cliente'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
        {!loading && estadosData.length > 0 && (
          <div className="bg-white rounded-lg p-2">
              <div className="flex justify-between items-center">
              <h1 className="font-bold text-gray-800">Total de Estados</h1>
              <h1 className="font-bold text-gray-800">{estadosData.length}</h1>
              </div>
          </div>
        )}
      </div>
    </div>
  );
}