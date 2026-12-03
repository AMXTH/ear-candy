import type { Level } from '../types'

/** Heads-up from 45% of the window or after one compaction; recommend a new session from 70% or after two. */
export const SOON = 45
export const NOW = 70

export function levelFor(percent: number | null, compactions: number): Level {
  const p = percent ?? 0
  if (p >= NOW || compactions >= 2) return 'now'
  if (p >= SOON || compactions >= 1) return 'soon'
  return 'ok'
}

const rank: Record<Level, number> = { ok: 0, soon: 1, now: 2 }
export const rose = (from: Level, to: Level) => rank[to] > rank[from]

export const money = (usd: number | null) => (usd === null ? '–' : usd >= 10 ? `$${usd.toFixed(0)}` : `$${usd.toFixed(2)}`)
export const kTokens = (n: number | null) => (n === null ? '–' : `${Math.round(n / 1000)}k`)

/** A text meter that reads on every surface: ■■■■□□□□□□ */
export const meter = (percent: number | null, width = 20) => {
  const filled = Math.round(((percent ?? 0) / 100) * width)
  return '■'.repeat(filled) + '□'.repeat(Math.max(0, width - filled))
}

export const limitName = (kind: string) =>
  kind === 'five_hour' ? '5-hour limit' : kind === 'seven_day' ? 'Weekly limit' : kind.replace(/_/g, ' ')

export const HANDOFF_PROMPT =
  'This conversation is getting long. Write a handoff so we can continue in a fresh session on the same project:\n' +
  '1. Create or update HANDOFF.md at the repository root: where the project stands, decisions made and why, ' +
  'open and pending tasks in priority order, where everything lives (branches, deploy, skills, mods and how to reinstall them), ' +
  'my preferences and corrections, known issues, and the first thing to do next.\n' +
  '2. Make sure every mod and skill source worth keeping is committed to the repository (the container is temporary).\n' +
  '3. Commit and push.\n' +
  '4. Give me a short opening message to paste into the new session that points it at HANDOFF.md.'

export const USAGE_URL = 'https://claude.ai/settings/usage'
