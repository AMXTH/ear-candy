import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { Pad } from '../../src/ui/hw/Pad';
import { Knob } from '../../src/ui/hw/Knob';
import { Switch } from '../../src/ui/hw/Switch';

afterEach(cleanup);

describe('Pad', () => {
  it('fires onPress on pointerdown, once', () => {
    const onPress = vi.fn();
    const { getByRole } = render(<Pad label="Play" onPress={onPress} />);
    const b = getByRole('button', { name: 'Play' });
    fireEvent.pointerDown(b);
    fireEvent.click(b, { detail: 1 });
    expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('fires on keyboard activation', () => {
    const onPress = vi.fn();
    const { getByRole } = render(<Pad label="Play" onPress={onPress} />);
    fireEvent.click(getByRole('button'), { detail: 0 });
    expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('does not fire when disabled', () => {
    const onPress = vi.fn();
    const { getByRole } = render(<Pad label="Play" onPress={onPress} disabled />);
    fireEvent.pointerDown(getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('Knob', () => {
  it('arrow keys step the value', () => {
    const onChange = vi.fn();
    const { getByRole } = render(<Knob label="Tempo" value={5} min={0} max={10} onChange={onChange} />);
    fireEvent.keyDown(getByRole('slider'), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith(5.1);
  });
  it('exposes aria values', () => {
    const { getByRole } = render(<Knob label="Tempo" value={5} min={0} max={10} onChange={() => {}} />);
    expect(getByRole('slider').getAttribute('aria-valuenow')).toBe('5');
  });
});

describe('Switch', () => {
  it('toggles', () => {
    const onToggle = vi.fn();
    const { getByRole } = render(<Switch label="Click" on={false} onToggle={onToggle} />);
    fireEvent.click(getByRole('switch'));
    expect(onToggle).toHaveBeenCalledWith(true);
  });
});

describe('Knob with detents', () => {
  it('arrow keys move one detent', () => {
    const onChange = vi.fn();
    const { getByRole } = render(<Knob label="Level" value={1} min={1} max={8} detents={8} onChange={onChange} />);
    fireEvent.keyDown(getByRole('slider'), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

import { useState } from 'react';
describe('ghost clicks', () => {
  it('a pad press that swaps the screen does not click what appears under the finger', () => {
    const opened = vi.fn();
    function Flow() {
      const [page, setPage] = useState<'a' | 'b'>('a');
      return page === 'a' ? <Pad label="Done" onPress={() => setPage('b')} /> : <button onClick={opened}>Lesson</button>;
    }
    const { getByRole } = render(<Flow />);
    fireEvent.pointerDown(getByRole('button', { name: 'Done' }));
    fireEvent.click(getByRole('button', { name: 'Lesson' }), { detail: 1 });
    expect(opened).not.toHaveBeenCalled();
  });
  it('a later, separate tap still works', async () => {
    const opened = vi.fn();
    render(<button onClick={opened}>Lesson</button>);
    await new Promise((r) => setTimeout(r, 450));
    fireEvent.click(document.querySelector('button')!, { detail: 1 });
    expect(opened).toHaveBeenCalled();
  });
});
