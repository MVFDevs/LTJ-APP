import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthContextValue, type Profile } from '@/lib/auth-context'
import { clearActivity, touchActivity } from '@/lib/idle'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

type ProfileState = {
  userId: string
  data: Profile | null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profileState, setProfileState] = useState<ProfileState | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const userId = session?.user?.id

  useEffect(() => {
    if (!supabase) return

    let active = true

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!supabase || !userId) return

    let active = true

    void supabase
      .from('profiles')
      .select('nombre, rol_codigo')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setProfileState({ userId, data: (data as Profile | null) ?? null })
      })

    return () => {
      active = false
    }
  }, [userId])

  const profile = userId && profileState?.userId === userId ? profileState.data : null

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      configured: isSupabaseConfigured,
      signIn: async (email, password) => {
        if (!supabase) return { error: 'Supabase no está configurado.' }
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (!error) touchActivity()
        return { error: error?.message ?? null }
      },
      signOut: async () => {
        if (!supabase) return
        clearActivity()
        await supabase.auth.signOut()
      },
    }),
    [session, profile, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
