const TOKEN_KEY = `${import.meta.env.VITE_STORAGE_PREFIX ?? 'admin'}_session_token`
const LEGACY_TOKEN_KEY = `${import.meta.env.VITE_STORAGE_PREFIX ?? 'admin'}_token`

function legacyCookie(): string | null {
  const prefix = `${encodeURIComponent(LEGACY_TOKEN_KEY)}=`
  const item = document.cookie.split('; ').find((cookie) => cookie.startsWith(prefix))
  return item ? decodeURIComponent(item.slice(prefix.length)) : null
}

export const tokenService = {
  get(): string | null {
    return localStorage.getItem(TOKEN_KEY) ?? legacyCookie()
  },
  set(token: string): void {
    localStorage.setItem(TOKEN_KEY, token)
    document.cookie = `${encodeURIComponent(LEGACY_TOKEN_KEY)}=${encodeURIComponent(token)}; path=/; SameSite=Lax`
  },
  clear(): void {
    localStorage.removeItem(TOKEN_KEY)
    document.cookie = `${encodeURIComponent(LEGACY_TOKEN_KEY)}=; Max-Age=0; path=/; SameSite=Lax`
  },
}
