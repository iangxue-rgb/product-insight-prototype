import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { domainLogin, fetchProfile, fetchProfileForSpace, login, oidcLogin } from '@/services/auth-api'
import { spaceService } from '@/services/space'
import { tokenService } from '@/services/token'
import type { LoginCredentials, UserProfile } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(tokenService.get())
  const profile = ref<UserProfile | null>(null)
  const loading = ref(false)

  const isAuthenticated = computed(() => Boolean(token.value))
  const permissions = computed(() => new Set(profile.value?.permissions ?? []))

  async function signIn(credentials: LoginCredentials): Promise<void> {
    loading.value = true
    try {
      const result = await login(credentials)
      token.value = result.token
      profile.value = result.profile
      tokenService.set(result.token)
      if (result.profile.currentSpace.id) spaceService.set(result.profile.currentSpace.id)
    } finally {
      loading.value = false
    }
  }

  async function signInWithDomainSession(session: string): Promise<void> {
    await completeSignIn(domainLogin(session))
  }

  async function signInWithOidc(code: string, state: string): Promise<void> {
    await completeSignIn(oidcLogin(code, state))
  }

  async function completeSignIn(promise: Promise<{ token: string; profile: UserProfile }>): Promise<void> {
    loading.value = true
    try {
      const result = await promise
      token.value = result.token
      profile.value = result.profile
      tokenService.set(result.token)
      if (result.profile.currentSpace.id) spaceService.set(result.profile.currentSpace.id)
    } finally {
      loading.value = false
    }
  }

  async function ensureProfile(): Promise<void> {
    if (token.value && !profile.value) {
      const spaceId = spaceService.get()
      profile.value = spaceId ? await fetchProfileForSpace(token.value, spaceId) : await fetchProfile(token.value)
      if (profile.value.currentSpace.id) spaceService.set(profile.value.currentSpace.id)
    }
  }

  async function switchSpace(spaceId: number): Promise<void> {
    if (!token.value || spaceId === profile.value?.currentSpace.id) return
    loading.value = true
    try {
      const nextProfile = await fetchProfileForSpace(token.value, spaceId)
      profile.value = nextProfile
      spaceService.set(nextProfile.currentSpace.id)
    } finally {
      loading.value = false
    }
  }

  function can(permission: string): boolean {
    return (
      permissions.value.has(permission) ||
      profile.value?.isPlatformAdmin === true ||
      profile.value?.roles.includes('admin') === true
    )
  }

  function canAny(candidates: string[]): boolean {
    return (
      profile.value?.isPlatformAdmin === true ||
      profile.value?.roles.includes('admin') === true ||
      candidates.some((candidate) => permissions.value.has(candidate))
    )
  }

  function signOut(): void {
    token.value = null
    profile.value = null
    tokenService.clear()
    spaceService.clear()
  }

  return {
    token,
    profile,
    loading,
    isAuthenticated,
    permissions,
    signIn,
    signInWithDomainSession,
    signInWithOidc,
    ensureProfile,
    switchSpace,
    can,
    canAny,
    signOut,
  }
})
