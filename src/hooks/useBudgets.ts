import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Budget, BudgetWithSpending, Transaction } from '../types'
import { format } from 'date-fns'

export function useBudgets(userId: string | undefined, transactions: Transaction[]) {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const currentMonth = format(new Date(), 'yyyy-MM')

  const fetch = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('budgets')
      .select('*')
      .eq('user_id', userId)
      .order('category')
    if (error) setError(error.message)
    else setBudgets((data as Budget[]) ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => { fetch() }, [fetch])

  const addOrUpdateBudget = async (category: string, limitAmount: number, month: string = currentMonth) => {
    if (!userId) return { error: 'Not authenticated' }
    const { error } = await supabase
      .from('budgets')
      .upsert(
        { user_id: userId, category, limit_amount: limitAmount, month },
        { onConflict: 'user_id,category,month' }
      )
    if (!error) await fetch()
    return { error: error?.message ?? null }
  }

  const deleteBudget = async (id: string) => {
    const { error } = await supabase
      .from('budgets')
      .delete()
      .eq('id', id)
    if (!error) await fetch()
    return { error: error?.message ?? null }
  }

  const getBudgetsWithSpending = (month: string = currentMonth): BudgetWithSpending[] => {
    const monthBudgets = budgets.filter(b => b.month === month)
    const monthExpenses = transactions.filter(
      t => t.type === 'expense' && t.date.startsWith(month)
    )

    return monthBudgets.map(budget => {
      const spent = monthExpenses
        .filter(t => t.category === budget.category)
        .reduce((sum, t) => sum + t.amount, 0)
      const remaining = Math.max(0, budget.limit_amount - spent)
      const percentage = Math.min(100, (spent / budget.limit_amount) * 100)
      return { ...budget, spent, remaining, percentage }
    })
  }

  return { budgets, loading, error, addOrUpdateBudget, deleteBudget, getBudgetsWithSpending, refetch: fetch }
}
