import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export const worker = setupWorker(...handlers)

export async function startMocks(): Promise<void> {
  const base = new URL(import.meta.env.BASE_URL, globalThis.location.href)
  await worker.start({
    serviceWorker: { url: new URL('mockServiceWorker.js', base).href, options: { scope: base.pathname } },
    onUnhandledRequest: 'bypass',
    quiet: true,
  })
}
