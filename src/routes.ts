import { useSyncExternalStore } from 'react';

export type Route =
  | { name: 'deck' }
  | { name: 'unit'; unit: number }
  | { name: 'lesson'; lessonId: string }
  | { name: 'play'; game: string }
  | { name: 'notation'; exercise: string }
  | { name: 'tune' }
  | { name: 'settings' }
  | { name: 'gallery' }
  | { name: 'free' }
  | { name: 'map' }
  | { name: 'mix' };

const SLUG = /^[a-z0-9-]+$/i;

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [head, arg] = parts;
  switch (head) {
    case undefined:
      return { name: 'deck' };
    case 'unit': {
      const n = Number(arg);
      return Number.isInteger(n) && n >= 1 && n <= 13 ? { name: 'unit', unit: n } : { name: 'deck' };
    }
    case 'lesson':
      return arg && SLUG.test(arg) ? { name: 'lesson', lessonId: arg } : { name: 'deck' };
    case 'play':
      return arg && SLUG.test(arg) ? { name: 'play', game: arg } : { name: 'deck' };
    case 'notation':
      return arg && SLUG.test(arg) ? { name: 'notation', exercise: arg } : { name: 'deck' };
    case 'tune':
    case 'settings':
    case 'gallery':
    case 'free':
    case 'map':
    case 'mix':
      return { name: head };
    default:
      return { name: 'deck' };
  }
}

export function routeToHash(r: Route): string {
  switch (r.name) {
    case 'deck':
      return '#/';
    case 'unit':
      return `#/unit/${r.unit}`;
    case 'lesson':
      return `#/lesson/${r.lessonId}`;
    case 'play':
      return `#/play/${r.game}`;
    case 'notation':
      return `#/notation/${r.exercise}`;
    default:
      return `#/${r.name}`;
  }
}

export function go(r: Route): void {
  window.location.hash = routeToHash(r);
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => '');
  return parseRoute(hash);
}
