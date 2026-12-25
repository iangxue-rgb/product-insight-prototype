import type { LoginCredentials, LoginWay, SpaceSummary, UserProfile, UserResource } from '@/types/auth'
import { http } from './http'

interface LegacyLoginInfo {
  name: string
  cnname?: string
  avatar?: string
  userid: number
  roles?: string[]
  resources?: UserResource[]
  spaces?: SpaceSummary[]
  currentSpace?: SpaceSummary
  isPlatformAdmin?: boolean
}

export function normalizeLegacyProfile(data: LegacyLoginInfo): UserProfile {
  const resources = Array.isArray(data.resources) ? data.resources : []
  const permissions = resources.flatMap((resource) => [resource.resourceCode, resource.path]).filter(Boolean)
  return {
    id: data.userid,
    username: data.name,
    displayName: data.cnname || data.name,
    roles: Array.isArray(data.roles) ? data.roles : [],
    permissions,
    resources,
    spaces: Array.isArray(data.spaces) ? data.spaces : [],
    currentSpace: data.currentSpace ?? {
      id: 0,
      spaceCode: '__default__',
      spaceName: '默认空间',
      spaceType: 'system',
      visible: 0,
    },
    isPlatformAdmin: data.isPlatformAdmin === true,
  }
}

async function fetchProfileByToken(token: string, spaceId?: number): Promise<UserProfile> {
  const response = await http.get<LegacyLoginInfo>('/login/loginInfo', { params: { token, spaceId } })
  return normalizeLegacyProfile(response.data)
}

async function exchangeToken(
  url: string,
  params: Record<string, string>,
): Promise<{ token: string; profile: UserProfile }> {
  const response = await http.get<{ token: string }>(url, { params })
  const token = response.data.token
  if (!token) throw new Error('登录接口未返回 token')
  return { token, profile: await fetchProfileByToken(token) }
}

export function isMockEnabled(): boolean {
  return import.meta.env.VITE_ENABLE_MOCK === 'true'
}

export async function login(credentials: LoginCredentials): Promise<{ token: string; profile: UserProfile }> {
  return exchangeToken('/login/fakeLogin', { name: credentials.username, password: credentials.password })
}

export async function domainLogin(session: string): Promise<{ token: string; profile: UserProfile }> {
  return exchangeToken('/login/domainLogin', { session })
}

export async function oidcLogin(code: string, state: string): Promise<{ token: string; profile: UserProfile }> {
  return exchangeToken('/login/oidcLogin', { code, state })
}

export async function getDefaultLoginWay(): Promise<LoginWay> {
  const response = await http.get<LoginWay>('/login/defaultLoginWay')
  return response.data
}

export async function getOidcAuthorizationUrl(): Promise<string> {
  const response = await http.get<{ url: string }>('/login/oidcAuthUrl')
  if (!response.data.url) throw new Error('OIDC 授权接口未返回跳转地址')
  return response.data.url
}

export async function fetchProfile(token: string): Promise<UserProfile> {
  return fetchProfileByToken(token)
}

export async function fetchProfileForSpace(token: string, spaceId: number): Promise<UserProfile> {
  return fetchProfileByToken(token, spaceId)
}
