import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
// React Flow's base styles must load before Tailwind so the dashboard's node colours win.
import '@xyflow/react/dist/style.css';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

