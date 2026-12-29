/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ADMIN_EMAIL?: string;
  readonly VITE_SPECIAL_ADMIN_EMAIL?: string;
  readonly VITE_SPECIAL_PARTNER_EMAIL?: string;
  readonly VITE_COUPLE_ADMIN_EMAIL?: string;
  readonly VITE_COUPLE_PARTNER_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
