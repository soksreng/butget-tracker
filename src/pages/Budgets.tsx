import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { format, subMonths, addMonths } from 'date-fns'
import { useBudgets } from '../hooks/useBudgets'
import { useTransactions } from '../hooks/useTransactions'
import { CATEGORIES, type Category } from '../types'

interface Props {
  user: User
}

const CATEGORY_ICONS: Record<string, string> = {
  'Housing': '🏠', 'Food & Dining': '🍔', 'Transportation': '🚗',
  'Utilities': '💡', 'Healthcare': '❤️', 'Entertainment': '🎬',
  'Shopping': '🛍️', 'Education': '📚', 'Travel': '✈️',
  'Savings': '🏦', 'Income': '💵', 'Other': '📦',
}

export default function Budgets({ user }: Props) {
  const [viewMonth, setViewMonth] = useState(format(new Date(), 'yyyy-MM'))
  const { transactions } = useTransactions(user.id)
  const { loading, error, addOrUpdateBudget, deleteBudget, getBudgetsWithSpending } =
    useBudgets(user.id, transactions)

  const [showForm, setShowForm] = useState(false)
  const [formCategory, setFormCategory] = useState<Category>('Food & Dining')
  const [formLimit, setFormLimit] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const budgetsWithSpending = getBudgetsWithSpending(viewMonth)

  const prevMonth = () => setViewMonth(format(subMonths(new Date(viewMonth + '-01'), 1), 'yyyy-MM'))
  const nextMonth = () => setViewMonth(format(addMonths(new Date(viewMonth + '-01'), 1), 'yyyy-MM'))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const limit = parseFloat(formLimit)
    if (isNaN(limit) || limit <= 0) {
      setFormError('Please enter a valid positive amount.')
      return
    }
    setSaving(true)
    setFormError(null)
    const { error } = await addOrUpdateBudget(formCategory, limit, viewMonth)
    setSaving(false)
    if (error) setFormError(error)
    else { setShowForm(false); setFormLimit(''); setFormCategory('Food & Dining') }
  }

  const getBarColor = (pct: number) => {
    if (pct >= 100) return 'bg-red-500'
    if (pct >= 80) return 'bg-orange-400'
    return 'bg-primary-500'
  }

  const viewMonthLabel = format(new Date(viewMonth + '-01'), 'MMMM yyyy')

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Budgets</h1>
        <button
          onClick={() => { setShowForm(true); setFormError(null) }}
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <span>+</span> Set Budget
        </button>
      </div>

      {/* Month navigation */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-600">
          ←
        </button>
        <span className="font-semibold text-gray-800 min-w-36 text-center">{viewMonthLabel}</span>
        <button onClick={nextMonth} className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-600">
          →
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200 mb-4">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading…</div>
      ) : budgetsWithSpending.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🎯</div>
          <p className="font-medium">No budgets set for {viewMonthLabel}</p>
          <p className="text-sm mt-1">Click "Set Budget" to add category spending limits.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {budgetsWithSpending.map(b => (
            <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{CATEGORY_ICONS[b.category] ?? '📦'}</span>
                  <div>
                    <p className="font-semibold text-gray-900">{b.category}</p>
                    <p className="text-sm text-gray-500">
                      ${b.spent.toFixed(2)} of ${b.limit_amount.toFixed(2)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDeleteConfirm(b.id)}
                  className="text-gray-300 hover:text-red-400 transition-colors p-1"
                  title="Remove budget"
                >
                  ×
                </button>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-gray-100 rounded-full h-2.5 mb-2">
                <div
                  className={`h-2.5 rounded-full transition-all ${getBarColor(b.percentage)}`}
                  style={{ width: `${Math.min(100, b.percentage)}%` }}
                />
              </div>

              <div className="flex justify-between text-xs text-gray-500">
                <span>{b.percentage.toFixed(0)}% used</span>
                {b.percentage >= 100 ? (
                  <span className="text-red-500 font-medium">Over budget by ${(b.spent - b.limit_amount).toFixed(2)}</span>
                ) : (
                  <span className="text-green-600">${b.remaining.toFixed(2)} left</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Set budget modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Set Budget Limit</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={formCategory}
                  onChange={e => setFormCategory(e.target.value as Category)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                >
                  {CATEGORIES.filter(c => c !== 'Income').map(c => (
                    <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Limit ($)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={formLimit}
                  onChange={e => setFormLimit(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g. 500"
                />
              </div>

              <p className="text-xs text-gray-400">Applies to: {viewMonthLabel}</p>

              {formError && (
                <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
                  {formError}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 text-center">
            <div className="text-4xl mb-3">🗑️</div>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Remove budget?</h2>
            <p className="text-gray-500 text-sm mb-5">This will remove the spending limit for this category.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={async () => { await deleteBudget(deleteConfirm); setDeleteConfirm(null) }}
                className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
