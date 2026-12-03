import { useRef, useState } from 'react';
import './notes.css';
import { useNotes, type Note, type NoteTag } from './store';
import { useProbe } from './probe';
import { sendQueued, notesAsText, needsUpdate, nailIssue, reviseIssue } from './github';
import { REVIEWS, reviewKey, type ReviewItem } from './reviews';
import { Markup } from './Markup';
import { useApp } from '../state/store';
import { Body, Pad, Icon, type IconName } from '../ui/hw';

const TAGS: { tag: NoteTag; icon: IconName; label: string }[] = [
  { tag: 'bug', icon: 'bug', label: 'Bug' },
  { tag: 'idea', icon: 'bulb', label: 'Idea' },
  { tag: 'question', icon: 'question', label: 'Question' },
];
const tagIcon = (t: NoteTag): IconName => TAGS.find((x) => x.tag === t)!.icon;

type Verdict = 'nailed' | 'revise';
function useReviewed() {
  const read = () => { try { return JSON.parse(localStorage.getItem('ec.reviews.v2') ?? '{}'); } catch { return {}; } };
  const [map, setMap] = useState<Record<string, Verdict>>(read);
  const set = (key: string, v: Verdict) => {
    const next = { ...map, [key]: v };
    setMap(next);
    try { localStorage.setItem('ec.reviews.v2', JSON.stringify(next)); } catch { /* memory only */ }
  };
  return { map, set };
}

/** Developer notes: one list. Edits to review on top, then notes, then the archive. */
export function NotesTab() {
  const [open, setOpen] = useState(false);
  const notes = useNotes((s) => s.notes);
  const reviewed = useReviewed();
  const pendingReviews = REVIEWS.filter((r) => !reviewed.map[reviewKey(r)]);
  const unsent = notes.filter((n) => !n.archived && (!n.sent || needsUpdate(n))).length;
  const badge = unsent + pendingReviews.length;
  return (
    <>
      {!open && (
        <button className="nt-tab" aria-label="Dev notes" onClick={() => setOpen(true)}>
          <Icon name="pencil" size={18} />
          {badge > 0 && <b>{badge}</b>}
        </button>
      )}
      {open && <Panel onClose={() => setOpen(false)} reviewed={reviewed} />}
    </>
  );
}

