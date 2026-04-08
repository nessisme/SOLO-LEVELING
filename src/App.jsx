import React, { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import AuthPage from './pages/AuthPage'
import GamePage from './pages/GamePage'

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) loadProfile(session.user.id)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) loadProfile(session.user.id)
      else { setProfile(null); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function loadProfile(userId) {
    setLoading(true)
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data)
    setLoading(false)
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
      <div style={{ fontFamily: 'var(--font-title)', fontSize: '2rem', fontWeight: 900, color: '#7f77dd', letterSpacing: '2px' }}>
        SOLO LEVELING
      </div>
      <div style={{ color: '#5a5580', fontSize: '13px', fontFamily: 'var(--font-title)', letterSpacing: '1px', animation: 'pulse 1.5s ease-in-out infinite' }}>
        CHARGEMENT DU PORTAIL...
      </div>
    </div>
  )

  if (!session) return <AuthPage />

  if (!profile) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d85a30', fontFamily: 'var(--font-title)' }}>
      Profil introuvable. Réessaie.
    </div>
  )

  return <GamePage user={session.user} profile={profile} onProfileUpdate={setProfile} />
}
