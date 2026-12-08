import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  getCurrentAdmin,
  signInDemoAdmin,
  signInWithSupabase,
  signOutAdmin,
} from '../services/libraryService'
import type { AdminUser } from '../types/library'

interface AuthContextValue {
  admin: AdminUser | null
  loading: boolean
  isSupabaseConfigured: boolean
  loginSupabase: (email: string, password: string) => Promise<AdminUser>
  loginDemo: () => AdminUser
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    getCurrentAdmin()
      .then((user) => {
        if (active) setAdmin(user)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return
        if (session?.user) {
          setAdmin({
            id: session.user.id,
            email: session.user.email || 'admin@nomporejo.desa.id',
            name:
              (session.user.user_metadata?.full_name as string) || 'Admin Perpustakaan',
            role: 'Pustakawan Desa',
            mode: 'supabase',
          })
        } else {
          setAdmin(null)
        }
      })
      return () => {
        active = false
        listener.subscription.unsubscribe()
      }
    }

    return () => {
      active = false
    }
  }, [])

  const loginSupabase = async (email: string, password: string) => {
    const user = await signInWithSupabase(email, password)
    setAdmin(user)
    return user
  }

  const loginDemo = () => {
    const user = signInDemoAdmin()
    setAdmin(user)
    return user
  }

  const logout = async () => {
    await signOutAdmin()
    setAdmin(null)
  }

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        isSupabaseConfigured,
        loginSupabase,
        loginDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider')
  return ctx
}
