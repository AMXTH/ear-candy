export type CandidateKind = 'skill' | 'mod' | 'improvement'
export type CandidateStatus = 'new' | 'saved' | 'building' | 'done'
export type Candidate = {
  id: string
  title: string
  kind: CandidateKind
  summary: string
  why: string
  evidence: string
  related?: string
  status: CandidateStatus
  at: number
}

declare module 'claude-code' {
  interface PluginState {
    'skill-scout': {
      candidates: Shaped<Candidate[]>
      openId: string | null
      filter: 'new' | 'saved' | 'done' | 'all'
    }
  }
}
