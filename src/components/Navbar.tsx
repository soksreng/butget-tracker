import { NavLink, useNavigate } from 'react-router-dom'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

interface Props {
  user: User
}

const navItems = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/transactions', label: 'Transactions', icon: '💳' },
  { to: '/budgets', label: 'Budgets', icon: '🎯' },
]

export default function Navbar({ user }: Props) {
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-5xl mx-auto px-4 flex items-center h-14 gap-1">
        {/* Logo */}
        <span className="text-xl mr-4">💰</span>
        <span className="font-bold text-gray-900 mr-6 hidden sm:block">Budget Tracker</span>

        {/* Nav links */}
        <div className="flex items-center gap-1 flex-1">
          {navItems.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              <span>{icon}</span>
              <span className="hidden sm:block">{label}</span>
            </NavLink>
          ))}
        </div>

        {/* User + sign out */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 hidden md:block truncate max-w-36">{user.email}</span>
          <button
            onClick={handleSignOut}
            className="text-sm text-gray-500 hover:text-red-500 transition-colors px-2 py-1 rounded-lg hover:bg-red-50"
          >
            Sign out
          </button>
        </div>
      </div>
    </nav>
  )
}
