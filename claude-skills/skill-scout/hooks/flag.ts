import type { Candidate, CandidateKind } from '../types'

export type FlagInput = { title?: unknown; kind?: unknown; summary?: unknown; why?: unknown; evidence?: unknown; related?: unknown }
export type FlagOutcome = { kind: 'added'; item: Candidate } | { kind: 'duplicate'; title: string } | { kind: 'invalid'; reason: string }

/** Validates a flag from the model and builds the candidate, refusing duplicates by title. */
export function makeCandidate(list: readonly Candidate[], input: FlagInput, id: string, now: number): FlagOutcome {
  const title = String(input.title ?? '').trim().slice(0, 80)
  const summary = String(input.summary ?? '').trim()
  if (!title || !summary) return { kind: 'invalid', reason: 'A candidate needs a title and a summary.' }
  if (list.some(c => c.title.toLowerCase() === title.toLowerCase())) return { kind: 'duplicate', title }
  const k = String(input.kind)
  const kind: CandidateKind = k === 'mod' || k === 'improvement' ? k : 'skill'
  return {
    kind: 'added',
    item: {
      id,
      title,
      kind,
      summary: summary.slice(0, 1200),
      why: String(input.why ?? '').slice(0, 600),
      evidence: String(input.evidence ?? '').slice(0, 600),
      related: input.related ? String(input.related).slice(0, 80) : undefined,
      status: 'new',
      at: now,
    },
  }
}
