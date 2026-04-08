import React, { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AuthPage() {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    if (mode === 'signup') {
      const { data, error: err } = await supabase.auth.signUp({ email, password })
      if (err) { setError(err.message); setLoading(false); return }
      // Create profile
      if (data.user) {
        await supabase.from('profiles').insert({
          id: data.user.id,
          username: username || email.split('@')[0],
          xp: 0,
          rank_index: 0,
          str: 10, agi: 10, endurance: 10,
          total_completed: 0,
          boss_defeated: 0,
          bonus_completed: 0,
          boss_index: 0,
          boss_hp: 100,
          quests_state: JSON.stringify([]),
          bonus_quests: JSON.stringify([]),
          achievements: JSON.stringify([]),
        })
      }
      setMessage('Compte créé ! Vérifie ton email puis connecte-toi.')
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) setError(err.message)
    }
    setLoading(false)
  }

  return (
    <div style={styles.wrap}>
      <div style={styles.card} className="fadeIn">
        <div style={styles.badge}>SYSTEME DE CHASSE</div>
        <h1 style={styles.title}>SOLO<br/>LEVELING</h1>
        <p style={styles.sub}>Fitness RPG — {mode === 'login' ? 'Connexion' : 'Créer un compte'}</p>

        {error && <div style={styles.error}>{error}</div>}
        {message && <div style={styles.success}>{message}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          {mode === 'signup' && (
            <input
              style={styles.input}
              placeholder="Nom de chasseur"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          )}
          <input
            style={styles.input}
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
          <input
            style={styles.input}
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
          <button style={styles.btn} type="submit" disabled={loading}>
            {loading ? 'Chargement...' : mode === 'login' ? '⚡ Se connecter' : '⚡ Créer mon compte'}
          </button>
        </form>

        <p style={styles.toggle}>
          {mode === 'login' ? 'Pas encore chasseur ?' : 'Déjà un compte ?'}{' '}
          <span
            style={styles.link}
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(null); setMessage(null) }}
          >
            {mode === 'login' ? 'Créer un compte' : 'Se connecter'}
          </span>
        </p>
      </div>
    </div>
  )
}

const styles = {
  wrap: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
  },
  card: {
    background: 'var(--bg2)',
    border: '1px solid var(--border2)',
    borderRadius: '16px',
    padding: '2.5rem 2rem',
    width: '100%',
    maxWidth: '400px',
    textAlign: 'center',
    animation: 'glow 3s ease-in-out infinite',
  },
  badge: {
    display: 'inline-block',
    background: 'rgba(127,119,221,0.15)',
    color: 'var(--purple2)',
    fontSize: '11px',
    fontFamily: 'var(--font-title)',
    letterSpacing: '2px',
    padding: '4px 14px',
    borderRadius: '20px',
    border: '1px solid var(--border2)',
    marginBottom: '1.25rem',
  },
  title: {
    fontFamily: 'var(--font-title)',
    fontSize: '3rem',
    fontWeight: 900,
    lineHeight: 1.1,
    color: 'var(--text)',
    marginBottom: '0.5rem',
    letterSpacing: '2px',
  },
  sub: {
    color: 'var(--text2)',
    fontSize: '14px',
    marginBottom: '2rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '1.25rem',
  },
  input: {
    background: 'var(--bg3)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    color: 'var(--text)',
    fontSize: '15px',
    padding: '12px 16px',
    width: '100%',
    transition: 'border-color 0.2s',
  },
  btn: {
    background: 'var(--purple3)',
    color: '#fff',
    fontFamily: 'var(--font-title)',
    fontSize: '13px',
    fontWeight: 700,
    letterSpacing: '1px',
    padding: '13px',
    borderRadius: '8px',
    border: '1px solid var(--purple)',
    marginTop: '4px',
    transition: 'background 0.2s',
  },
  error: {
    background: 'rgba(216,90,48,0.15)',
    border: '1px solid rgba(216,90,48,0.4)',
    borderRadius: '8px',
    color: '#f09575',
    fontSize: '13px',
    padding: '10px',
    marginBottom: '1rem',
  },
  success: {
    background: 'rgba(29,158,117,0.15)',
    border: '1px solid rgba(29,158,117,0.4)',
    borderRadius: '8px',
    color: '#5dcaa5',
    fontSize: '13px',
    padding: '10px',
    marginBottom: '1rem',
  },
  toggle: {
    color: 'var(--text3)',
    fontSize: '13px',
  },
  link: {
    color: 'var(--purple2)',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
}
