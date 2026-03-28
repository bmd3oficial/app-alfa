'use client'

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

interface FinanceiroContextType {
  deletedAutoTransactions: Set<string>
  setDeletedAutoTransactions: (deleted: Set<string>) => void
  refreshTrigger: number
  triggerRefresh: () => void
  excludeAutoTransaction: (id: string) => void
  restoreAutoTransaction: (id: string) => void
  restoreAllAutoTransactions: () => void
}

const FinanceiroContext = createContext<FinanceiroContextType | undefined>(undefined)

export function FinanceiroProvider({ children }: { children: ReactNode }) {
  const [deletedAutoTransactions, setDeletedAutoTransactionsState] = useState<Set<string>>(new Set())
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  // Load from localStorage on mount
  React.useEffect(() => {
    const saved = localStorage.getItem('deletedAutoTransactions')
    if (saved) {
      try {
        const deletedIds = JSON.parse(saved)
        setDeletedAutoTransactionsState(new Set(deletedIds))
      } catch (error) {
        console.error('Erro ao carregar transações excluídas:', error)
      }
    }
  }, [])

  // Save to localStorage whenever the set changes
  const setDeletedAutoTransactions = useCallback((deleted: Set<string>) => {
    setDeletedAutoTransactionsState(deleted)
    localStorage.setItem('deletedAutoTransactions', JSON.stringify(Array.from(deleted)))
  }, [])

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger(prev => prev + 1)
  }, [])

  const excludeAutoTransaction = useCallback((id: string) => {
    const newSet = new Set(deletedAutoTransactions)
    newSet.add(id)
    setDeletedAutoTransactions(newSet)
    triggerRefresh()
  }, [deletedAutoTransactions, setDeletedAutoTransactions, triggerRefresh])

  const restoreAutoTransaction = useCallback((id: string) => {
    const newSet = new Set(deletedAutoTransactions)
    newSet.delete(id)
    setDeletedAutoTransactions(newSet)
    triggerRefresh()
  }, [deletedAutoTransactions, setDeletedAutoTransactions, triggerRefresh])

  const restoreAllAutoTransactions = useCallback(() => {
    setDeletedAutoTransactions(new Set())
    triggerRefresh()
  }, [setDeletedAutoTransactions, triggerRefresh])

  return (
    <FinanceiroContext.Provider value={{
      deletedAutoTransactions,
      setDeletedAutoTransactions,
      refreshTrigger,
      triggerRefresh,
      excludeAutoTransaction,
      restoreAutoTransaction,
      restoreAllAutoTransactions
    }}>
      {children}
    </FinanceiroContext.Provider>
  )
}

export function useFinanceiro() {
  const context = useContext(FinanceiroContext)
  if (context === undefined) {
    throw new Error('useFinanceiro must be used within a FinanceiroProvider')
  }
  return context
}