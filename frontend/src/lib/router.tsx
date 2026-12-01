import React, { forwardRef, useSyncExternalStore } from 'react';

// Small path router: the site is served from "/" (server, Codespaces) or "/SecureAgent-SOC/" (GitHub Pages).
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** Current app path without the deploy base, for example "/dashboard/alerts". */
export function currentPath(): string {
  let path = window.location.pathname;
  if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length);
  return path.replace(/\/+$/, '') || '/';
}

/** `to` is an app path, optionally with a hash: "/", "/#about", "/dashboard/alerts". */
export function hrefFor(to: string): string {
  return `${BASE}${to}`;
}

export function navigate(to: string, options: { replace?: boolean } = {}): void {
  const url = hrefFor(to);
  if (options.replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener('hashchange', onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener('hashchange', onChange);
  };
}

const locationKey = () => `${currentPath()}${window.location.hash}`;

export function usePath(): string {
  return useSyncExternalStore(subscribe, currentPath, () => '/');
}

export function useLocation(): { pathname: string; hash: string } {
  const key = useSyncExternalStore(subscribe, locationKey, () => '/');
  const split = key.indexOf('#');
  return split === -1 ? { pathname: key, hash: '' } : { pathname: key.slice(0, split), hash: key.slice(split) };
}

type LinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string };

/** In-app link: a normal <a> (works with new tabs) that navigates without reloading the page. */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ to, onClick, ...rest }, ref) {
  return (
    <a
      ref={ref}
      href={hrefFor(to)}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        navigate(to);
      }}
      {...rest}
    />
  );
});
