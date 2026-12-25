import { http } from './http'
import type { SystemSettingsResult } from '@/types/settings'

async function get<T>(url: string, params?: object): Promise<T> {
  return (await http.get<T>(url, { params })).data
}

async function post<T>(url: string, data?: object): Promise<T> {
  return (await http.post<T>(url, data)).data
}

export const settingsApi = {
  getRuntimeSettings: () => get<SystemSettingsResult>('/system/getRuntimeSettings'),
  getAdminSettings: () => get<SystemSettingsResult>('/system/getAdminSettings'),
  saveSettings: (settings: Array<{ settingKey: string; settingValue: string | number | boolean }>) =>
    post('/system/saveSettings', { settings }),
}
