import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export type Profile = {
  nombre: string
  rol_codigo: string
}

export type AuthContextValue = {
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  configured: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
