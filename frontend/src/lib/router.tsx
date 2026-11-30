import React, { useEffect, useState } from 'react';

// Small path router: the site is served from "/" (server, Codespaces) or "/SecureAgent-SOC/" (GitHub Pages).
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** Current app path without the deploy base, for example "/dashboard/alerts". */
export function currentPath(): string {
  let path = window.location.pathname;
  if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length);
  return path.replace(/\/+$/, '') || '/';
}

export function hrefFor(to: string): string {
  return `${BASE}${to}`;
}

export function navigate(to: string, options: { replace?: boolean } = {}): void {
  const url = hrefFor(to);
  if (options.replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function usePath(): string {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onChange = () => setPath(currentPath());
    window.addEventListener('popstate', onChange);
    return () => window.removeEventListener('popstate', onChange);
  }, []);
  return path;
}

type LinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string };

/** In-app link: a normal <a> (works with new tabs) that navigates without reloading the page. */
export const Link: React.FC<LinkProps> = ({ to, onClick, ...rest }) => (
  <a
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
