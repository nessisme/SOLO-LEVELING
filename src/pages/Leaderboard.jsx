import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getRankInfo, RANKS } from '../lib/gameData'

export default function Leaderboard({ currentUserId }) {
  const [players, setPlayers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('profiles')
        .select('id, username, xp, rank_index, boss_defeated')
        .order('xp', { ascending: false })
        .limit(50)
      setPlayers(data || [])
      setLoading(false)
    }
    load()
    const sub = supabase
      .channel('leaderboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, load)
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [])

  if (loading) return <div style={styles.loading}>Chargement du classement...</div>

  return (
    <div style={styles.wrap} className="fadeIn">
      <div style={styles.header}>
        <div style={styles.badge}>CLASSEMENT MONDIAL</div>
        <h2 style={styles.title}>Hall of Hunters</h2>
      </div>

      {players.length === 0 && (
        <div style={styles.empty}>Aucun chasseur encore enregistré.</div>
      )}

      {players.map((p, i) => {
        const rank = getRankInfo(p.rank_index || 0)
        const isMe = p.id === currentUserId
        const medals = ['🥇', '🥈', '🥉']
        return (
          <div key={p.id} style={{ ...styles.row, ...(isMe ? styles.rowMe : {}) }} className="fadeIn">
            <div style={styles.pos}>
              {i < 3 ? <span style={{ fontSize: '20px' }}>{medals[i]}</span>
                      : <span style={styles.posNum}>#{i + 1}</span>}
            </div>
            <div style={styles.avatar}>
              {(p.username || '?')[0].toUpperCase()}
            </div>
            <div style={styles.info}>
              <div style={styles.name}>
                {p.username || 'Chasseur'}
                {isMe && <span style={styles.meTag}>MOI</span>}
              </div>
              <div style={styles.rankTag}>
                <span style={{ ...styles.rankBadge, background: rank.bg + '22', color: rank.color, borderColor: rank.color + '55' }}>
                  {rank.name}
                </span>
                <span style={styles.sub}>· {p.boss_defeated || 0} boss vaincus</span>
              </div>
            </div>
            <div style={styles.xpWrap}>
              <div style={styles.xpVal}>{(p.xp || 0).toLocaleString()}</div>
              <div style={styles.xpLabel}>XP</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

const styles = {
  wrap: { padding: '0 0 2rem' },
  header: { textAlign: 'center', marginBottom: '1.5rem' },
  badge: {
    display: 'inline-block',
    background: 'rgba(250,199,117,0.1)',
    color: '#fac775',
    fontSize: '11px',
    fontFamily: 'var(--font-title)',
    letterSpacing: '2px',
    padding: '3px 12px',
    borderRadius: '20px',
    border: '1px solid rgba(250,199,117,0.3)',
    marginBottom: '8px',
  },
  title: {
    fontFamily: 'var(--font-title)',
    fontSize: '1.5rem',
    fontWeight: 700,
    color: 'var(--text)',
  },
  loading: { textAlign: 'center', color: 'var(--text2)', padding: '3rem' },
  empty: { textAlign: 'center', color: 'var(--text3)', padding: '2rem' },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    background: 'var(--bg2)',
    border: '1px solid var(--border)',
    borderRadius: '12px',
    padding: '12px 14px',
    marginBottom: '8px',
    transition: 'border-color 0.2s',
  },
  rowMe: {
    border: '1px solid var(--border2)',
    background: 'rgba(127,119,221,0.08)',
  },
  pos: { width: '32px', textAlign: 'center', flexShrink: 0 },
  posNum: {
    fontFamily: 'var(--font-title)',
    fontSize: '12px',
    color: 'var(--text3)',
  },
  avatar: {
    width: '40px', height: '40px',
    borderRadius: '50%',
    background: 'rgba(127,119,221,0.2)',
    border: '1px solid var(--border2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'var(--font-title)',
    fontSize: '14px',
    color: 'var(--purple2)',
    flexShrink: 0,
  },
  info: { flex: 1, minWidth: 0 },
  name: {
    fontSize: '15px',
    fontWeight: 600,
    color: 'var(--text)',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  meTag: {
    fontSize: '9px',
    fontFamily: 'var(--font-title)',
    background: 'var(--purple3)',
    color: '#fff',
    padding: '1px 6px',
    borderRadius: '20px',
    letterSpacing: '1px',
  },
  rankTag: { display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' },
  rankBadge: {
    fontSize: '11px',
    fontWeight: 600,
    padding: '1px 8px',
    borderRadius: '20px',
    border: '1px solid',
  },
  sub: { fontSize: '12px', color: 'var(--text3)' },
  xpWrap: { textAlign: 'right', flexShrink: 0 },
  xpVal: {
    fontFamily: 'var(--font-title)',
    fontSize: '16px',
    fontWeight: 700,
    color: 'var(--purple2)',
  },
  xpLabel: { fontSize: '11px', color: 'var(--text3)' },
}
