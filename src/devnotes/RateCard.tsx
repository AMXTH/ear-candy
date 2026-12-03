import { useState } from 'react';
import './notes.css';
import { METRICS, averages, useRatings, type MetricKey } from './ratings';
import { sendRating } from './github';
import { useApp } from '../state/store';
import { Pad, Icon } from '../ui/hw';

/** Rating for one gadget: six metrics on LED rows, a comment, who's rating, and the running averages. */
export function RateCard({ gadget, name, onDone }: { gadget: string; name: string; onDone?: () => void }) {
  const token = useApp((s) => s.settings.ghToken);
  const { ratings, rater, add, setRater, markSent } = useRatings();
  const [scores, setScores] = useState<Partial<Record<MetricKey, number>>>({});
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');
  const avg = averages(ratings, gadget);
  const unsent = ratings.filter((r) => r.gadget === gadget && !r.sent);
  const save = () => {
    if (!Object.keys(scores).length) return setMsg('Tap a few lights first');
    add({ id: `r${Date.now()}`, gadget, by: rater, at: Date.now(), scores, comment: comment.trim() });
    setScores({});
    setComment('');
    setMsg('Saved');
    onDone?.();
  };
  const send = async () => {
    if (!token) return setMsg('Add a token in Settings first');
    let n = 0;
    for (const r of unsent) {
      try {
        markSent(r.id, (await sendRating(r, name, token)).issue);
        n++;
      } catch {
        return setMsg(`Sent ${n}. Stopped: check token or connection`);
      }
    }
    setMsg(`Sent ${n}`);
  };
  return (
    <div className="nt-rate">
      <input type="text" aria-label="Who's rating" placeholder="Who's rating?" value={rater} onChange={(e) => setRater(e.target.value)} />
      <div className="nt-card">
        {METRICS.map((m) => (
          <div className="nt-metric" key={m.key}>
            <span>{m.label}</span>
            <span className="nt-leds" role="radiogroup" aria-label={m.label}>
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={scores[m.key] === v}
                  aria-label={`${m.label} ${v}`}
                  className={m.key === 'difficulty' ? (scores[m.key] === v ? `on ${v === 3 ? 'mid' : ''}` : '') : (scores[m.key] ?? 0) >= v ? 'on' : ''}
                  onClick={() => setScores((s) => ({ ...s, [m.key]: s[m.key] === v ? undefined : v }))}
                />
              ))}
            </span>
            <small>{m.hint}{avg.scores[m.key] !== undefined ? ` · avg ${avg.scores[m.key]}` : ''}</small>
          </div>
        ))}
      </div>
      <textarea aria-label="Comments" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={`Notes on ${name}`} />
      <div className="nt-row">
        <Pad label="Save rating" tone="red" onPress={save}><Icon name="check" /></Pad>
        <span style={{ flex: 1 }} />
        <Pad label="Send ratings" tone="black" onPress={() => void send()}><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon name="send" size={16} />{unsent.length}</span></Pad>
      </div>
      <div className="nt-msg" aria-live="polite">{msg}{avg.count ? ` · ${avg.count} rating${avg.count > 1 ? 's' : ''} so far` : ''}</div>
    </div>
  );
}

/** One-number summary for the widget's star: the mean of the metrics that read "higher is better". */
export function overallRating(gadget: string, all = useRatings.getState().ratings): number | null {
  const a = averages(all, gadget);
  const vals = (['creativity', 'fun', 'effectiveness', 'clarity', 'looks'] as const).map((k) => a.scores[k]).filter((v): v is number => v !== undefined);
  return vals.length ? Math.round((vals.reduce((x, y) => x + y, 0) / vals.length) * 10) / 10 : null;
}