function Panel({ onClose, reviewed }: { onClose: () => void; reviewed: ReturnType<typeof useReviewed> }) {
  const { notes, add, markSent, remove, edit, archive, setImageLinks } = useNotes();
  const probe = useProbe((s) => s.ctx);
  const token = useApp((s) => s.settings.ghToken);
  const [text, setText] = useState('');
  const [tag, setTag] = useState<NoteTag>('idea');
  const [hi, setHi] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [pick, setPick] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const toReview = REVIEWS.filter((r) => !reviewed.map[reviewKey(r)]);
  const reviewedItems = REVIEWS.filter((r) => reviewed.map[reviewKey(r)]);
  const active = notes.filter((n) => !n.archived).sort((a, b) => Number(!!b.priority) - Number(!!a.priority) || b.at - a.at);
  const archived = notes.filter((n) => n.archived);
  const pending = active.filter((n) => !n.sent || needsUpdate(n)).length;

  const save = () => {
    if (!text.trim() && !images.length) return;
    add({ id: `n${Date.now()}`, text: text.trim() || 'Screenshot', tag, priority: hi || undefined, images: images.length ? images : undefined, at: Date.now(), context: { route: location.hash || '#/', ...probe, ua: navigator.userAgent, viewport: `${innerWidth}x${innerHeight}` } });
    setText('');
    setHi(false);
    setImages([]);
    setMsg('Saved');
  };
  const send = async () => {
    if (!token) return setMsg('Add a token in Settings first');
    setMsg('Sending…');
    const r = await sendQueued(active, token, markSent, fetch, setImageLinks);
    setMsg(r.failed ? `Sent ${r.sent}. Stopped: check token or connection` : `Sent ${r.sent}`);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(notesAsText(active)); setMsg('Copied'); } catch { setMsg('Copy blocked by the browser'); }
  };
  const verdict = async (r: ReviewItem, v: Verdict, why = '') => {
    if (!token) { reviewed.set(reviewKey(r), v); return setMsg('Saved on this device. Add a token to send it.'); }
    try {
      setMsg('Sending…');
      if (v === 'nailed') await nailIssue(r.issue, token);
      else await reviseIssue(r.issue, why, token);
      reviewed.set(reviewKey(r), v);
      setMsg(v === 'nailed' ? `#${r.issue} closed and archived` : `#${r.issue} sent back`);
    } catch {
      setMsg('Could not reach GitHub');
    }
  };

  return (
    <Body finish="graphite" className="nt-panel">
      <div className="nt-row" style={{ justifyContent: 'space-between' }}>
        <span className="nt-h">Notes</span>
        <Pad label="Close" tone="grey" onPress={onClose}><Icon name="x" /></Pad>
      </div>
      <div className="nt-ctx">{location.hash || '#/'}{probe.game ? ` · ${probe.game} L${probe.level}` : ''}{probe.exercise ? ` · ${probe.exercise}` : ''}</div>

      <div className="nt-row">
        {TAGS.map((t) => <Pad key={t.tag} label={t.label} tone={tag === t.tag ? 'red' : 'black'} onPress={() => setTag(t.tag)}><Icon name={t.icon} /></Pad>)}
        <span style={{ flex: 1 }} />
        <Pad label="Attach screenshot" tone="black" onPress={() => fileRef.current?.click()}><Icon name="image" /></Pad>
        <Pad label="High priority" tone={hi ? 'red' : 'black'} onPress={() => setHi((v) => !v)}><Icon name="flag" /></Pad>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setPick(f); e.target.value = ''; }} />
      </div>
      <textarea id="dev-note-text" aria-label="Note" value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you notice?" />
      {images.length > 0 && (
        <div className="nt-thumbs">{images.map((src, i) => (
          <button key={i} className="nt-thumb" aria-label={`Remove screenshot ${i + 1}`} onClick={() => setImages((a) => a.filter((_, k) => k !== i))}><img src={src} alt="" /><Icon name="x" size={12} /></button>
        ))}</div>
      )}
      <div className="nt-row">
        <Pad label="Save note" tone="red" onPress={save}><Icon name="check" /></Pad>
        <span style={{ flex: 1 }} />
        <Pad label="Send to GitHub" tone="black" onPress={() => void send()}><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon name="send" size={16} />{pending}</span></Pad>
        <Pad label="Copy all" tone="grey" onPress={() => void copy()}><Icon name="copy" size={16} /></Pad>
      </div>
      <div className="nt-msg" aria-live="polite">{msg}</div>

      <div className="nt-list">
        {toReview.map((r) => <ReviewRow key={reviewKey(r)} r={r} open={openId === reviewKey(r)} toggle={() => setOpenId(openId === reviewKey(r) ? null : reviewKey(r))} onSee={() => { location.hash = r.route; onClose(); }} onVerdict={verdict} />)}
        {active.map((n) => <NoteRow key={n.id} n={n} open={openId === n.id} toggle={() => setOpenId(openId === n.id ? null : n.id)} onEdit={edit} onRemove={remove} onArchive={(id) => archive(id, true)} />)}
        {toReview.length + active.length === 0 && <div className="nt-ctx">Nothing open.</div>}
      </div>

      <button className="nt-folder" aria-expanded={showArchive} onClick={() => setShowArchive((v) => !v)}>
        <Icon name="box" size={16} /> Archive <span>{archived.length + reviewedItems.length}</span>
      </button>
      {showArchive && (
        <div className="nt-list nt-archive">
          {reviewedItems.map((r) => (
            <div key={reviewKey(r)} className="nt-item">
              <div className="nt-head" style={{ cursor: 'default' }}>
                <Icon name={reviewed.map[reviewKey(r)] === 'nailed' ? 'nail' : 'pencil'} size={16} />
                <span className="sum">#{r.issue} · {r.title}</span>
                <span />
                <i className="nt-dot" style={{ background: reviewed.map[reviewKey(r)] === 'nailed' ? '#6fd68a' : '#f2b632' }} />
              </div>
            </div>
          ))}
          {archived.map((n) => <NoteRow key={n.id} n={n} open={openId === n.id} toggle={() => setOpenId(openId === n.id ? null : n.id)} onEdit={edit} onRemove={remove} onArchive={(id) => archive(id, false)} isArchived />)}
        </div>
      )}
      {pick && <Markup file={pick} onCancel={() => setPick(null)} onDone={(d) => { setImages((a) => [...a, d].slice(0, 4)); setPick(null); }} />}
    </Body>
  );
}

