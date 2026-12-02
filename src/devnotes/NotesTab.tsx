import { useState } from 'react';
import './notes.css';
import { useNotes, type NoteTag } from './store';
import { useProbe } from './probe';
import { sendQueued, notesAsText } from './github';
import { useApp } from '../state/store';
import { Pad, Icon } from '../ui/hw';

const TAGS: { tag: NoteTag; icon: 'x' | 'star' | 'ear'; label: string }[] = [
  { tag: 'bug', icon: 'x', label: 'Bug' },
  { tag: 'idea', icon: 'star', label: 'Idea' },
  { tag: 'question', icon: 'ear', label: 'Question' },
];

export function NotesTab() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [tag, setTag] = useState<NoteTag>('idea');
  const [msg, setMsg] = useState('');
  const { notes, add, markSent, remove } = useNotes();
  const probe = useProbe((s) => s.ctx);
  const token = useApp((s) => s.settings.ghToken);
  const unsent = notes.filter((n) => !n.sent).length;

  const save = () => {
    if (!text.trim()) return;
    add({
      id: `n${Date.now()}`,
      text: text.trim(),
      tag,
      at: Date.now(),
      context: { route: location.hash || '#/', ...probe, ua: navigator.userAgent, viewport: `${innerWidth}x${innerHeight}` },
    });
    setText('');
    setMsg('Saved');
  };
  const send = async () => {
    if (!token) { setMsg('Add a token in Settings first'); return; }
    setMsg('Sending…');
    const r = await sendQueued(notes, token, markSent);
    setMsg(r.failed ? `Sent ${r.sent}. Stopped: check token or connection` : `Sent ${r.sent}`);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(notesAsText(notes));
      setMsg('Copied');
    } catch {
      setMsg('Copy blocked by the browser');
    }
  };

  return (
    <>
      {!open && (
        <button className="nt-tab" aria-label="Dev notes" onClick={() => setOpen(true)}>
          <Icon name="pencil" size={18} />
          {unsent > 0 && <b>{unsent}</b>}
        </button>
      )}
      {open && (
        <div className="nt-panel" role="dialog" aria-label="Dev notes">
          <div className="nt-row" style={{ justifyContent: 'space-between' }}>
            <span style={{ font: '700 18px var(--ec-display)' }}>Notes</span>
            <button className="ghost" aria-label="Close notes" onClick={() => setOpen(false)}><Icon name="x" /></button>
          </div>
          <div className="nt-ctx">{location.hash || '#/'}{probe.game ? ` · ${probe.game} L${probe.level}` : ''}{probe.exercise ? ` · ${probe.exercise}` : ''}</div>
          <div className="nt-row">
            {TAGS.map((t) => (
              <Pad key={t.tag} label={t.label} tone={tag === t.tag ? 'red' : 'black'} onPress={() => setTag(t.tag)}><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon name={t.icon} size={16} />{t.label}</span></Pad>
            ))}
          </div>
          <textarea id="dev-note-text" aria-label="Note" value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you notice?" />
          <div className="nt-row">
            <Pad label="Save note" tone="red" onPress={save}><Icon name="check" /></Pad>
            <span style={{ flex: 1 }} />
            <Pad label="Send to GitHub" tone="black" onPress={() => void send()}><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon name="send" size={16} />{unsent}</span></Pad>
            <Pad label="Copy all" tone="grey" onPress={() => void copy()}><Icon name="copy" size={16} /></Pad>
          </div>
          <div className="nt-msg" aria-live="polite">{msg}</div>
          <div className="nt-list">
            {notes.map((n) => (
              <div key={n.id} className="nt-item">
                <div>
                  {n.text}
                  <small>{n.tag} · {new Date(n.at).toLocaleString()} · {n.sent ? `#${n.sent.issue}` : 'not sent'}{n.context.game ? ` · ${n.context.game}` : ''}</small>
                </div>
                <button className="del" aria-label="Delete note" onClick={() => remove(n.id)}><Icon name="trash" size={16} /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
