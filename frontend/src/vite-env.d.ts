/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BASE?: string;
  readonly VITE_DEFAULT_MODE?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_WS_URL?: string;
  readonly VITE_REDTEAM_LAB_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
