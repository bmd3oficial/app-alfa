import ResumoRotas from "../components/dashboard/resumo-rotas"
import DashboardCard from "../layout/dashboard-card"
import SaldoContratos from "@/components/dashboard/saldo-contratos"
import Estimativa from "@/components/dashboard/estimativa"
import Irregularidades from "@/components/dashboard/irregularidades"
import ClientesPorEstado from "@/components/dashboard/clientes-por-estado"
import { motion } from "framer-motion"
import { useEffect, useState } from "react"

const container = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.3,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      staggerChildren: 0.1,
      staggerDirection: -1,
    },
  },
}

const gridItem = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
  exit: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      staggerDirection: -1,
    },
  },
}

const createCardVariants = (delay: number) => ({
  hidden: { 
    opacity: 0, 
    y: 30, 
    scale: 0.8,
    rotateX: -15,
  },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    rotateX: 0,
    transition: {
      delay,
      duration: 0.6,
    },
  },
  exit: { 
    opacity: 0, 
    y: -30, 
    scale: 0.8,
    rotateX: 15,
    transition: {
      duration: 0.4,
    },
  },
})

const generateRandomDelays = (count: number) => {
  const delays = Array.from({ length: count }, (_, i) => i * 0.1)
  return delays.sort(() => Math.random() - 0.5)
}

export default function Dashboard() {
  const [delays, setDelays] = useState<number[]>([])
  const [cardHeight, setCardHeight] = useState<string>('auto')

  useEffect(() => {
    setDelays(generateRandomDelays(5))

    const updateCardHeights = () => {
      const saldoCard = document.querySelector('#saldo-contratos')?.getBoundingClientRect().height
      const estimativaCard = document.querySelector('#estimativa')?.getBoundingClientRect().height
      if (saldoCard && estimativaCard) {
        const maxHeight = Math.max(saldoCard, estimativaCard)
        setCardHeight(`${maxHeight}px`)
      }
    }

    updateCardHeights()
    window.addEventListener('resize', updateCardHeights)
    return () => window.removeEventListener('resize', updateCardHeights)
  }, [])

  return (
    <motion.div
      className="dashboard-container min-h-screen p-4"
      variants={container}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      {/* Grid principal com 3 colunas de altura igual */}
      <div className="grid grid-cols-3 gap-4 h-full">
        {/* --- Coluna 1 --- */}
        <div className="col-span-1 flex flex-col gap-4 h-full">
          <DashboardCard variants={createCardVariants(delays[0])} className="flex-1">
            <ResumoRotas />
          </DashboardCard>
          
          <DashboardCard 
            id="saldo-contratos" 
            style={{ minHeight: cardHeight }}
            className="flex-1"
            variants={createCardVariants(delays[1])}
          >
            <SaldoContratos />
          </DashboardCard>
        </div>

        {/* --- Coluna 2 --- */}
        <div className="col-span-1 grid grid-rows-3 gap-4 h-full">
          <DashboardCard 
            variants={createCardVariants(delays[2])} 
            className="row-span-2"
          >
            <ClientesPorEstado />
          </DashboardCard>
          
          <DashboardCard 
            id="estimativa"
            style={{ minHeight: cardHeight }}
            variants={createCardVariants(delays[3])}
            className="row-span-8"
          >
            <Estimativa />
          </DashboardCard>
        </div>

        {/* --- Coluna 3 --- */}
        <div className="col-span-1 flex flex-col gap-4 h-full">
          <DashboardCard 
            className="flex-1 min-h-[500px]" 
            variants={createCardVariants(delays[4])}
          >
            <Irregularidades />
          </DashboardCard>
          
          {/* Espaço vazio para alinhar com as outras colunas */}
          {/* <div className="flex-1 opacity-0 pointer-events-none">
            <DashboardCard className="h-full invisible">
              <div></div>
            </DashboardCard>
          </div> */}
        </div>
      </div>
    </motion.div>
  )
}