import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { applyMode } from './lib/flags';
// React Flow's base styles first, then Tailwind (dashboard pages), then the site's design system.
import '@xyflow/react/dist/style.css';
import './index.css';
import './styles/global.css';

if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
applyMode();

console.info(
  '%cSOC-OS%c curious? open the terminal (bottom right) and try ls -a',
  'background:#3dff8f;color:#050505;padding:2px 6px;font-weight:700',
  'color:#3dff8f',
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
