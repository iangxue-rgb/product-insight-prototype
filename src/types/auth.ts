export type ResourceType = 'group' | 'page' | 'button' | 'api' | string

export interface UserResource {
  resourceCode: string
  resourceType: ResourceType
  path: string
  resourceName: string
  icon?: string
}

export interface UserProfile {
  id: string | number
  username: string
  displayName: string
  roles: string[]
  permissions: string[]
  resources: UserResource[]
  spaces: SpaceSummary[]
  currentSpace: SpaceSummary
  isPlatformAdmin: boolean
}

export interface SpaceSummary {
  id: number
  spaceCode: string
  spaceName: string
  spaceType?: 'system' | 'business' | string
  visible?: number
}

export interface LoginCredentials {
  username: string
  password: string
}

export interface LoginWay {
  loginType: number | string
  loginMode?: 'password' | 'domain' | 'oidc' | string
  loginWay?: string
  showDomainEntry?: boolean
  showOidcEntry?: boolean
  domainLoginUrl?: string
  domainAppid?: string
  oidcConfigured: boolean
  oidcEnabled: boolean
  oidcDiscoveryUrl?: string
}
