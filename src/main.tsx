import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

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
