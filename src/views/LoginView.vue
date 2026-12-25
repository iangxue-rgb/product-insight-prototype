<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Loading, Lock, User } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getDefaultLoginWay, getOidcAuthorizationUrl, isMockEnabled } from '@/services/auth-api'
import { isNotifiedError } from '@/services/http'
import { useAuthStore } from '@/stores/auth'
import type { LoginWay } from '@/types/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const appName = import.meta.env.VITE_APP_TITLE ?? '后台管理系统'
const appShortName = import.meta.env.VITE_APP_SHORT_NAME ?? appName.slice(0, 1)
const form = reactive({
  username: isMockEnabled() ? 'admin' : '',
  password: isMockEnabled() ? 'demo' : '',
})
const processing = ref(false)
const authMessage = ref('')
const showAuthStatus = ref(false)
const loginWay = ref<LoginWay | null>(null)
const mockMode = isMockEnabled()
const showPasswordLogin = ref(mockMode || import.meta.env.VITE_AUTH_MODE === 'fake')
let authStatusTimer: ReturnType<typeof globalThis.setTimeout> | undefined

function oauthQuery(): { code: string; state: string } {
  const code = typeof route.query.code === 'string' ? route.query.code : ''
  const state = typeof route.query.state === 'string' ? route.query.state : ''
  if (code && state) return { code, state }
  const params = new globalThis.URLSearchParams(globalThis.location.search)
  return { code: params.get('code') ?? '', state: params.get('state') ?? '' }
}

async function finishRedirect(): Promise<void> {
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
  await router.replace(redirect)
}

async function startDomainLogin(): Promise<void> {
  const domainLoginUrl = loginWay.value?.domainLoginUrl
  if (!domainLoginUrl) {
    ElMessage.warning('当前未配置域登录地址')
    return
  }
  globalThis.location.assign(domainLoginUrl)
}

async function startOidcLogin(): Promise<void> {
  if (!loginWay.value?.oidcConfigured) {
    ElMessage.warning('当前未配置 OIDC 登录')
    return
  }
  globalThis.location.assign(await getOidcAuthorizationUrl())
}

async function handleServerLogin(): Promise<void> {
  if (showPasswordLogin.value || auth.isAuthenticated) return
  processing.value = true
  try {
    const session = typeof route.query.session === 'string' ? route.query.session : ''
    const { code, state } = oauthQuery()
    if (code && state) {
      authMessage.value = '正在完成统一身份登录'
      await auth.signInWithOidc(code, state)
      return await finishRedirect()
    }
    if (session) {
      authMessage.value = '正在验证域登录会话'
      await auth.signInWithDomainSession(session)
      return await finishRedirect()
    }

    authMessage.value = '正在获取登录方式'
    const data = await getDefaultLoginWay()
    loginWay.value = data
    if (data.loginMode === 'password' || Number(data.loginType) === 0) {
      showPasswordLogin.value = true
      processing.value = false
      return
    }
    if (Number(data.loginType) === 2 && data.oidcConfigured) {
      await startOidcLogin()
      return
    }

    const domainLoginUrl = data.domainLoginUrl
    if (!domainLoginUrl) throw new Error('当前使用域登录，但未在系统设置中配置域登录地址')
    await startDomainLogin()
  } catch (error) {
    processing.value = false
    showAuthStatus.value = true
    authMessage.value = error instanceof Error ? error.message : '登录初始化失败'
    if (!isNotifiedError(error)) ElMessage.error(authMessage.value)
  }
}

async function submit(): Promise<void> {
  try {
    await auth.signIn(form)
    await finishRedirect()
  } catch (error) {
    if (!isNotifiedError(error)) ElMessage.error(error instanceof Error ? error.message : '登录失败')
  }
}

onMounted(() => {
  if (!showPasswordLogin.value) {
    authStatusTimer = globalThis.setTimeout(() => {
      showAuthStatus.value = true
    }, 500)
  }
  void handleServerLogin()
})

onBeforeUnmount(() => globalThis.clearTimeout(authStatusTimer))
</script>

