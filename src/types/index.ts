export type TransactionType = 'income' | 'expense'

export const CATEGORIES = [
  'Housing',
  'Food & Dining',
  'Transportation',
  'Utilities',
  'Healthcare',
  'Entertainment',
  'Shopping',
  'Education',
  'Travel',
  'Savings',
  'Income',
  'Other',
] as const

export type Category = (typeof CATEGORIES)[number]

export interface Transaction {
  id: string
  user_id: string
  type: TransactionType
  amount: number
  category: Category
  description: string
  date: string // ISO date string YYYY-MM-DD
  created_at: string
}

export interface Budget {
  id: string
  user_id: string
  category: Category
  limit_amount: number
  month: string // YYYY-MM
  created_at: string
}

export interface BudgetWithSpending extends Budget {
  spent: number
  remaining: number
  percentage: number
}

export interface MonthlySummary {
  month: string
  income: number
  expenses: number
}

export interface CategorySummary {
  category: Category
  total: number
}
