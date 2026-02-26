import type { ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import Navbar from './Navbar'

interface Props {
  user: User
  children: ReactNode
}

export default function Layout({ user, children }: Props) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} />
      <main className="max-w-5xl mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  )
}
