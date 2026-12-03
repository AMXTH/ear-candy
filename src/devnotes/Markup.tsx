import { useEffect, useRef, useState } from 'react';
import { Pad, Icon } from '../ui/hw';

const MAX = 1200;

/** Load a picked image, scale it down, and let the person draw on it in red. Resolves to a JPEG data URL. */
export function Markup({ file, onDone, onCancel }: { file: File; onDone: (dataUrl: string) => void; onCancel: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const base = useRef<ImageData | null>(null);
  const strokes = useRef<{ x: number; y: number }[][]>([]);
  const drawing = useRef<{ x: number; y: number }[] | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, MAX / Math.max(img.width, img.height));
      const c = canvas.current!;
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0, c.width, c.height);
      base.current = g.getImageData(0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      setReady(true);
    };
    img.src = url;
  }, [file]);

  const redraw = () => {
    const c = canvas.current!;
    const g = c.getContext('2d')!;
    if (base.current) g.putImageData(base.current, 0, 0);
    g.strokeStyle = '#ff3b30';
    g.lineWidth = Math.max(4, c.width / 160);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const s of [...strokes.current, ...(drawing.current ? [drawing.current] : [])]) {
      g.beginPath();
      s.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.stroke();
    }
  };
  const at = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.current!.width, y: ((e.clientY - r.top) / r.height) * canvas.current!.height };
  };

  return (
    <div className="nt-markup" role="dialog" aria-label="Mark up screenshot">
      <canvas
        ref={canvas}
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => { (e.currentTarget as Element).setPointerCapture(e.pointerId); drawing.current = [at(e)]; }}
        onPointerMove={(e) => { if (drawing.current) { drawing.current.push(at(e)); redraw(); } }}
        onPointerUp={() => { if (drawing.current) strokes.current.push(drawing.current); drawing.current = null; redraw(); }}
      />
      <div className="nt-row">
        <Pad label="Cancel" tone="black" onPress={onCancel}><Icon name="x" /></Pad>
        <Pad label="Undo mark" tone="grey" onPress={() => { strokes.current.pop(); redraw(); }}><Icon name="undo" /></Pad>
        <span style={{ flex: 1 }} />
        <Pad label="Attach" tone="red" disabled={!ready} onPress={() => onDone(canvas.current!.toDataURL('image/jpeg', 0.78))}><Icon name="check" /></Pad>
      </div>
    </div>
  );
}
