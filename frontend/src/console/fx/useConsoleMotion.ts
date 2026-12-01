import { useEffect, type RefObject } from 'react';
import { gsap } from '../../lib/gsap';

// Sections, cards, table rows and list items of the dashboard pages; each fades in once, when it first appears.
const BLOCKS = [
  '[data-page] > * > *',
  '[data-page] .grid > *',
  '[data-page] tbody > tr',
  '[data-page] .divide-y > *',
  '[data-page] [data-stagger] > *',
].join(', ');

const SPOT = '.rounded-xl.border, [data-spot]';

/**
 * Motion shared by every dashboard view: blocks rise in as their data arrives (so polling only animates new
 * rows) and cards light up around the cursor through --spot-x / --spot-y.
 */
export function useConsoleMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = root.current;
    if (!container) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const reveal = () => {
      const fresh = Array.from(container.querySelectorAll<HTMLElement>(BLOCKS)).filter(
        (element) => element.dataset.shown === undefined && !element.closest('.react-flow'),
      );
      if (!fresh.length) return;
      for (const element of fresh) element.dataset.shown = '';
      if (reduced) return;
      gsap.fromTo(
        fresh,
        { autoAlpha: 0, y: 14 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          ease: 'power3.out',
          stagger: Math.min(0.05, 0.7 / fresh.length),
          clearProps: 'opacity,visibility,transform',
        },
      );
    };

    // Mutation callbacks run before the browser paints, so new blocks never flash in at full opacity.
    const observer = new MutationObserver(reveal);
    observer.observe(container, { childList: true, subtree: true });
    reveal();

    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>(SPOT);
      if (!card || !container.contains(card)) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${(event.clientX - rect.left).toFixed(0)}px`);
      card.style.setProperty('--spot-y', `${(event.clientY - rect.top).toFixed(0)}px`);
    };
    container.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      observer.disconnect();
      container.removeEventListener('pointermove', onMove);
    };
  }, [root]);
}
