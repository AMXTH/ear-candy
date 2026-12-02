import { describe, it, expect, vi } from 'vitest';
import { installAudioUnlock } from '../../src/audio/unlock';

describe('installAudioUnlock', () => {
  it('unlocks on the first touch, click or key, inside the gesture', () => {
    const t = new EventTarget();
    const unlock = vi.fn();
    installAudioUnlock(t, unlock);
    t.dispatchEvent(new Event('pointerdown'));
    t.dispatchEvent(new Event('touchend'));
    t.dispatchEvent(new Event('keydown'));
    expect(unlock).toHaveBeenCalledTimes(3);
  });
  it('asks Safari for a playback audio session so the ringer switch does not mute it', () => {
    const nav = { audioSession: { type: 'auto' } };
    installAudioUnlock(new EventTarget(), () => {}, nav as unknown as Navigator);
    expect(nav.audioSession.type).toBe('playback');
  });
});
