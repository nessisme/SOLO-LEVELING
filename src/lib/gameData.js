export const RANKS = [
  { name: 'Rang E', title: 'Débutant',           xpNeeded: 100,   color: '#888780', bg: '#F1EFE8' },
  { name: 'Rang D', title: 'Apprenti',            xpNeeded: 250,   color: '#3B6D11', bg: '#EAF3DE' },
  { name: 'Rang C', title: 'Chasseur confirmé',   xpNeeded: 500,   color: '#185FA5', bg: '#E6F1FB' },
  { name: 'Rang B', title: 'Élite',               xpNeeded: 1000,  color: '#854F0B', bg: '#FAEEDA' },
  { name: 'Rang A', title: 'Maître chasseur',     xpNeeded: 2000,  color: '#993C1D', bg: '#FAECE7' },
  { name: 'Rang S', title: 'Monarque des Ombres', xpNeeded: 99999, color: '#534AB7', bg: '#EEEDFE' },
]

export const BASE_QUESTS = [
  { id: 'pushups', icon: '💪', name: '100 pompes',      desc: 'Séries de 20 — repos 60s', xp: 30, stat: 'str', sets: 5 },
  { id: 'squats',  icon: '🦵', name: '100 squats',      desc: 'Gardez le dos droit',       xp: 25, stat: 'agi', sets: 5 },
  { id: 'situps',  icon: '🔥', name: '100 abdominaux',  desc: 'Expiration en montant',     xp: 20, stat: 'endurance', sets: 5 },
  { id: 'run',     icon: '🏃', name: 'Course 5 km',     desc: 'Rythme régulier',           xp: 40, stat: 'endurance', sets: 1 },
  { id: 'plank',   icon: '🧱', name: 'Planche 3 min',   desc: 'Gainage total',             xp: 15, stat: 'str', sets: 3 },
]

export const BONUS_POOL = [
  { icon: '⚡', name: 'Sprint x10',            desc: '10 sprints de 30m',       xp: 35, stat: 'agi', sets: 2, diff: 'Difficile' },
  { icon: '🤸', name: 'Burpees x50',           desc: 'Enchaînement complet',    xp: 45, stat: 'endurance', sets: 5, diff: 'Extrême' },
  { icon: '🧗', name: 'Escaliers x5',          desc: 'Montées et descentes',    xp: 30, stat: 'endurance', sets: 5, diff: 'Moyen' },
  { icon: '🏋️', name: 'Dips x60',             desc: 'Entre deux chaises',      xp: 28, stat: 'str', sets: 4, diff: 'Difficile' },
  { icon: '🤼', name: 'Mountain climbers x100',desc: 'Rythme explosif',         xp: 32, stat: 'agi', sets: 4, diff: 'Difficile' },
  { icon: '🦅', name: 'Jumping jacks x200',    desc: 'Cardio pur',              xp: 22, stat: 'endurance', sets: 4, diff: 'Moyen' },
  { icon: '🐉', name: 'Dragon flag x20',       desc: 'Gainage avancé',          xp: 50, stat: 'str', sets: 4, diff: 'Légendaire' },
  { icon: '🥷', name: 'Shadow boxing 5 min',   desc: 'Enchaînements fluides',   xp: 25, stat: 'agi', sets: 3, diff: 'Moyen' },
  { icon: '🔱', name: 'Pike push-ups x40',     desc: 'Force des épaules',       xp: 30, stat: 'str', sets: 4, diff: 'Difficile' },
]

export const BOSSES = [
  { name: 'Gobelins du Sommeil', desc: 'Portail rang E', icon: '👺', maxHp: 100, dmg: 20 },
  { name: 'Ours de la Paresse',  desc: 'Portail rang D', icon: '🐻', maxHp: 200, dmg: 25 },
  { name: "Dragon de l'Inertie", desc: 'Portail rang C', icon: '🐉', maxHp: 400, dmg: 30 },
]

export const ACHIEVEMENTS = [
  { id: 'first',   name: 'Premier Pas',      desc: 'Compléter la première quête',     icon: '⚡', cond: s => s.total_completed >= 1 },
  { id: 'streak3', name: 'Volonté de Fer',   desc: '3 quêtes complétées',             icon: '🔱', cond: s => s.total_completed >= 3 },
  { id: 'allday',  name: 'Journée Parfaite', desc: '5 quêtes complétées',             icon: '👑', cond: s => s.total_completed >= 5 },
  { id: 'rankup',  name: 'Éveil',            desc: 'Atteindre le rang D',             icon: '🌟', cond: s => s.rank_index >= 1 },
  { id: 'boss1',   name: 'Gobelin Slayer',   desc: 'Vaincre le premier boss',         icon: '⚔️', cond: s => s.boss_defeated >= 1 },
  { id: 'bonus1',  name: 'Chasseur Bonus',   desc: 'Compléter une quête bonus',       icon: '🎲', cond: s => s.bonus_completed >= 1 },
  { id: 'bonus3',  name: 'Maître du Chaos',  desc: 'Compléter 3 quêtes bonus',        icon: '🌀', cond: s => s.bonus_completed >= 3 },
]

export function getRankInfo(rankIndex) {
  return RANKS[Math.min(rankIndex, RANKS.length - 1)]
}

export function getXpProgress(xp, rankIndex) {
  let total = 0
  for (let i = 0; i < rankIndex; i++) total += RANKS[i].xpNeeded
  const needed = RANKS[rankIndex].xpNeeded
  const current = Math.max(0, xp - total)
  const pct = Math.min(100, Math.round((current / needed) * 100))
  return { current, needed, pct }
}
