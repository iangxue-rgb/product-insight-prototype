/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PROJECT_TYPE?: 'fullstack' | 'web'
  readonly VITE_ENABLE_PERMISSIONS?: string
  readonly VITE_ROUTER_MODE?: 'hash' | 'history'
  readonly VITE_BASE_PATH?: string
  readonly VITE_APP_TITLE?: string
  readonly VITE_APP_SHORT_NAME?: string
  readonly VITE_APP_SUBTITLE?: string
  readonly VITE_STORAGE_PREFIX?: string
  readonly VITE_API_BASE_URL?: string
  readonly VITE_API_PROXY_TARGET?: string
  readonly VITE_ENABLE_MOCK?: string
  readonly VITE_ENABLE_SPACES?: string
  readonly VITE_SHOW_FRAME_HELP?: string
  readonly VITE_AUTH_MODE?: 'auto' | 'fake'
  readonly VITE_DOMAIN_LOGIN_URL?: string
  readonly VITE_DEV_PORT?: string
  readonly VITE_COPYRIGHT_ENABLED?: string
  readonly VITE_COPYRIGHT_COMPANY?: string
  readonly VITE_COPYRIGHT_START_YEAR?: string
  readonly VITE_COPYRIGHT_TEXT?: string
  readonly VITE_COPYRIGHT_ICP_TEXT?: string
  readonly VITE_COPYRIGHT_ICP_URL?: string
  readonly VITE_COPYRIGHT_SECURITY_TEXT?: string
  readonly VITE_COPYRIGHT_SECURITY_URL?: string
  readonly VITE_WATERMARK_ENABLED?: string
  readonly VITE_WATERMARK_TEXT?: string
  readonly VITE_WATERMARK_SHOW_USER?: string
  readonly VITE_WATERMARK_SHOW_ROLE?: string
  readonly VITE_WATERMARK_SHOW_TIME?: string
  readonly VITE_WATERMARK_OPACITY?: string
  readonly VITE_WATERMARK_ROTATE?: string
  readonly VITE_WATERMARK_GAP_X?: string
  readonly VITE_WATERMARK_GAP_Y?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
