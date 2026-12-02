export function Switch({ label, on, onToggle, disabled }: { label: string; on: boolean; onToggle: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} title={label} disabled={disabled} className={`hw-switch ${on ? 'on' : ''}`} onClick={() => onToggle(!on)}>
      <span className="lever" />
    </button>
  );
}
