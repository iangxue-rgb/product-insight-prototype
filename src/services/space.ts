const SPACE_KEY = `${import.meta.env.VITE_STORAGE_PREFIX ?? 'admin'}_space_id`

export const spaceService = {
  get(): number | null {
    const value = Number(localStorage.getItem(SPACE_KEY))
    return value > 0 ? value : null
  },
  set(spaceId: number): void {
    localStorage.setItem(SPACE_KEY, String(spaceId))
  },
  clear(): void {
    localStorage.removeItem(SPACE_KEY)
  },
}
