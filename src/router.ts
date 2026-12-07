import { useEffect, useState } from 'react';

/** Tiny hash router: "#/train/skill/handstand" → ["train", "skill", "handstand"]. Works offline and in standalone PWAs. */
export function parseHash(h: string): string[] {
  return h.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
}

export function useRoute(): string[] {
  const [parts, setParts] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => { setParts(parseHash(location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return parts;
}

export function go(path: string) {
  const h = path.startsWith('#') ? path : `#${path.startsWith('/') ? path : '/' + path}`;
  if (location.hash === h) return;
  location.hash = h;
}

export function back(fallback = '#/') {
  if (history.length > 1) history.back();
  else go(fallback);
}