<template>
  <main class="login-page" :class="{ 'is-auth-redirect': !showPasswordLogin, 'show-auth-status': showAuthStatus }">
    <section v-if="showPasswordLogin" class="login-story">
      <div class="brand">
        <span>{{ appShortName }}</span
        ><strong>{{ appName }}</strong>
      </div>
      <div class="story-copy">
        <p class="eyebrow">GAME OPERATIONS OS</p>
        <h1>让每一次运营决策<br />都有清晰的依据。</h1>
        <p>统一管理活动、内容、权限和数据洞察，为游戏业务团队提供稳定而敏捷的工作空间。</p>
      </div>
      <div class="signal-card">
        <div><span>今日活跃活动</span><strong>24</strong></div>
        <div class="signal-bars"><i /><i /><i /><i /><i /><i /><i /></div>
        <small>较上周同期提升 12.8%</small>
      </div>
    </section>

    <section class="login-panel">
      <form v-if="showPasswordLogin" class="login-form panel" autocomplete="off" @submit.prevent="submit">
        <div class="form-heading">
          <span class="mobile-brand">{{ appShortName }}</span>
          <p>欢迎回来</p>
          <h2>登录管理控制台</h2>
          <span>使用你的平台账号继续</span>
        </div>
        <label>账号</label>
        <ElInput v-model="form.username" size="large" name="login-username" autocomplete="off" placeholder="请输入账号">
          <template #prefix
            ><ElIcon><User /></ElIcon
          ></template>
        </ElInput>
        <label>密码</label>
        <ElInput
          v-model="form.password"
          size="large"
          type="password"
          name="login-password"
          autocomplete="off"
          show-password
          placeholder="请输入密码"
        >
          <template #prefix
            ><ElIcon><Lock /></ElIcon
          ></template>
        </ElInput>
        <ElButton class="submit" type="primary" size="large" native-type="submit" :loading="auth.loading">
          进入工作台 <ElIcon><ArrowRight /></ElIcon>
        </ElButton>
        <div v-if="showPasswordLogin && (loginWay?.showDomainEntry || loginWay?.showOidcEntry)" class="login-links">
          <ElLink
            v-if="loginWay?.showDomainEntry && loginWay.domainLoginUrl"
            class="aux-login-link"
            :underline="false"
            @click.prevent="startDomainLogin"
          >
            域登录入口
          </ElLink>
          <span v-if="loginWay?.showDomainEntry && loginWay?.showOidcEntry" class="link-separator">·</span>
          <ElLink
            v-if="loginWay?.showOidcEntry && loginWay.oidcConfigured"
            class="aux-login-link"
            :underline="false"
            @click.prevent="startOidcLogin"
          >
            OIDC入口
          </ElLink>
        </div>
        <p v-if="mockMode" class="hint">演示账号：admin / operator / viewer，密码填写任意非空内容</p>
      </form>
      <section v-else class="auth-progress panel" aria-live="polite">
        <span class="progress-mark">{{ appShortName }}</span>
        <ElIcon class="is-loading" :size="28"><Loading /></ElIcon>
        <h2>{{ processing ? '正在安全登录' : '登录暂时无法继续' }}</h2>
        <p>{{ authMessage || '正在连接统一身份认证服务' }}</p>
        <ElButton v-if="!processing" @click="handleServerLogin">重试</ElButton>
      </section>
    </section>
  </main>
</template>

<style scoped>
.login-page {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(420px, 1.1fr) minmax(420px, 0.9fr);
  background: var(--surface-page);
}

.login-page.is-auth-redirect {
  grid-template-columns: 1fr;
}

.is-auth-redirect .login-panel {
  opacity: 0;
  transition: opacity var(--duration-fast) var(--ease-standard);
}

.is-auth-redirect.show-auth-status .login-panel {
  opacity: 1;
}

