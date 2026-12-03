import { expect, test } from 'claude-code/testing'
import { levelFor, meter, money } from './advice'

const PANE = {
  plugin: 'session-gauge',
  component: 'Pane',
  requestId: 'session-gauge',
  props: { title: 'Session', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

const usage = (percent: number, usd: number) => ({
  startedAt: 0,
  context: { tokens: percent * 4000, window: 400000, percent },
  rateLimits: [{ kind: 'five_hour', percentUsed: 12 }],
  cost: { usd },
})

function wire(on: Parameters<Parameters<typeof test>[1]>[1], u: ReturnType<typeof usage>) {
  on('command.register', (_, e) => ({ value: { command: (e as { name: string }).name } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.usage', () => ({ value: u }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
}

test('levels follow context fill and compactions', () => {
  expect(levelFor(10, 0)).toBe('ok')
  expect(levelFor(50, 0)).toBe('soon')
  expect(levelFor(10, 1)).toBe('soon')
  expect(levelFor(75, 0)).toBe('now')
  expect(levelFor(20, 2)).toBe('now')
  expect(meter(50, 10)).toBe('■■■■■□□□□□')
  expect(money(91.4)).toBe('$91')
  expect(money(0.42)).toBe('$0.42')
})

test('the pane shows fill, cost, limits and the usage link on every surface', async ($, on) => {
  wire(on, usage(36, 91.4))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /36%/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /\$91/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /5-hour limit: 12% used/ })).toBeTruthy()
    expect(await ui.find({ type: 'Button', text: /Write handoff/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('a long session adds advice to the system prompt', async ($, on) => {
  wire(on, usage(80, 120))
  on('prompt.compose', () => ({ sections: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const out = await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: ['desktop'], tools: [], outputStyle: null, traits: [], sections: [] } as never)
  expect(out.sections.some(s => s.id === 'session-gauge:advice' && /fresh session/.test(s.text))).toBe(true)
})

test('a short session leaves the system prompt alone', async ($, on) => {
  wire(on, usage(10, 2))
  on('prompt.compose', () => ({ sections: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const out = await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: ['desktop'], tools: [], outputStyle: null, traits: [], sections: [] } as never)
  expect(out.sections).toHaveLength(0)
})
