import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
import { tokenService } from './token'
import { spaceService } from './space'

interface ApiEnvelope<T> {
  data?: T
  error?: string | number | false | null
  message?: string
  errmsg?: string
}

interface NotifiedError extends Error {
  notified: true
}

function markNotified(error: Error): NotifiedError {
  return Object.assign(error, { notified: true as const })
}

export function isNotifiedError(error: unknown): error is NotifiedError {
  return error instanceof Error && 'notified' in error && error.notified === true
}

const pending = new Map<string, AbortController>()

function requestKey(config: InternalAxiosRequestConfig): string {
  return `${config.method ?? 'get'}:${config.url ?? ''}:${JSON.stringify(config.params ?? {})}`
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 12_000,
})

http.interceptors.request.use((config) => {
  const token = tokenService.get()
  if (token) config.headers.sessiontoken = token
  const spaceId = spaceService.get()
  if (spaceId) config.headers['x-space-id'] = String(spaceId)

  const key = requestKey(config)
  pending.get(key)?.abort()
  const controller = new AbortController()
  config.signal = controller.signal
  pending.set(key, controller)
  return config
})

http.interceptors.response.use(
  (response) => {
    const key = requestKey(response.config)
    pending.delete(key)
    const payload = response.data as ApiEnvelope<unknown>
    if (payload?.error) {
      const message = payload.errmsg ?? payload.message ?? String(payload.error)
      if (payload.error === 1003) {
        tokenService.clear()
        void ElMessageBox.alert('登录状态已失效，请重新登录', '会话过期').then(() => {
          globalThis.location.assign('/login')
        })
      } else {
        ElMessage.error(message)
      }
      return Promise.reject(markNotified(new Error(message)))
    }
    return response
  },
  (error: AxiosError) => {
    const payload = error.response?.data as ApiEnvelope<unknown> | undefined
    if (payload?.errmsg || payload?.message) error.message = payload.errmsg ?? payload.message ?? error.message
    if (payload?.error === 1003) tokenService.clear()
    if (error.code !== 'ERR_CANCELED') ElMessage.error(error.message || '网络请求失败')
    return Promise.reject(markNotified(error))
  },
)