function ReviewRow({ r, open, toggle, onSee, onVerdict }: { r: ReviewItem; open: boolean; toggle: () => void; onSee: () => void; onVerdict: (r: ReviewItem, v: Verdict, why?: string) => void }) {
  const [revising, setRevising] = useState(false);
  const [why, setWhy] = useState('');
  return (
    <div className="nt-item rv">
      <button className="nt-head" aria-expanded={open} onClick={toggle}>
        <Icon name="nail" size={18} />
        <span className="sum">#{r.issue} · {r.title}</span>
        {r.round && r.round > 1 ? <small className="nt-round">redo</small> : <span />}
        <i className="nt-dot" style={{ background: '#9fd8ff' }} title="Waiting for your review" />
      </button>
      {open && (
        <div className="nt-body">
          <div>{r.summary}</div>
          {revising ? (
            <>
              <textarea aria-label="What should change" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="What still needs work?" />
              <div className="nt-row">
                <Pad label="Send back" tone="red" onPress={() => { onVerdict(r, 'revise', why); setRevising(false); }}><Icon name="send" /></Pad>
                <Pad label="Cancel" tone="black" onPress={() => setRevising(false)}><Icon name="x" /></Pad>
              </div>
            </>
          ) : (
            <div className="nt-row">
              <Pad label="See it" tone="grey" onPress={onSee}><Icon name="eye" /></Pad>
              <span style={{ flex: 1 }} />
              <Pad label="Nailed it" tone="amber" onPress={() => onVerdict(r, 'nailed')}><Icon name="nail" /></Pad>
              <Pad label="More edits" tone="black" onPress={() => setRevising(true)}><Icon name="pencil" /></Pad>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NoteRow({ n, open, toggle, onEdit, onRemove, onArchive, isArchived }: { n: Note; open: boolean; toggle: () => void; onEdit: (id: string, p: Partial<Note>) => void; onRemove: (id: string) => void; onArchive: (id: string) => void; isArchived?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(n.text);
  const status = !n.sent ? '#ff7a66' : needsUpdate(n) ? '#f2b632' : '#6fd68a';
  const pics = n.images ?? n.imageLinks ?? [];
  return (
    <div className={`nt-item ${n.priority ? 'hi' : ''}`}>
      <button className="nt-head" aria-expanded={open} onClick={toggle}>
        <Icon name={tagIcon(n.tag)} size={18} />
        <span className="sum">{n.text.split('\n')[0]}</span>
        {pics.length ? <Icon name="image" size={14} /> : n.priority ? <Icon name="flag" size={14} /> : <span />}
        <i className="nt-dot" style={{ background: status }} title={!n.sent ? 'Not sent' : needsUpdate(n) ? 'Edited since sent' : `Sent #${n.sent.issue}`} />
      </button>
      {open && (
        <div className="nt-body">
          {editing ? <textarea aria-label="Edit note" value={draft} onChange={(e) => setDraft(e.target.value)} /> : <div style={{ whiteSpace: 'pre-wrap' }}>{n.text}</div>}
          {pics.length > 0 && <div className="nt-thumbs">{pics.map((src, i) => <a key={i} className="nt-thumb" href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Screenshot ${i + 1}`} /></a>)}</div>}
          <small>{new Date(n.at).toLocaleString()} · {n.context.route}{n.context.game ? ` · ${n.context.game}` : ''}{n.sent ? ` · #${n.sent.issue}` : ''}</small>
          <div className="nt-row">
            {editing ? (
              <Pad label="Save edit" tone="red" onPress={() => { onEdit(n.id, { text: draft.trim() || n.text }); setEditing(false); }}><Icon name="check" /></Pad>
            ) : (
              <Pad label="Edit note" tone="black" onPress={() => { setDraft(n.text); setEditing(true); }}><Icon name="pencil" /></Pad>
            )}
            {TAGS.map((t) => <Pad key={t.tag} label={`Mark as ${t.label}`} tone={n.tag === t.tag ? 'amber' : 'black'} onPress={() => onEdit(n.id, { tag: t.tag })}><Icon name={t.icon} size={16} /></Pad>)}
            <Pad label="High priority" tone={n.priority ? 'red' : 'black'} onPress={() => onEdit(n.id, { priority: !n.priority })}><Icon name="flag" size={16} /></Pad>
            <span style={{ flex: 1 }} />
            <Pad label={isArchived ? 'Restore' : 'Archive'} tone="black" onPress={() => onArchive(n.id)}><Icon name={isArchived ? 'undo' : 'box'} size={16} /></Pad>
            <Pad label="Delete note" tone="black" onPress={() => onRemove(n.id)}><Icon name="trash" size={16} /></Pad>
          </div>
        </div>
      )}
    </div>
  );
}
