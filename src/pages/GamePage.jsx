import React, { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import {
  RANKS, BASE_QUESTS, BONUS_POOL, BOSSES, ACHIEVEMENTS,
  getRankInfo, getXpProgress
} from '../lib/gameData'

export default function GamePage({ user, profile: initProfile, onProfileUpdate }) {
  const [profile, setProfile] = useState(initProfile)
  const [quests, setQuests] = useState(() => {
    try { const s = JSON.parse(initProfile.quests_state || '[]'); return s.length ? s : BASE_QUESTS.map(q => ({ ...q, setDone: 0 })) }
    catch { return BASE_QUESTS.map(q => ({ ...q, setDone: 0 })) }
  })
  const [bonusQuests, setBonusQuests] = useState(() => {
    try { return JSON.parse(initProfile.bonus_quests || '[]') } catch { return [] }
  })
  const [achievements, setAchievements] = useState(() => {
    try { return JSON.parse(initProfile.achievements || '[]') } catch { return [] }
  })
  const [tab, setTab] = useState('quests')
  const [notif, setNotif] = useState(null)
  const [editName, setEditName] = useState(false)
  const [nameVal, setNameVal] = useState(profile.username || '')
  const [saving, setSaving] = useState(false)

  const showNotif = useCallback((msg) => {
    setNotif(msg)
    setTimeout(() => setNotif(null), 3000)
  }, [])

  async function saveProfile(updates) {
    setSaving(true)
    const { data } = await supabase.from('profiles').update(updates).eq('id', user.id).select().single()
    if (data) { setProfile(data); onProfileUpdate(data) }
    setSaving(false)
    return data
  }

  async function gainXpAndSave(amount, stat, newQuests, newBonus, newProf) {
    let p = { ...newProf }
    p.xp = (p.xp || 0) + amount
    if (stat === 'str') p.str = (p.str || 10) + 1
    else if (stat === 'agi') p.agi = (p.agi || 10) + 1
    else if (stat === 'endurance') p.endurance = (p.endurance || 10) + 1
    // rank up check
    let total = 0
    for (let i = 0; i < RANKS.length - 1; i++) {
      total += RANKS[i].xpNeeded
      if (p.xp >= total && p.rank_index === i) {
        p.rank_index = i + 1
        setTimeout(() => showNotif('RANG SUPÉRIEUR — ' + RANKS[p.rank_index].name + ' !'), 400)
      }
    }
    // check achievements
    const newAch = [...achievements]
    ACHIEVEMENTS.forEach(a => {
      if (!newAch.includes(a.id) && a.cond(p)) {
        newAch.push(a.id)
        setTimeout(() => showNotif('Titre obtenu : ' + a.name + ' ' + a.icon), 700)
      }
    })
    setAchievements(newAch)
    p.quests_state = JSON.stringify(newQuests)
    p.bonus_quests = JSON.stringify(newBonus)
    p.achievements = JSON.stringify(newAch)
    setProfile(p)
    await saveProfile(p)
    return p
  }

  async function doSet(idx, isBonus) {
    let newQuests = [...quests]
    let newBonus = [...bonusQuests]
    let p = { ...profile }
    const q = isBonus ? { ...newBonus[idx] } : { ...newQuests[idx] }
    if (q.setDone >= q.sets) return
    q.setDone++
    if (isBonus) newBonus[idx] = q; else newQuests[idx] = q
    setQuests(newQuests); setBonusQuests(newBonus)

    if (q.setDone >= q.sets) {
      p.total_completed = (p.total_completed || 0) + 1
      if (isBonus) p.bonus_completed = (p.bonus_completed || 0) + 1
      // boss damage
      const boss = BOSSES[p.boss_index || 0]
      p.boss_hp = Math.max(0, (p.boss_hp ?? boss.maxHp) - boss.dmg)
      if (p.boss_hp === 0) {
        p.boss_defeated = (p.boss_defeated || 0) + 1
        if ((p.boss_index || 0) < BOSSES.length - 1) {
          p.boss_index = (p.boss_index || 0) + 1
          p.boss_hp = BOSSES[p.boss_index].maxHp
        }
        setTimeout(() => showNotif('BOSS VAINCU — ' + boss.name + ' !'), 300)
      }
      showNotif('Quête accomplie ! +' + q.xp + ' XP')
      await gainXpAndSave(q.xp, q.stat, newQuests, newBonus, p)
    } else {
      await saveProfile({ quests_state: JSON.stringify(newQuests), bonus_quests: JSON.stringify(newBonus) })
    }
  }

  function generateBonus() {
    const used = bonusQuests.map(b => b.name)
    const avail = BONUS_POOL.filter(b => !used.includes(b.name))
    if (!avail.length) { showNotif('Toutes les quêtes bonus invoquées !'); return }
    const pick = avail[Math.floor(Math.random() * avail.length)]
    const newBonus = [...bonusQuests, { ...pick, setDone: 0 }]
    setBonusQuests(newBonus)
    showNotif('Quête bonus : ' + pick.name + ' (' + pick.diff + ')')
    saveProfile({ bonus_quests: JSON.stringify(newBonus) })
  }

  async function saveName() {
    if (!nameVal.trim()) return
    await saveProfile({ username: nameVal.trim() })
    setEditName(false)
    showNotif('Nom mis à jour : ' + nameVal.trim())
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  const rank = getRankInfo(profile.rank_index || 0)
  const { current: xpCurrent, needed: xpNeeded, pct: xpPct } = getXpProgress(profile.xp || 0, profile.rank_index || 0)
  const boss = BOSSES[Math.min(profile.boss_index || 0, BOSSES.length - 1)]
  const bossHp = profile.boss_hp ?? boss.maxHp
  const bossPct = Math.round((bossHp / boss.maxHp) * 100)

  return (
    <div style={s.wrap}>
      {/* Notif */}
      {notif && <div style={s.notif} className="fadeIn">{notif}</div>}

      {/* Header */}
      <div style={s.header}>
        <div style={s.sysBadge}>SYSTEME DE CHASSE</div>
        {editName ? (
          <div style={s.nameEdit}>
            <input style={s.nameInput} value={nameVal} onChange={e => setNameVal(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && saveName()} autoFocus maxLength={20} />
            <button style={s.nameBtn} onClick={saveName}>✓</button>
            <button style={{ ...s.nameBtn, background: 'transparent', color: 'var(--text3)' }} onClick={() => setEditName(false)}>✕</button>
          </div>
        ) : (
          <h1 style={s.playerName} onClick={() => setEditName(true)}>
            {profile.username || 'Chasseur'} <span style={s.editIcon}>✏️</span>
          </h1>
        )}
        <p style={s.playerTitle}>{rank.name} — {rank.title}</p>
        <button style={s.logoutBtn} onClick={handleLogout}>Déconnexion</button>
      </div>

      {/* XP Bar */}
      <div style={s.xpCard}>
        <div style={s.xpTop}>
          <span style={s.xpLabel}>Progression</span>
          <span style={{ ...s.rankBadge, color: rank.color, borderColor: rank.color + '55', background: rank.color + '18' }}>{rank.name}</span>
        </div>
        <div style={s.barBg}><div style={{ ...s.barFill, width: xpPct + '%' }} /></div>
        <div style={s.xpSub}>{xpCurrent} / {xpNeeded} XP</div>
      </div>

      {/* Stats */}
      <div style={s.statsRow}>
        {[['Force', profile.str || 10], ['Agilité', profile.agi || 10], ['Endurance', profile.endurance || 10]].map(([lbl, val]) => (
          <div key={lbl} style={s.statCard}>
            <div style={s.statVal}>{val}</div>
            <div style={s.statLbl}>{lbl}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        {['quests', 'boss', 'leaderboard', 'achievements'].map(t => (
          <button key={t} style={{ ...s.tab, ...(tab === t ? s.tabActive : {}) }} onClick={() => setTab(t)}>
            {{ quests: 'Quêtes', boss: 'Boss', leaderboard: 'Classement', achievements: 'Titres' }[t]}
          </button>
        ))}
      </div>

      {/* Quests tab */}
      {tab === 'quests' && (
        <div className="fadeIn">
          <div style={s.sectionTitle}>Quêtes du jour</div>
          {quests.map((q, i) => <QuestCard key={q.id} q={q} isBonus={false} idx={i} onSet={doSet} />)}
          <div style={s.sectionTitle}>Quêtes bonus</div>
          <button style={s.invokeBtn} onClick={generateBonus}>Invoquer une quête bonus ⚡</button>
          {bonusQuests.map((q, i) => <QuestCard key={i} q={q} isBonus={true} idx={i} onSet={doSet} />)}
        </div>
      )}

      {/* Boss tab */}
      {tab === 'boss' && (
        <div className="fadeIn">
          <div style={s.bossCard}>
            <div style={s.bossHeader}>
              <span style={s.bossIcon}>{boss.icon}</span>
              <div>
                <div style={s.bossName}>{boss.name}</div>
                <div style={s.bossSub}>{boss.desc}</div>
              </div>
            </div>
            <div style={{ ...s.barBg, height: '12px' }}>
              <div style={{ ...s.barFill, width: bossPct + '%', background: 'var(--red)' }} />
            </div>
            <div style={s.bossHp}>{bossHp} / {boss.maxHp} PV</div>
            <p style={{ color: 'var(--text3)', fontSize: '13px', marginTop: '10px' }}>
              Complète des quêtes pour infliger des dégâts.
            </p>
            {bossHp === 0 && <div style={s.bossDefeated}>BOSS ÉLIMINÉ</div>}
          </div>
        </div>
      )}

      {/* Leaderboard tab */}
      {tab === 'leaderboard' && (
        <div className="fadeIn">
          <LeaderboardInline currentUserId={user.id} />
        </div>
      )}

      {/* Achievements tab */}
      {tab === 'achievements' && (
        <div className="fadeIn">
          <div style={s.sectionTitle}>Titres obtenus</div>
          {ACHIEVEMENTS.map(a => (
            <div key={a.id} style={{ ...s.achRow, opacity: achievements.includes(a.id) ? 1 : 0.35 }}>
              <span style={s.achIcon}>{a.icon}</span>
              <div>
                <div style={s.achName}>{a.name}</div>
                <div style={s.achDesc}>{a.desc}</div>
              </div>
              {achievements.includes(a.id) && <span style={s.achCheck}>✓</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function QuestCard({ q, isBonus, idx, onSet }) {
  const done = q.setDone >= q.sets
  const pct = Math.round((q.setDone / q.sets) * 100)
  const accentColor = isBonus ? 'var(--gold)' : 'var(--purple)'
  return (
    <div style={{ ...s.questCard, ...(isBonus ? s.questBonus : {}), opacity: done ? 0.5 : 1 }} className="fadeIn">
      <div style={s.questTop}>
        <div style={{ ...s.questIcon, background: isBonus ? 'rgba(250,199,117,0.15)' : 'rgba(127,119,221,0.15)' }}>
          <span style={{ fontSize: '18px' }}>{q.icon}</span>
        </div>
        <div style={s.questInfo}>
          {isBonus && q.diff && <span style={{ ...s.diffTag, background: diffColor(q.diff).bg, color: diffColor(q.diff).text }}>{q.diff}</span>}
          <div style={{ ...s.questName, textDecoration: done ? 'line-through' : 'none' }}>{q.name}</div>
          <div style={s.questDesc}>{q.desc}</div>
        </div>
        <div style={{ ...s.questXp, color: accentColor }}>+{q.xp} XP</div>
      </div>
      <div style={s.barBg}>
        <div style={{ ...s.barFill, width: pct + '%', background: accentColor }} />
      </div>
      <div style={s.barLabel}>
        <span>{q.setDone}/{q.sets} séries</span><span>{pct}%</span>
      </div>
      {!done
        ? <button style={{ ...s.completeBtn, ...(isBonus ? s.completeBtnBonus : {}) }} onClick={() => onSet(idx, isBonus)}>Série terminée ✓</button>
        : <div style={{ ...s.doneLabel, color: accentColor }}>QUÊTE ACCOMPLIE</div>
      }
    </div>
  )
}

function diffColor(diff) {
  const map = {
    'Facile':     { bg: 'rgba(29,158,117,0.15)',  text: '#1d9e75' },
    'Moyen':      { bg: 'rgba(127,119,221,0.15)', text: '#7f77dd' },
    'Difficile':  { bg: 'rgba(216,90,48,0.15)',   text: '#d85a30' },
    'Extrême':    { bg: 'rgba(212,83,126,0.15)',  text: '#d4537e' },
    'Légendaire': { bg: 'rgba(250,199,117,0.15)', text: '#fac775' },
  }
  return map[diff] || map['Moyen']
}

function LeaderboardInline({ currentUserId }) {
  const [players, setPlayers] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    supabase.from('profiles').select('id,username,xp,rank_index,boss_defeated')
      .order('xp', { ascending: false }).limit(20)
      .then(({ data }) => { setPlayers(data || []); setLoading(false) })
  }, [])
  if (loading) return <div style={{ color: 'var(--text2)', padding: '2rem', textAlign: 'center' }}>Chargement...</div>
  const medals = ['🥇', '🥈', '🥉']
  return (
    <div>
      <div style={s.sectionTitle}>Hall of Hunters</div>
      {players.map((p, i) => {
        const rank = getRankInfo(p.rank_index || 0)
        const isMe = p.id === currentUserId
        return (
          <div key={p.id} style={{ ...s.lbRow, ...(isMe ? s.lbRowMe : {}) }}>
            <div style={s.lbPos}>{i < 3 ? medals[i] : <span style={{ color: 'var(--text3)', fontSize: '13px', fontFamily: 'var(--font-title)' }}>#{i + 1}</span>}</div>
            <div style={s.lbAvatar}>{(p.username || '?')[0].toUpperCase()}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={s.lbName}>{p.username || 'Chasseur'}{isMe && <span style={s.meTag}>MOI</span>}</div>
              <div style={{ ...s.rankBadge, fontSize: '11px', color: rank.color, borderColor: rank.color + '44', background: rank.color + '18', display: 'inline-block', marginTop: '2px' }}>{rank.name} · {p.boss_defeated || 0} boss</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-title)', fontSize: '15px', fontWeight: 700, color: 'var(--purple2)' }}>{(p.xp || 0).toLocaleString()}</div>
              <div style={{ fontSize: '11px', color: 'var(--text3)' }}>XP</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

const s = {
  wrap: { maxWidth: '480px', margin: '0 auto', padding: '1rem 1rem 4rem' },
  notif: {
    position: 'sticky', top: '8px', zIndex: 99,
    background: '#26215c', color: '#cecbf6',
    padding: '10px 20px', borderRadius: '20px',
    fontSize: '13px', fontWeight: 600,
    textAlign: 'center', marginBottom: '12px',
    border: '1px solid var(--purple3)',
    fontFamily: 'var(--font-title)',
    letterSpacing: '0.5px',
  },
  header: { textAlign: 'center', paddingBottom: '1.25rem', borderBottom: '1px solid var(--border)', marginBottom: '1.25rem', position: 'relative' },
  sysBadge: {
    display: 'inline-block', background: 'rgba(127,119,221,0.12)',
    color: 'var(--purple2)', fontSize: '10px', fontFamily: 'var(--font-title)',
    letterSpacing: '2px', padding: '3px 12px', borderRadius: '20px',
    border: '1px solid var(--border2)', marginBottom: '10px',
  },
  playerName: {
    fontFamily: 'var(--font-title)', fontSize: '1.6rem', fontWeight: 700,
    color: 'var(--text)', cursor: 'pointer', letterSpacing: '1px',
    display: 'inline-flex', alignItems: 'center', gap: '8px',
  },
  editIcon: { fontSize: '14px', opacity: 0.5 },
  nameEdit: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', margin: '4px 0' },
  nameInput: {
    background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: '8px',
    color: 'var(--text)', fontSize: '15px', padding: '8px 12px',
    fontFamily: 'var(--font-title)', textAlign: 'center',
  },
  nameBtn: {
    background: 'var(--purple3)', color: '#fff', border: 'none',
    borderRadius: '6px', padding: '8px 12px', fontSize: '13px',
  },
  playerTitle: { color: 'var(--text2)', fontSize: '13px', marginTop: '4px' },
  logoutBtn: {
    position: 'absolute', top: 0, right: 0,
    background: 'transparent', color: 'var(--text3)',
    border: '1px solid var(--border)', borderRadius: '6px',
    fontSize: '12px', padding: '4px 10px',
  },
  xpCard: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '1rem',
  },
  xpTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' },
  xpLabel: { fontSize: '13px', color: 'var(--text2)' },
  rankBadge: {
    fontSize: '12px', fontWeight: 600, padding: '2px 10px',
    borderRadius: '20px', border: '1px solid',
  },
  barBg: { height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '20px', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: '20px', background: 'var(--purple)', transition: 'width 0.5s ease' },
  xpSub: { fontSize: '12px', color: 'var(--text3)', marginTop: '6px', textAlign: 'right' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: '8px', marginBottom: '1rem' },
  statCard: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: '10px', padding: '10px', textAlign: 'center',
  },
  statVal: { fontFamily: 'var(--font-title)', fontSize: '22px', fontWeight: 700, color: 'var(--purple2)' },
  statLbl: { fontSize: '12px', color: 'var(--text3)', marginTop: '2px' },
  tabs: { display: 'flex', gap: '2px', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', overflowX: 'auto' },
  tab: {
    background: 'transparent', color: 'var(--text3)',
    fontSize: '13px', fontWeight: 600, fontFamily: 'var(--font-main)',
    padding: '8px 12px', borderBottom: '2px solid transparent',
    marginBottom: '-1px', whiteSpace: 'nowrap', transition: 'color 0.2s',
  },
  tabActive: { color: 'var(--purple2)', borderBottomColor: 'var(--purple)' },
  sectionTitle: {
    fontSize: '11px', fontWeight: 700, color: 'var(--text3)',
    textTransform: 'uppercase', letterSpacing: '1.5px',
    marginBottom: '10px', marginTop: '4px', fontFamily: 'var(--font-title)',
  },
  questCard: {
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '8px',
  },
  questBonus: { borderColor: 'rgba(250,199,117,0.3)', background: 'rgba(250,199,117,0.04)' },
  questTop: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' },
  questIcon: {
    width: '38px', height: '38px', borderRadius: '10px',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  questInfo: { flex: 1, minWidth: 0 },
  questName: { fontSize: '15px', fontWeight: 600, color: 'var(--text)' },
  questDesc: { fontSize: '12px', color: 'var(--text3)', marginTop: '2px' },
  questXp: { fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-title)', marginLeft: 'auto', whiteSpace: 'nowrap' },
  barLabel: { display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text3)', marginTop: '4px' },
  completeBtn: {
    marginTop: '10px', fontSize: '12px', fontWeight: 600,
    padding: '6px 16px', borderRadius: '20px',
    background: 'rgba(127,119,221,0.15)', color: 'var(--purple2)',
    border: '1px solid var(--border2)', fontFamily: 'var(--font-main)',
    transition: 'background 0.2s',
  },
  completeBtnBonus: {
    background: 'rgba(250,199,117,0.15)', color: 'var(--gold)',
    borderColor: 'rgba(250,199,117,0.4)',
  },
  doneLabel: { fontSize: '12px', fontWeight: 700, marginTop: '8px', fontFamily: 'var(--font-title)', letterSpacing: '1px' },
  diffTag: {
    display: 'inline-block', fontSize: '10px', fontWeight: 600,
    padding: '1px 8px', borderRadius: '20px', marginBottom: '3px',
    fontFamily: 'var(--font-title)', letterSpacing: '0.5px',
  },
  invokeBtn: {
    width: '100%', padding: '12px',
    background: 'var(--bg3)', color: 'var(--purple2)',
    border: '1px solid var(--border2)', borderRadius: '10px',
    fontSize: '14px', fontWeight: 600, fontFamily: 'var(--font-title)',
    letterSpacing: '0.5px', marginBottom: '10px', transition: 'background 0.2s',
  },
  bossCard: {
    background: 'var(--bg2)', border: '1px solid rgba(127,119,221,0.4)',
    borderRadius: '12px', padding: '1.25rem',
  },
  bossHeader: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' },
  bossIcon: { fontSize: '32px' },
  bossName: { fontSize: '18px', fontWeight: 700, color: 'var(--text)', fontFamily: 'var(--font-title)' },
  bossSub: { fontSize: '12px', color: 'var(--text3)', marginTop: '2px' },
  bossHp: { fontSize: '12px', color: 'var(--text3)', marginTop: '6px' },
  bossDefeated: {
    marginTop: '12px', fontFamily: 'var(--font-title)',
    fontSize: '14px', fontWeight: 700, color: 'var(--purple2)', letterSpacing: '1px',
  },
  achRow: {
    display: 'flex', alignItems: 'center', gap: '12px',
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: '12px', padding: '12px 14px', marginBottom: '8px',
  },
  achIcon: { fontSize: '22px', flexShrink: 0 },
  achName: { fontSize: '14px', fontWeight: 600, color: 'var(--text)' },
  achDesc: { fontSize: '12px', color: 'var(--text3)', marginTop: '2px' },
  achCheck: { fontSize: '16px', color: 'var(--purple2)', marginLeft: 'auto' },
  lbRow: {
    display: 'flex', alignItems: 'center', gap: '10px',
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: '12px', padding: '10px 12px', marginBottom: '8px',
  },
  lbRowMe: { border: '1px solid var(--border2)', background: 'rgba(127,119,221,0.07)' },
  lbPos: { width: '28px', textAlign: 'center', fontSize: '18px', flexShrink: 0 },
  lbAvatar: {
    width: '38px', height: '38px', borderRadius: '50%',
    background: 'rgba(127,119,221,0.15)', border: '1px solid var(--border2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'var(--font-title)', fontSize: '14px', color: 'var(--purple2)', flexShrink: 0,
  },
  lbName: {
    fontSize: '14px', fontWeight: 600, color: 'var(--text)',
    display: 'flex', alignItems: 'center', gap: '6px',
  },
  meTag: {
    fontSize: '9px', fontFamily: 'var(--font-title)',
    background: 'var(--purple3)', color: '#fff',
    padding: '1px 6px', borderRadius: '20px', letterSpacing: '1px',
  },
}
