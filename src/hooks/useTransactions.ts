import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Transaction } from '../types'

export function useTransactions(userId: string | undefined) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
    if (error) setError(error.message)
    else setTransactions((data as Transaction[]) ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => { fetch() }, [fetch])

  const addTransaction = async (tx: Omit<Transaction, 'id' | 'user_id' | 'created_at'>) => {
    if (!userId) return { error: 'Not authenticated' }
    const { error } = await supabase
      .from('transactions')
      .insert({ ...tx, user_id: userId })
    if (!error) await fetch()
    return { error: error?.message ?? null }
  }

  const updateTransaction = async (id: string, tx: Partial<Omit<Transaction, 'id' | 'user_id' | 'created_at'>>) => {
    const { error } = await supabase
      .from('transactions')
      .update(tx)
      .eq('id', id)
    if (!error) await fetch()
    return { error: error?.message ?? null }
  }

  const deleteTransaction = async (id: string) => {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
    if (!error) await fetch()
    return { error: error?.message ?? null }
  }

  return { transactions, loading, error, addTransaction, updateTransaction, deleteTransaction, refetch: fetch }
}
