import { forwardRef, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { hrefFor, navigate, useLocation } from '../../lib/router';
import { scrollToTarget } from '../../lib/scroll';

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string;
  children: ReactNode;
  onNavigate?: () => void;
};

/** Links to a home-page section; on the home page it smooth-scrolls instead of navigating. */
const SectionLink = forwardRef<HTMLAnchorElement, Props>(function SectionLink(
  { to, children, onNavigate, onClick, ...rest },
  ref,
) {
  const { pathname } = useLocation();
  const isTop = to === '#top';
  const target = isTop ? '/' : `/${to}`;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    onNavigate?.();
    const modified = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (event.defaultPrevented || modified) return;
    event.preventDefault();
    if (pathname !== '/') {
      navigate(target);
      return;
    }
    scrollToTarget(isTop ? 0 : to);
  };

  return (
    <a ref={ref} href={hrefFor(target)} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
});

export default SectionLink;
