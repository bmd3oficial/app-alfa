'use client'

import React, { useState, useEffect, useCallback } from 'react'
import CardTopoOcorrencias from '@/components/ocorrencias/ocorrencias-card-topo'
import { OccurrencesTable } from '@/components/ocorrencias/occurrences-table'
import { OccurrenceDetails } from '@/components/ocorrencias/occurrence-details'
import { motion, AnimatePresence } from 'framer-motion'
import { incidentService, type Incident } from '@/lib/ocorrencias'
import { toast } from 'sonner'
import { Card, CardContent } from "@/components/ui/card"
import { useMediaQuery } from "@/lib/hooks/use-media-query"
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer"
import EditarOcorrenciaModal from '@/components/ocorrencias/editar-ocorrencia-modal'

export default function OcorrenciasPage() {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string[]>([]) // Novo estado para filtro de status
  const [editIncident, setEditIncident] = useState<Incident | null>(null)
  const isDesktop = useMediaQuery("(min-width: 1024px)")

  // Load incidents from API
  const loadIncidents = useCallback(async (search?: string, status?: string[]) => {
    try {
      setLoading(true)
      console.log('Loading incidents with filters:', { search, status, currentStatusFilter: statusFilter })
      
      const data = await incidentService.getIncidents({ 
        limit: 100,
        search: search || searchTerm || undefined,
        status: status || statusFilter.length > 0 ? statusFilter : undefined // Adiciona filtro de status
      })
      setIncidents(data)
    } catch (error) {
      console.error('Erro ao carregar ocorrências:', error)
      toast.error('Erro ao carregar ocorrências')
    } finally {
      setLoading(false)
    }
  }, [searchTerm, statusFilter])

  useEffect(() => {
    loadIncidents()
  }, [loadIncidents])

  // Search effect
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      loadIncidents(searchTerm, statusFilter)
    }, 300)

    return () => clearTimeout(delayDebounceFn)
  }, [loadIncidents, searchTerm, statusFilter])

  const selectedIncident = selectedIndex !== null ? incidents[selectedIndex] : null

  const handleRowClick = (index: number) => {
    if (selectedIndex === index) {
      setSelectedIndex(null)
    } else {
      setSelectedIndex(index)
    }
  }

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    setSelectedIndex(null)
  }

  // Nova função para lidar com mudanças no filtro de status
  const handleStatusFilter = (status: string[]) => {
    console.log('handleStatusFilter called with:', status)
    setStatusFilter(status)
    setSelectedIndex(null)
  }

  const handleEdit = () => {
    if (selectedIncident) {
      setEditIncident(selectedIncident)
    }
  }

  const handleDelete = async () => {
    if (selectedIncident) {
      if (confirm(`Tem certeza que deseja apagar a ocorrência?`)) {
        try {
          await incidentService.deleteIncident(selectedIncident.id)
          toast.success("Ocorrência apagada com sucesso!")
          setIncidents(incidents.filter(i => i.id !== selectedIncident.id))
          setSelectedIndex(null)
        } catch {
          toast.error("Erro ao apagar ocorrência. Tente novamente.")
        }
      }
    }
  }

  const handleCloseEditModal = (shouldReload = false) => {
    setEditIncident(null)

    if (shouldReload) {
      loadIncidents()
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  }

  const tableVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
  }

  return (
    <>
      <div className="mb-6 relative">
        <h2 className="text-2xl font-bold text-white">Ocorrências</h2>
        <p className="text-gray-300 text-sm mt-1">Gerencie as ocorrências registradas</p>
      </div>

      <CardTopoOcorrencias 
        selected={selectedIndex !== null} 
        selectedOcorrenciaData={selectedIncident || undefined}
        onRefresh={loadIncidents}
        onSearch={handleSearch}
        onStatusFilter={handleStatusFilter} // Nova prop para filtro de status
        statusFilter={statusFilter} // Passa o estado atual do filtro
        onEdit={handleEdit}
        isEditDisabled={selectedIndex === null}
        onDeleteSelected={handleDelete}
      />

      <motion.div
        className="bg-white rounded-[16px] p-6 space-y-4 h-full flex flex-col"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key="ocorrencias"
            variants={tableVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full"
          >
            <div className={selectedIncident && isDesktop ? "lg:col-span-3 h-full flex flex-col" : "lg:col-span-5 h-full flex flex-col"}>
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Carregando ocorrências...</div>
                </div>
              ) : (
                <OccurrencesTable
                  incidents={incidents}
                  selectedIndex={selectedIndex}
                  onRowClick={handleRowClick}
                />
              )}
            </div>
            {isDesktop && selectedIncident && (
              <div className="lg:col-span-2 h-full flex flex-col">
                <Card className="w-full h-full rounded-[16px] border-2 border-[#FD0544] shadow-lg overflow-y-auto flex flex-col scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
                  <CardContent className="flex-1 px-6">
                    <OccurrenceDetails
                      key={selectedIncident.id}
                      incident={selectedIncident}
                      onEdit={() => setEditIncident(selectedIncident)}
                    />
                  </CardContent>
                </Card>
              </div>
            )}
            {!isDesktop && (
              <Drawer
                open={selectedIndex !== null}
                onOpenChange={(open) => {
                  if (!open) setSelectedIndex(null);
                }}
              >
                <DrawerContent>
                  {selectedIncident && (
                    <>
                      <DrawerHeader>
                        <DrawerTitle>
                          {selectedIncident.incident_type === 'Outros' && selectedIncident.custom_incident_type 
                            ? `${selectedIncident.incident_type}: ${selectedIncident.custom_incident_type}`
                            : selectedIncident.incident_type}
                        </DrawerTitle>
                        <DrawerDescription>
                          {selectedIncident.driver} - {selectedIncident.location}
                        </DrawerDescription>
                      </DrawerHeader>
                      <div className="p-4 overflow-y-auto flex-1 animate-in fade-in duration-300 scrollbar-hide">
                        <OccurrenceDetails
                          key={selectedIncident.id}
                          incident={selectedIncident}
                          showEditButton={false}
                        />
                      </div>
                      <DrawerFooter className="pt-2 space-y-2">
                        <DrawerClose asChild>
                          <button
                            className="w-full bg-[#FD0544] hover:bg-[#e8004c] text-white py-2 rounded-lg"
                            onClick={() => setEditIncident(selectedIncident)}
                          >
                            Editar Ocorrência
                          </button>
                        </DrawerClose>
                        <DrawerClose asChild>
                          <button className="w-full border border-gray-300 text-gray-700 py-2 rounded-lg">
                            Fechar
                          </button>
                        </DrawerClose>
                      </DrawerFooter>
                    </>
                  )}
                </DrawerContent>
              </Drawer>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {editIncident && (
          <EditarOcorrenciaModal
            isOpen={true}
            onClose={() => handleCloseEditModal(true)}
            ocorrenciaData={editIncident}
            onSuccess={() => handleCloseEditModal(true)}
          />
        )}
      </AnimatePresence>
    </>
  )
}

