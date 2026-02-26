import { useMemo } from 'react'
import type { User } from '@supabase/supabase-js'
import { format, startOfMonth, subMonths } from 'date-fns'
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
} from 'recharts'
import { useTransactions } from '../hooks/useTransactions'
import { useBudgets } from '../hooks/useBudgets'
import type { Category } from '../types'

interface Props {
  user: User
}

const COLORS = ['#22c55e','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316','#64748b','#a855f7','#06b6d4','#84cc16']

const CATEGORY_ICONS: Record<string, string> = {
  'Housing': '🏠', 'Food & Dining': '🍔', 'Transportation': '🚗',
  'Utilities': '💡', 'Healthcare': '❤️', 'Entertainment': '🎬',
  'Shopping': '🛍️', 'Education': '📚', 'Travel': '✈️',
  'Savings': '🏦', 'Income': '💵', 'Other': '📦',
}

function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

export default function Dashboard({ user }: Props) {
  const { transactions, loading } = useTransactions(user.id)
  const { getBudgetsWithSpending } = useBudgets(user.id, transactions)

  const currentMonth = format(new Date(), 'yyyy-MM')
  const budgetsWithSpending = getBudgetsWithSpending(currentMonth)

  const {
    currentIncome,
    currentExpenses,
    netSavings,
    categoryBreakdown,
    monthlyTrend,
    recentTransactions,
  } = useMemo(() => {
    const now = new Date()
    const currentMonthStr = format(now, 'yyyy-MM')

    const currentMonthTx = transactions.filter(t => t.date.startsWith(currentMonthStr))
    const currentIncome = currentMonthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const currentExpenses = currentMonthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    const netSavings = currentIncome - currentExpenses

    // Category breakdown for current month expenses
    const catMap: Record<string, number> = {}
    currentMonthTx.filter(t => t.type === 'expense').forEach(t => {
      catMap[t.category] = (catMap[t.category] ?? 0) + t.amount
    })
    const categoryBreakdown = Object.entries(catMap)
      .map(([category, total]) => ({ category: category as Category, total }))
      .sort((a, b) => b.total - a.total)

    // Monthly trend (last 6 months)
    const months = Array.from({ length: 6 }, (_, i) =>
      format(startOfMonth(subMonths(now, 5 - i)), 'yyyy-MM')
    )
    const monthlyTrend = months.map(m => {
      const mTx = transactions.filter(t => t.date.startsWith(m))
      return {
        month: format(new Date(m + '-01'), 'MMM yy'),
        income: mTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expenses: mTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      }
    })

    const recentTransactions = [...transactions].slice(0, 5)

    return { currentIncome, currentExpenses, netSavings, categoryBreakdown, monthlyTrend, recentTransactions }
  }, [transactions])

  const alertBudgets = budgetsWithSpending.filter(b => b.percentage >= 80)

  if (loading) {
    return <div className="text-center py-16 text-gray-400">Loading dashboard…</div>
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">
        Dashboard <span className="text-gray-400 font-normal text-lg">— {format(new Date(), 'MMMM yyyy')}</span>
      </h1>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Income" value={`$${currentIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}`} sub="This month" color="text-green-600" />
        <StatCard label="Expenses" value={`$${currentExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}`} sub="This month" color="text-red-500" />
        <StatCard
          label="Net Savings"
          value={`${netSavings >= 0 ? '+' : '-'}$${Math.abs(netSavings).toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          sub={netSavings >= 0 ? 'You\'re in the green' : 'Spending exceeds income'}
          color={netSavings >= 0 ? 'text-primary-600' : 'text-red-500'}
        />
      </div>

      {/* Budget alerts */}
      {alertBudgets.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4">
          <p className="font-semibold text-orange-800 mb-2">⚠️ Budget Alerts</p>
          <div className="space-y-1">
            {alertBudgets.map(b => (
              <p key={b.id} className="text-sm text-orange-700">
                {CATEGORY_ICONS[b.category]} <strong>{b.category}</strong>:{' '}
                {b.percentage >= 100
                  ? `Over budget by $${(b.spent - b.limit_amount).toFixed(2)}`
                  : `${b.percentage.toFixed(0)}% used ($${b.spent.toFixed(2)} / $${b.limit_amount.toFixed(2)})`}
              </p>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending by category — Pie */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Spending by Category</h2>
          {categoryBreakdown.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-sm">No expenses this month</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {categoryBreakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => `$${v.toFixed(2)}`} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Income vs Expenses — Bar */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Income vs Expenses (6 months)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthlyTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${v}`} />
              <Tooltip formatter={(v: number) => `$${v.toFixed(2)}`} />
              <Legend />
              <Bar dataKey="income" fill="#22c55e" name="Income" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly net trend — Line chart */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Net Savings Trend (6 months)</h2>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart
            data={monthlyTrend.map(m => ({ ...m, net: m.income - m.expenses }))}
            margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${v}`} />
            <Tooltip formatter={(v: number) => `$${v.toFixed(2)}`} />
            <Line
              type="monotone"
              dataKey="net"
              name="Net savings"
              stroke="#8b5cf6"
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Recent transactions */}
      <div className="bg-white rounded-2xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Recent Transactions</h2>
        </div>
        {recentTransactions.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm">No transactions yet</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentTransactions.map(tx => (
              <div key={tx.id} className="flex items-center px-5 py-3">
                <span className="text-xl mr-3">{CATEGORY_ICONS[tx.category] ?? '📦'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{tx.description || tx.category}</p>
                  <p className="text-xs text-gray-400">{format(new Date(tx.date + 'T00:00:00'), 'MMM d, yyyy')} · {tx.category}</p>
                </div>
                <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                  {tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
