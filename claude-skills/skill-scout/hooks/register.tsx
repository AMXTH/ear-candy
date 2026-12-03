import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Candidate, CandidateKind } from '../types'
import { makeCandidate, type FlagInput } from './flag'

const PANE = 'skill-scout'
const TOOL = 'mcp__skill-scout__flag_candidate'
const STORE_KEY = 'candidates'

// Change a shape tag when its fields change: an older stored value is then read as absent.
const candidates = atom({ plugin: 'skill-scout', key: 'candidates' } as const, [] as Candidate[], { shape: 'candidates-1' })
const openId = atom({ plugin: 'skill-scout', key: 'openId' } as const, null as string | null)
const filter = atom({ plugin: 'skill-scout', key: 'filter' } as const, 'new' as 'new' | 'saved' | 'done' | 'all')

/** Ideas already built in the conversation that made this mod: marked done once. */
const BUILT = ['Phone screenshot review loop', 'Web Audio sampled-instrument engine']

/** Seeds from the conversation that created this mod, so the pane is useful on first open. */
const SEEDS: Omit<Candidate, 'id' | 'at' | 'status'>[] = [
  {
    title: 'Phone screenshot review loop',
    kind: 'skill',
    summary: 'A routine for checking UI work visually: script Playwright to open each screen at phone sizes (390×844 and landscape), drive it into a meaningful state, capture, stitch several shots into one contact sheet, and review against references before calling work done.',
    why: 'We wrote the same screenshot-and-stitch scripts more than a dozen times while building Ear Candy.',
    evidence: 'Ear Candy build: gallery, deck, every game, notation, surfaces, wallet map, dev tools all checked this way.',
  },
  {
    title: 'Procedural ear-training round generators',
    kind: 'skill',
    summary: 'Patterns for generating musically correct practice rounds from rules (seeded RNG, level tables, contour/interval/chord/progression helpers, judge functions with partial credit) plus the test style that proves each generator.',
    why: 'Every Ear Candy game repeated the same generate → judge → test shape; future music apps would reuse it.',
    evidence: '34 games and 30 notation exercises built on one GameDef/ExerciseDef pattern.',
  },
  {
    title: 'Web Audio sampled-instrument engine',
    kind: 'skill',
    summary: 'How to ship a professional sampled instrument in a web app: free multi-velocity samples from npm, a sampler with velocity layers and fallbacks, release samples kept quiet and cancelled with playback, iOS gesture unlock and playback audio session, exclusive playback, reverb send kept dry for tests.',
    why: 'Several hard-won fixes (pedal noise, iOS silence, overlapping playback) would otherwise be rediscovered.',
    evidence: 'Ear Candy issues #4, #6 and the review fixes for audio unlock.',
  },
]

// The session's list; module variables start over on a reload, $.store and $.state do not.
let cache: Candidate[] = []

async function save($: EngineInterface, list: Candidate[]): Promise<void> {
  cache = list
  await update($, candidates, () => list)
  await $.store.set(STORE_KEY, list)
}

