import { expect, test } from 'claude-code/testing'
import { makeCandidate } from './flag'

const PANE = {
  plugin: 'skill-scout',
  component: 'Pane',
  requestId: 'skill-scout',
  props: { title: 'Skill Scout', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

test('first start seeds ideas and the pane lists them on every surface', async ($, on) => {
  const store = new Map<string, unknown>()
  on('store.get', (_, e) => ({ value: store.get((e as { key: string }).key) }))
  on('store.set', (_, e) => {
    const { key, value } = e as { key: string; value: unknown }
    store.set(key, value)
    return { value: undefined }
  })
  on('clock.now', () => ({ value: 1000 }))
  on('command.register', () => ({ value: { command: 'skill-scout' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__skill-scout__flag_candidate', dispose: async () => {} } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(Array.isArray(store.get('candidates'))).toBe(true)
  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Button', text: /Phone screenshot review loop/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('flags are validated and duplicates refused', () => {
  const a = makeCandidate([], { title: 'Deploy checklist', kind: 'mod', summary: 'Ship a PWA', why: 'twice' }, 'x', 5)
  expect(a.kind).toBe('added')
  if (a.kind !== 'added') return
  expect(a.item.kind).toBe('mod')
  expect(makeCandidate([a.item], { title: 'deploy CHECKLIST', summary: 's' }, 'y', 6).kind).toBe('duplicate')
  expect(makeCandidate([], { title: '', summary: 's' }, 'z', 7).kind).toBe('invalid')
  const b = makeCandidate([], { title: 'Odd', kind: 'weird', summary: 's' }, 'w', 8)
  expect(b.kind === 'added' && b.item.kind).toBe('skill')
})
