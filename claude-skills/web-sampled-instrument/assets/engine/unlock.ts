/**
 * iOS and Android only let audio start inside a user gesture, and Safari's
 * ringer switch mutes Web Audio unless the page asks for a playback session.
 */
export function installAudioUnlock(target: EventTarget, unlock: () => void, nav: Navigator | undefined = typeof navigator !== 'undefined' ? navigator : undefined): void {
  const session = (nav as unknown as { audioSession?: { type: string } } | undefined)?.audioSession;
  if (session) {
    try {
      session.type = 'playback';
    } catch {
      /* not supported */
    }
  }
  for (const ev of ['pointerdown', 'touchend', 'keydown']) target.addEventListener(ev, unlock, { capture: true, passive: true });
}
