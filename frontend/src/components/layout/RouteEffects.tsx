import { useEffect } from 'react';
import { ScrollTrigger } from '../../lib/gsap';
import { useReducedMotion } from '../../lib/media';
import { useLocation } from '../../lib/router';
import { scrollToTarget, startSmoothScroll } from '../../lib/scroll';

export const isDashboardPath = (pathname: string) => pathname === '/dashboard' || pathname.startsWith('/dashboard/');

/**
 * Owns smooth scrolling and resets the scroll position (or jumps to a #section) on navigation.
 * The dashboard keeps native scrolling: its tables and feeds scroll on their own.
 */
export default function RouteEffects() {
  const reduced = useReducedMotion();
  const { pathname, hash } = useLocation();
  const dashboard = isDashboardPath(pathname);

  useEffect(() => (reduced || dashboard ? undefined : startSmoothScroll()), [reduced, dashboard]);

  useEffect(() => {
    document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => undefined);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      ScrollTrigger.refresh();
      scrollToTarget(hash || 0, true);
    }, 60);
    return () => window.clearTimeout(id);
  }, [pathname, hash]);

  return null;
}
