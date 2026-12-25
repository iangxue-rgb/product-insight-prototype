export type SystemSettingValueType = 'string' | 'number' | 'boolean' | 'json'

export interface SystemSettingItem {
  settingKey: string
  settingValue: string
  valueType: SystemSettingValueType
  groupCode: string
  label: string
  description: string
  sensitive: boolean
  configured?: boolean
  publicVisible: boolean
  updateUser?: string
  updateTime?: number
}

export interface SystemSettingsResult {
  settings: SystemSettingItem[]
}
