import { RefObject, useEffect, useState } from 'react';

/**
 * True when a horizontal scroll container's content is wider than the container.
 * Used to hide carousel arrows/dots on wide screens where every slide already fits.
 * Defaults to true so controls render on first paint (and on servers/old browsers).
 */
export function useHasOverflow(ref: RefObject<HTMLElement | null>): boolean {
  const [hasOverflow, setHasOverflow] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const check = () => setHasOverflow(el.scrollWidth - el.clientWidth > 1);
    check();

    const observer = new ResizeObserver(check);
    observer.observe(el);
    Array.from(el.children as HTMLCollection).forEach((child: Element) => observer.observe(child));
    return () => observer.disconnect();
  }, [ref]);

  return hasOverflow;
}
