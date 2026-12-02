import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installAudioUnlock } from './audio/unlock';
import { getEngine } from './audio/engine';

// Create and resume the audio engine inside the very first gesture.
installAudioUnlock(window, () => void getEngine().ensureRunning());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.DEV) {
  void Promise.all([import('./games/registry'), import('./notation/exercises')]).then(([g, n]) => {
    (window as unknown as { __EC: unknown }).__EC = { games: Object.keys(g.GAMES), notation: Object.keys(n.NOTATION) };
  });
}
