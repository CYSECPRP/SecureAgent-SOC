/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_WS_URL?: string;
  readonly VITE_REDTEAM_LAB_URL?: string;
  /** "demo" starts with the recorded demo data (GitHub Pages); anything else starts live. */
  readonly VITE_DEFAULT_MODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
