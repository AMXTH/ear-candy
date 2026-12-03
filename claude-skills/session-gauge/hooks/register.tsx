import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionUsage } from 'claude-code'

import type { Gauge, Level } from '../types'
import { HANDOFF_PROMPT, NOW, SOON, USAGE_URL, kTokens, levelFor, limitName, meter, money, rose } from './advice'

const PANE = 'session-gauge'
const EMPTY: Gauge = { percent: null, tokens: null, window: null, usd: null, lastTurnUsd: null, limits: [] }

const gauge = atom({ plugin: 'session-gauge', key: 'gauge' } as const, EMPTY)
const compactions = atom({ plugin: 'session-gauge', key: 'compactions' } as const, 0)
const warned = atom({ plugin: 'session-gauge', key: 'warned' } as const, 'ok' as Level)
const bandHidden = atom({ plugin: 'session-gauge', key: 'bandHidden' } as const, false)

type Figures = Pick<SessionUsage, 'context' | 'rateLimits' | 'cost'>

async function take($: EngineInterface, u: Figures): Promise<void> {
  const before = await read($, gauge)
  const usd = u.cost?.usd ?? null
  const next: Gauge = {
    percent: u.context.percent ?? before.percent,
    tokens: u.context.tokens ?? before.tokens,
    window: u.context.window ?? before.window,
    usd,
    lastTurnUsd: usd !== null && before.usd !== null && usd > before.usd ? usd - before.usd : before.lastTurnUsd,
    limits: u.rateLimits.map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt })),
  }
  await update($, gauge, () => next)
  $.ui.status(`ctx ${next.percent ?? '–'}% · ${money(next.usd)} est`)

  const level = levelFor(next.percent, await read($, compactions))
  const was = await read($, warned)
  if (rose(was, level)) {
    await update($, warned, () => level)
    await update($, bandHidden, () => false)
    $.ui.toast(level === 'now' ? 'Long session: time to hand off to a fresh one' : 'Session is getting long')
  }
}

const handoff = ($: EngineInterface) =>
  $.prompt.submit({ text: HANDOFF_PROMPT, consent: 'Pressed "Write handoff" in Session gauge' })

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'session-gauge', description: 'Open the Session gauge: context, estimated cost, limits, handoff' })
    await $.command.register({ name: 'handoff', description: 'Write HANDOFF.md and an opening message for a fresh session' })
    try {
      await take($, await $.session.usage())
    } catch {
      /* figures arrive with the first measurement */
    }
    void $.ui.open({ id: PANE, title: 'Session' })
    return next(e)
  })

  on('command.run', { command: 'session-gauge' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Session' })
    return { text: 'Session gauge opened.' }
  })

  on('command.run', { command: 'handoff' }, async $ => {
    await handoff($)
    return { text: 'Writing the handoff.' }
  })

  on('session.measure', async ($, e, next) => {
    await take($, e)
    return next(e)
  })

  on('session.compact', async ($, e, next) => {
    const out = await next(e)
    if (!e.agentId) {
      await update($, compactions, n => n + 1)
      await take($, await $.session.usage())
    }
    return out
  })

  on('prompt.compose', async ($, e, next) => {
    const out = await next(e)
    const g = await read($, gauge)
    const level = levelFor(g.percent, await read($, compactions))
    if (level === 'ok') return out
    const text =
      level === 'now'
        ? `Session gauge: this conversation is long (context ${g.percent ?? '?'}%, about ${money(g.usd)} estimated so far). ` +
          'Every further turn re-reads the whole context, so it costs more than the same work in a fresh session. ' +
          'At the end of this reply, in one line, recommend continuing in a fresh session and offer to write the handoff (/handoff). Do it once, not every turn, unless asked.'
        : `Session gauge: the conversation is getting long (context ${g.percent ?? '?'}%). ` +
          'If you reach a natural stopping point, mention in one line that a fresh session with a handoff would soon be cheaper.'
    return { sections: [...out.sections, { id: 'session-gauge:advice', scope: 'session', text }] }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const g = await read($, gauge)
    const level = levelFor(g.percent, await read($, compactions))
    if (level !== 'now' || e.props.hasSurvey || (await read($, bandHidden))) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="row" gap={1}>
        <Text color="yellow">Long session ({g.percent ?? '?'}%, {money(g.usd)} est). A fresh one is cheaper.</Text>
        <Button key="handoff" label="Write handoff" onPress={() => handoff($)} />
        <Button key="hide" label="Hide" onPress={() => update($, bandHidden, () => true)} />
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Link } = $.ui.resolve(e)
    const g = await read($, gauge)
    const n = await read($, compactions)
    const level = levelFor(g.percent, n)
    const advice =
      level === 'now'
        ? 'Time to hand off: a fresh session does the same work for less.'
        : level === 'soon'
          ? 'Getting long. Plan a handoff at the next stopping point.'
          : 'Plenty of room.'
    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column">
          <Text bold>Conversation length</Text>
          <Text color={level === 'now' ? 'red' : level === 'soon' ? 'yellow' : 'green'}>{meter(g.percent)} {g.percent ?? '–'}%</Text>
          <Text dimColor>
            {kTokens(g.tokens)} of {kTokens(g.window)} tokens · compacted {n}× · heads-up at {SOON}%, hand off at {NOW}%
          </Text>
        </Box>
        <Box flexDirection="column">
          <Text bold>Compute (estimate)</Text>
          <Text>This session: {money(g.usd)}{g.lastTurnUsd !== null ? ` · last turn ${money(g.lastTurnUsd)}` : ''}</Text>
          <Text dimColor>List-price estimate, not your bill. On a subscription, use inside the plan is not charged per turn.</Text>
        </Box>
        {g.limits.length > 0 ? (
          <Box flexDirection="column">
            <Text bold>Plan limits</Text>
            {g.limits.map(l => (
              <Text key={l.kind}>
                {limitName(l.kind)}: {l.percentUsed}% used{l.resetsAt ? ` · resets ${l.resetsAt.slice(0, 16).replace('T', ' ')} UTC` : ''}
              </Text>
            ))}
          </Box>
        ) : null}
        <Text>{advice}</Text>
        <Box flexDirection="row" gap={1}>
          <Button key="handoff" variant={level === 'now' ? 'primary' : undefined} label="Write handoff" onPress={() => handoff($)} />
          <Link href={USAGE_URL} label="Usage on claude.ai" />
        </Box>
      </Box>
    )
  })
}