const newId = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const stored = (await $.store.get(STORE_KEY)) as Candidate[] | undefined
    const seeded = (await $.store.get('seeded')) as boolean | undefined
    let list = Array.isArray(stored) ? stored : []
    if (!seeded) {
      const now = await $.clock.now()
      list = [...SEEDS.map((s, i) => ({ ...s, id: `seed-${i}`, at: now, status: 'new' as const })), ...list]
      await $.store.set('seeded', true)
    }
    if (!(await $.store.get('built-1'))) {
      list = list.map(c => (BUILT.includes(c.title) ? { ...c, status: 'done' as const } : c))
      await $.store.set('built-1', true)
    }
    await save($, list)

    await $.tool.register({
      name: 'flag_candidate',
      description:
        'Flag something from this conversation as a candidate for a reusable skill, a mod, or an improvement to an existing skill. ' +
        'It appears in the Skill Scout pane for the person to build, refine, save for later or delete. ' +
        'Flag when the same multi-step work has been done two or more times, when a non-obvious technique or fix was discovered, ' +
        'or when a correction the person made would apply to future work. Do not flag one-offs or anything already listed.',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short name, 2-6 words' },
          kind: { type: 'string', enum: ['skill', 'mod', 'improvement'], description: 'skill: reusable know-how; mod: a change to Claude\'s interface or behavior; improvement: add to an existing skill' },
          summary: { type: 'string', description: 'What the skill or mod would do, 1-3 sentences, plain words' },
          why: { type: 'string', description: 'Why it is worth keeping: the repetition or discovery observed' },
          evidence: { type: 'string', description: 'Where in the conversation it came up' },
          related: { type: 'string', description: 'For improvements: the existing skill or mod name' },
        },
        required: ['title', 'kind', 'summary', 'why'],
      },
      isDeferred: false,
    })

    await $.command.register({ name: 'skill-scout', description: 'Open the Skill Scout pane of flagged skill and mod ideas' })
    void $.ui.open({ id: PANE, title: 'Skill Scout' })
    return next(e)
  })

  on('command.run', { command: 'skill-scout' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Skill Scout' })
    return { text: 'Skill Scout opened.' }
  })

  on('tool.run', { tool: TOOL }, async ($, e) => {
    const out = makeCandidate(cache, e as unknown as FlagInput, newId(), await $.clock.now())
    if (out.kind === 'invalid') return { deny: out.reason }
    if (out.kind === 'duplicate') return { result: `Already listed: ${out.title}. Nothing added.` }
    await save($, [out.item, ...cache])
    $.ui.toast(`Skill Scout: flagged "${out.item.title}"`)
    return { result: `Flagged "${out.item.title}" as a ${out.item.kind} candidate in the Skill Scout pane.` }
  })

  on('prompt.compose', async ($, e, next) => {
    const out = await next(e)
    const listed = cache.length ? `Already listed (do not flag again): ${cache.map(c => c.title).join('; ')}.` : 'Nothing is listed yet.'
    return {
      sections: [
        ...out.sections,
        {
          id: 'skill-scout:watch',
          scope: 'session',
          text:
            'Skill Scout is installed. While working, notice (1) multi-step work done two or more times in this conversation, ' +
            '(2) non-obvious techniques, fixes or discoveries worth reusing, and (3) corrections from the person that should apply to future work. ' +
            'When one is clear, call flag_candidate once for it, then carry on; mention it in one short line at most. ' +
            'Flag sparingly, a few per conversation at most, and only things that would save real effort later. ' +
            listed,
        },
      ],
    }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const list = await read($, candidates)
    const open = await read($, openId)
    const view = await read($, filter)
    const bucket = (c: Candidate) => (c.status === 'saved' ? 'saved' : c.status === 'done' ? 'done' : 'new')
    const shown = list.filter(c => view === 'all' || bucket(c) === view)
    const count = (s: 'new' | 'saved' | 'done') => list.filter(c => bucket(c) === s).length
    const tag = (k: CandidateKind) => (k === 'skill' ? 'Skill' : k === 'mod' ? 'Mod' : 'Improve')

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" gap={1}>
          <Button key="f-new" variant={view === 'new' ? 'primary' : undefined} onPress={() => update($, filter, () => 'new' as const)}>New {count('new')}</Button>
          <Button key="f-saved" variant={view === 'saved' ? 'primary' : undefined} onPress={() => update($, filter, () => 'saved' as const)}>Later {count('saved')}</Button>
          <Button key="f-done" variant={view === 'done' ? 'primary' : undefined} onPress={() => update($, filter, () => 'done' as const)}>Done {count('done')}</Button>
          <Button key="f-all" variant={view === 'all' ? 'primary' : undefined} onPress={() => update($, filter, () => 'all' as const)}>All</Button>
        </Box>
        {shown.length === 0 && <Text dimColor>Nothing here yet. Candidates appear as repeated work or new discoveries come up.</Text>}
        {shown.map(c => (
          <Box key={c.id} flexDirection="column" borderStyle="round" paddingX={1}>
            <Button key={`t-${c.id}`} onPress={() => update($, openId, cur => (cur === c.id ? null : c.id))}>
              {tag(c.kind)} · {c.title}{c.status === 'building' ? ' (building)' : c.status === 'done' ? ' ✓' : ''}
            </Button>
            {open === c.id && (
              <Box flexDirection="column" gap={1}>
                <Text>{c.summary}</Text>
                {c.why ? <Text dimColor>Why: {c.why}</Text> : null}
                {c.evidence ? <Text dimColor>Seen in: {c.evidence}</Text> : null}
                {c.related ? <Text dimColor>Builds on: {c.related}</Text> : null}
                <Box flexDirection="row" gap={1}>
                  <Button
                    key={`go-${c.id}`}
                    variant="primary"
                    onPress={async () => {
                      await save($, cache.map(x => (x.id === c.id ? { ...x, status: 'building' as const } : x)))
                      const how = c.kind === 'mod' ? 'Use the plugin-authoring guide.' : 'Use the skill-creator guide.'
                      const verb = c.kind === 'improvement' && c.related ? `Add this to the existing ${c.related}` : `Create the ${c.kind}`
                      await $.prompt.submit({
                        text: `${verb} "${c.title}" from Skill Scout.\n\nWhat it should do: ${c.summary}\nWhy: ${c.why}\nSeen in: ${c.evidence}\n\n${how} Show me the draft before installing it.`,
                        consent: `Pressed Build on "${c.title}" in Skill Scout`,
                      })
                    }}
                  >
                    {c.kind === 'improvement' ? 'Add to skill' : 'Build it'}
                  </Button>
                  <Button
                    key={`refine-${c.id}`}
                    onPress={() => $.prompt.fill({ text: `About the Skill Scout idea "${c.title}": `, mode: 'replace' })}
                  >
                    Discuss
                  </Button>
                  {c.status !== 'done' ? (
                    <Button key={`done-${c.id}`} onPress={() => save($, cache.map(x => (x.id === c.id ? { ...x, status: 'done' as const } : x)))}>Done</Button>
                  ) : null}
                  {c.status !== 'saved' ? (
                    <Button key={`save-${c.id}`} onPress={() => save($, cache.map(x => (x.id === c.id ? { ...x, status: 'saved' as const } : x)))}>Later</Button>
                  ) : (
                    <Button key={`unsave-${c.id}`} onPress={() => save($, cache.map(x => (x.id === c.id ? { ...x, status: 'new' as const } : x)))}>Back to new</Button>
                  )}
                  <Button key={`del-${c.id}`} onPress={() => save($, cache.filter(x => x.id !== c.id))}>Delete</Button>
                </Box>
              </Box>
            )}
          </Box>
        ))}
      </Box>
    )
  })
}
