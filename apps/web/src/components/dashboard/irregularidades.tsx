import { AlertTriangle } from "lucide-react"
import { useState, useEffect } from "react"
import { incidentService } from "../../lib/ocorrencias"

interface Irregularidade {
    id: number
    tipo: string
    local: string
    situacao: string
    horario: string
    data: string
}

const statusStyles: { [key: string]: { bg: string; text: string } } = {
    "Pendente": { bg: '#9BE7FC', text: '#155E75' },
    "Concluída": { bg: '#C6F6D5', text: '#166534' },
    "Em andamento": { bg: '#FFD260', text: '#1B2228' },
    "Não resolvida": { bg: '#FECACA', text: '#991B1B' }
};

export default function Irregularidades() {
    const [loading, setLoading] = useState(true)
    const [irregularidades, setIrregularidades] = useState<Irregularidade[]>([])

    useEffect(() => {
        const fetchData = async () => {
            try {
                const incidents = await incidentService.getIncidents()
                
                // Convert incidents to irregularidades format
                const formattedIrregularidades = incidents.slice(0, 5).map(incident => ({
                    id: incident.id,
                    tipo: incident.incident_type,
                    local: incident.location,
                    situacao: incident.status,
                    horario: incident.time,
                    data: incident.date
                }))
                
                setIrregularidades(formattedIrregularidades)
            } catch (error) {
                console.error('Erro ao carregar irregularidades:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [])
  return (
    <div>
        <div className="flex items-center justify-start mb-4">
            <AlertTriangle className="h-6 w-6 text-red-500" />
            <h1 className="text-lg font-bold ml-2" style={{ fontFamily: 'Poppins' }}>
                Irregularidades Registradas
            </h1>
        </div>

        <div className="flex flex-col gap-2">
            {loading ? (
                <div className="text-center text-gray-500">Carregando...</div>
            ) : irregularidades.length === 0 ? (
                <div className="text-center text-gray-500">Nenhuma irregularidade registrada</div>
            ) : (
                irregularidades.map((item) => (
                    <div key={item.id} className="flex justify-between items-center bg-white p-3 rounded-lg">
                        <span className="flex-1 text-sm text-gray-700">{item.tipo}</span>
                        <span className="flex-1 text-sm text-gray-700">{item.local}</span>
                        <span className="flex-1 text-sm text-gray-700 text-center">{item.horario}</span>
                        <div className="flex-1 flex justify-end">
                            <span 
                                className="text-xs font-semibold px-3 py-1.5 rounded-lg"
                                style={{ 
                                    backgroundColor: statusStyles[item.situacao]?.bg || '#E5E7EB',
                                    color: statusStyles[item.situacao]?.text || '#374151'
                                }}
                            >
                                {item.situacao}
                            </span>
                        </div>
                    </div>
                ))
            )}
        </div>
    </div>
  );
}