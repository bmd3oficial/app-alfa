'use client'

import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { motion } from 'framer-motion'

interface ContratosResumoCardsProps {
  contractSummary: {
    total_contracts: number
    active_contracts: number
    expired_contracts: number
  } | null
}

export default function ContratosResumoCards({ contractSummary }: ContratosResumoCardsProps) {
  if (!contractSummary) {
    return null
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
      },
    },
  }

  return (
    <motion.div
      className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Card Vencidos */}
      <motion.div variants={itemVariants}>
        <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <div>
                <p className="text-sm text-gray-600 font-medium">Vencidos</p>
                <p className="text-xl font-bold text-red-600">
                  {contractSummary.expired_contracts} contratos
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Card Ativos */}
      <motion.div variants={itemVariants}>
        <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="text-sm text-gray-600 font-medium">Ativos</p>
                <p className="text-xl font-bold text-green-600">
                  {contractSummary.active_contracts} contratos
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Card Total */}
      <motion.div variants={itemVariants}>
        <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
              <div>
                <p className="text-sm text-gray-600 font-medium">Total</p>
                <p className="text-xl font-bold text-gray-700">
                  {contractSummary.total_contracts} contratos
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
} 