.login-story {
  position: relative;
  display: flex;
  overflow: hidden;
  flex-direction: column;
  justify-content: space-between;
  padding: 42px clamp(40px, 6vw, 92px);
  color: #fff;
  background:
    radial-gradient(circle at 75% 20%, rgb(122 124 255 / 45%), transparent 28rem),
    linear-gradient(145deg, #16172b, #27295d 58%, #4446a4);
}

.login-story::after {
  position: absolute;
  width: 420px;
  height: 420px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 50%;
  content: '';
  right: -180px;
  bottom: -170px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand span,
.mobile-brand {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 11px;
  color: #5354d6;
  font-weight: 850;
  background: #fff;
}

.auth-progress {
  display: grid;
  width: min(430px, 100%);
  min-height: 360px;
  padding: 48px;
  text-align: center;
  place-items: center;
  align-content: center;
  gap: 16px;
}

.progress-mark {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border-radius: 15px;
  color: #fff;
  font-size: 22px;
  font-weight: 800;
  background: linear-gradient(145deg, #7273ef, #4849c6);
}

.auth-progress h2,
.auth-progress p {
  margin: 0;
}

.auth-progress p {
  color: var(--text-secondary);
}

.brand strong {
  font-size: 18px;
}

.story-copy {
  position: relative;
  z-index: 1;
  max-width: 650px;
}

.eyebrow {
  margin: 0 0 18px;
  color: #bfc0ff;
  font-size: 12px;
  font-weight: 750;
  letter-spacing: 0.14em;
}

.story-copy h1 {
  margin: 0;
  font-size: clamp(38px, 5vw, 68px);
  line-height: 1.12;
  letter-spacing: -0.055em;
}

.story-copy > p:last-child {
  max-width: 550px;
  margin: 24px 0 0;
  color: rgb(255 255 255 / 68%);
  font-size: 16px;
  line-height: 1.8;
}

.signal-card {
  position: relative;
  z-index: 1;
  width: min(390px, 100%);
  padding: 20px;
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 18px;
  background: rgb(255 255 255 / 8%);
  backdrop-filter: blur(12px);
}

.signal-card > div:first-child {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: rgb(255 255 255 / 70%);
  font-size: 12px;
}

.signal-card strong {
  color: #fff;
  font-size: 26px;
}

.signal-bars {
  display: flex;
  height: 54px;
  align-items: flex-end;
  margin: 10px 0;
  gap: 7px;
}

.signal-bars i {
  flex: 1;
  border-radius: 4px 4px 1px 1px;
  background: linear-gradient(#a7f3d0, #5eead4);
}

.signal-bars i:nth-child(1) {
  height: 35%;
}

.signal-bars i:nth-child(2) {
  height: 48%;
}

.signal-bars i:nth-child(3) {
  height: 40%;
}

.signal-bars i:nth-child(4) {
  height: 66%;
}

.signal-bars i:nth-child(5) {
  height: 58%;
}

.signal-bars i:nth-child(6) {
  height: 82%;
}

.signal-bars i:nth-child(7) {
  height: 100%;
}

.signal-card small {
  color: #a7f3d0;
}

.login-panel {
  display: grid;
  padding: 28px;
  place-items: center;
}

.login-form {
  width: min(430px, 100%);
  padding: 42px;
}

.form-heading {
  margin-bottom: 30px;
}

.form-heading p {
  margin: 0 0 6px;
  color: var(--brand-primary);
  font-size: 12px;
  font-weight: 750;
}

.form-heading h2 {
  margin: 0;
  font-size: 28px;
  letter-spacing: -0.03em;
}

.form-heading > span:last-child {
  display: block;
  margin-top: 9px;
  color: var(--text-secondary);
}

.login-form label {
  display: block;
  margin: 18px 0 7px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 650;
}

.submit {
  width: 100%;
  margin-top: 26px;
}

.login-links {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
  min-height: 24px;
}

.aux-login-link {
  color: #1d4ed8;
  font-size: 12px;
  line-height: 1.3;
}

.aux-login-link:hover {
  color: #1e3a8a;
}

.link-separator {
  color: var(--text-tertiary);
}

.hint {
  text-align: center;
  margin: 18px 0 0;
  color: var(--text-tertiary);
  font-size: 12px;
}

.mobile-brand {
  display: none;
}

@media (width <= 860px) {
  .login-page {
    display: block;
  }

  .login-story {
    display: none;
  }

  .login-panel {
    min-height: 100vh;
    padding: 18px;
  }

  .login-form {
    padding: 30px 24px;
  }

  .mobile-brand {
    display: grid;
    margin-bottom: 24px;
    color: #fff;
    background: var(--brand-primary);
  }
}
</style>
