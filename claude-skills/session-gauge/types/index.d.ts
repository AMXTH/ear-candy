export type Level = 'ok' | 'soon' | 'now'
export type Gauge = {
  percent: number | null
  tokens: number | null
  window: number | null
  usd: number | null
  lastTurnUsd: number | null
  limits: { kind: string; percentUsed: number; resetsAt?: string }[]
}

declare module 'claude-code' {
  interface PluginState {
    'session-gauge': {
      gauge: Gauge
      compactions: number
      warned: Level
      bandHidden: boolean
    }
  }
}
