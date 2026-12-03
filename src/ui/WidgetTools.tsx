import { useState, type ReactNode } from 'react';
import { Body, Pad, Icon } from './hw';
import type { Help } from './help';
import { RateCard, overallRating } from '../devnotes/RateCard';
import { useRatings } from '../devnotes/ratings';

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="wt-overlay" role="dialog" aria-label={title} onClick={onClose}>
      <Body finish="graphite" className="wt-sheet" style={{ width: 'min(420px, 100%)' }}>
        <div onClick={(e) => e.stopPropagation()}>
          <div className="wt-head">
            <span className="wt-title">{title}</span>
            <Pad label="Close" tone="grey" style={{ width: 44, height: 40 }} onPress={onClose}><Icon name="x" /></Pad>
          </div>
          {children}
        </div>
      </Body>
    </div>
  );
}

/** The "?" pad: a short how-to for this gadget. */
export function HelpButton({ name, help }: { name: string; help: Help }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="ghost" aria-label="How it works" onClick={() => setOpen(true)}><Icon name="question" /></button>
      {open && (
        <Sheet title={name} onClose={() => setOpen(false)}>
          <ol className="wt-steps">{help.lines.map((l, i) => <li key={i}>{l}</li>)}</ol>
          <Pad label="Got it" tone="red" style={{ width: '100%', height: 52 }} onPress={() => setOpen(false)}><Icon name="check" /></Pad>
        </Sheet>
      )}
    </>
  );
}

/** The star chip: current rating (if any) and a sheet to rate this gadget. */
export function RateButton({ gadget, name }: { gadget: string; name: string }) {
  const [open, setOpen] = useState(false);
  const ratings = useRatings((s) => s.ratings);
  const score = overallRating(gadget, ratings);
  return (
    <>
      <button className="wt-star" aria-label={score === null ? 'Rate this' : `Rated ${score}. Rate this`} onClick={() => setOpen(true)}>
        <Icon name="star" size={16} />
        {score !== null && <span className="lcd">{score.toFixed(1)}</span>}
      </button>
      {open && (
        <Sheet title={`Rate ${name}`} onClose={() => setOpen(false)}>
          <RateCard gadget={gadget} name={name} onDone={() => setOpen(false)} />
        </Sheet>
      )}
    </>
  );
}
