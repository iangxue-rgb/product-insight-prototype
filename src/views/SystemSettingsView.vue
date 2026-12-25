<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import ActionGroup from '@/components/page/ActionGroup.vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PanelHeader from '@/components/page/PanelHeader.vue'
import { useSystemSettingsStore } from '@/stores/settings'
import { isMockEnabled } from '@/services/auth-api'

const settings = useSystemSettingsStore()
const activeTab = ref('watermark')
const saving = reactive({ watermark: false, auth: false })
const watermarkForm = reactive({
  enabled: false,
  text: '',
  showUser: true,
  showRole: true,
  showTime: false,
  opacity: 0.1,
  rotate: -22,
  gapX: 260,
  gapY: 150,
})
const authForm = reactive({
  mode: 'password',
  passwordShowDomainEntry: false,
  passwordShowOidcEntry: false,
  domainLoginUrl: '',
  domainAppid: '',
  domainAppkey: '',
  oidcIssuer: '',
  oidcClientId: '',
  oidcRedirectUri: '',
  oidcScope: 'openid profile email',
  oidcClientSecret: '',
})
const updatedAt = computed(() => {
  const latest = Math.max(0, ...settings.items.map((item) => Number(item.updateTime || 0)))
  if (!latest) return '尚未保存'
  return new Date(latest * 1000).toLocaleString()
})

function applySettingsToForm(): void {
  watermarkForm.enabled = settings.getBoolean('ui.watermark.enabled', import.meta.env.VITE_WATERMARK_ENABLED === 'true')
  watermarkForm.text = settings.getString('ui.watermark.text', import.meta.env.VITE_WATERMARK_TEXT)
  watermarkForm.showUser = settings.getBoolean(
    'ui.watermark.showUser',
    import.meta.env.VITE_WATERMARK_SHOW_USER !== 'false',
  )
  watermarkForm.showRole = settings.getBoolean(
    'ui.watermark.showRole',
    import.meta.env.VITE_WATERMARK_SHOW_ROLE !== 'false',
  )
  watermarkForm.showTime = settings.getBoolean(
    'ui.watermark.showTime',
    import.meta.env.VITE_WATERMARK_SHOW_TIME === 'true',
  )
  watermarkForm.opacity = settings.getNumber(
    'ui.watermark.opacity',
    Number(import.meta.env.VITE_WATERMARK_OPACITY) || 0.1,
  )
  watermarkForm.rotate = settings.getNumber('ui.watermark.rotate', Number(import.meta.env.VITE_WATERMARK_ROTATE) || -22)
  watermarkForm.gapX = settings.getNumber('ui.watermark.gapX', Number(import.meta.env.VITE_WATERMARK_GAP_X) || 260)
  watermarkForm.gapY = settings.getNumber('ui.watermark.gapY', Number(import.meta.env.VITE_WATERMARK_GAP_Y) || 150)

  authForm.mode = settings.getString('auth.login.mode', resolveFallbackLoginMode())
  authForm.passwordShowDomainEntry = settings.getBoolean('auth.password.showDomainEntry', false)
  authForm.passwordShowOidcEntry = settings.getBoolean('auth.password.showOidcEntry', false)
  authForm.domainLoginUrl = settings.getString('auth.domain.loginUrl')
  authForm.domainAppid = settings.getString('auth.domain.appid')
  authForm.domainAppkey = ''
  authForm.oidcIssuer = settings.getString('auth.oidc.issuer')
  authForm.oidcClientId = settings.getString('auth.oidc.clientId')
  authForm.oidcRedirectUri = settings.getString('auth.oidc.redirectUri')
  authForm.oidcScope = settings.getString('auth.oidc.scope', 'openid profile email')
  authForm.oidcClientSecret = ''
}

function resolveFallbackLoginMode(): string {
  if (settings.getBoolean('auth.oidc.enabled', false)) return 'oidc'
  if (settings.getBoolean('auth.domain.enabled', false)) return 'domain'
  return 'password'
}

async function reload(): Promise<void> {
  await settings.loadAdmin()
  applySettingsToForm()
}

async function saveWatermark(): Promise<void> {
  saving.watermark = true
  try {
    await settings.save([
      { settingKey: 'ui.watermark.enabled', settingValue: watermarkForm.enabled },
      { settingKey: 'ui.watermark.text', settingValue: watermarkForm.text },
      { settingKey: 'ui.watermark.showUser', settingValue: watermarkForm.showUser },
      { settingKey: 'ui.watermark.showRole', settingValue: watermarkForm.showRole },
      { settingKey: 'ui.watermark.showTime', settingValue: watermarkForm.showTime },
      { settingKey: 'ui.watermark.opacity', settingValue: watermarkForm.opacity },
      { settingKey: 'ui.watermark.rotate', settingValue: watermarkForm.rotate },
      { settingKey: 'ui.watermark.gapX', settingValue: watermarkForm.gapX },
      { settingKey: 'ui.watermark.gapY', settingValue: watermarkForm.gapY },
    ])
    applySettingsToForm()
    ElMessage.success('水印配置已保存')
  } finally {
    saving.watermark = false
  }
}

async function saveAuth(): Promise<void> {
  saving.auth = true
  try {
    await settings.save([
      { settingKey: 'auth.login.mode', settingValue: authForm.mode },
      { settingKey: 'auth.password.enabled', settingValue: authForm.mode === 'password' },
      { settingKey: 'auth.password.showDomainEntry', settingValue: authForm.passwordShowDomainEntry },
      { settingKey: 'auth.password.showOidcEntry', settingValue: authForm.passwordShowOidcEntry },
      { settingKey: 'auth.domain.enabled', settingValue: authForm.mode === 'domain' },
      { settingKey: 'auth.domain.loginUrl', settingValue: authForm.domainLoginUrl },
      { settingKey: 'auth.domain.appid', settingValue: authForm.domainAppid },
      { settingKey: 'auth.domain.appkey', settingValue: authForm.domainAppkey || '__KEEP__' },
      { settingKey: 'auth.oidc.enabled', settingValue: authForm.mode === 'oidc' },
      { settingKey: 'auth.oidc.issuer', settingValue: authForm.oidcIssuer },
      { settingKey: 'auth.oidc.clientId', settingValue: authForm.oidcClientId },
      { settingKey: 'auth.oidc.redirectUri', settingValue: authForm.oidcRedirectUri },
      { settingKey: 'auth.oidc.scope', settingValue: authForm.oidcScope },
      { settingKey: 'auth.oidc.clientSecret', settingValue: authForm.oidcClientSecret || '__KEEP__' },
    ])
    applySettingsToForm()
    ElMessage.success('登录配置已保存')
  } finally {
    saving.auth = false
  }
}

onMounted(reload)
</script>

<template>
  <PageContainer
    eyebrow="System Settings"
    title="系统设置"
    description="集中管理当前后台的运行时配置。环境变量仍作为兜底，保存后的配置优先级更高。"
  >
    <template #actions>
      <ElButton :icon="Refresh" :loading="settings.loading" @click="reload">刷新</ElButton>
    </template>

    <section class="settings-summary">
      <div>
        <strong>配置来源</strong>
        <span>{{ isMockEnabled() ? '当前浏览器的演示配置' : '数据库优先，环境变量兜底' }}</span>
      </div>
      <div>
        <strong>最近更新</strong>
        <span>{{ updatedAt }}</span>
      </div>
      <div>
        <strong>生效范围</strong>
        <span>保存后刷新运行时配置，水印立即使用新值</span>
      </div>
    </section>

    <ElTabs v-model="activeTab" class="settings-tabs">
      <ElTabPane label="界面与水印" name="watermark">
        <section class="settings-panel panel">
          <PanelHeader title="全局水印" description="用于内部系统截图溯源和合规提示，不替代后端鉴权与审计。">
            <template #actions>
              <ActionGroup>
                <ElButton @click="reload">重置</ElButton>
                <ElButton type="primary" :loading="saving.watermark" @click="saveWatermark">保存水印配置</ElButton>
              </ActionGroup>
            </template>
          </PanelHeader>
          <ElForm class="settings-form" label-position="top">
            <div class="form-grid">
              <ElFormItem label="启用水印">
                <ElSwitch v-model="watermarkForm.enabled" active-text="开启" inactive-text="关闭" />
              </ElFormItem>
              <ElFormItem label="水印文字">
                <ElInput v-model="watermarkForm.text" placeholder="例如：内部系统" clearable />
              </ElFormItem>
              <ElFormItem label="显示当前用户">
                <ElSwitch v-model="watermarkForm.showUser" active-text="显示" inactive-text="隐藏" />
              </ElFormItem>
              <ElFormItem label="显示角色名">
                <ElSwitch v-model="watermarkForm.showRole" active-text="显示" inactive-text="隐藏" />
              </ElFormItem>
              <ElFormItem label="显示时间">
                <ElSwitch v-model="watermarkForm.showTime" active-text="显示" inactive-text="隐藏" />
              </ElFormItem>
              <ElFormItem label="透明度">
                <div class="slider-setting">
                  <ElSlider v-model="watermarkForm.opacity" :min="0.02" :max="0.28" :step="0.01" />
                  <ElInputNumber
                    v-model="watermarkForm.opacity"
                    :min="0.02"
                    :max="0.28"
                    :step="0.01"
                    :precision="2"
                    controls-position="right"
                  />
                </div>
              </ElFormItem>
              <ElFormItem label="旋转角度">
                <div class="slider-setting">
                  <ElSlider v-model="watermarkForm.rotate" :min="-45" :max="0" :step="1" />
                  <ElInputNumber
                    v-model="watermarkForm.rotate"
                    :min="-45"
                    :max="0"
                    :step="1"
                    controls-position="right"
                  />
                </div>
              </ElFormItem>
              <ElFormItem label="水平间距">
                <ElInputNumber v-model="watermarkForm.gapX" :min="180" :max="420" :step="10" />
              </ElFormItem>
              <ElFormItem label="垂直间距">
                <ElInputNumber v-model="watermarkForm.gapY" :min="100" :max="280" :step="10" />
              </ElFormItem>
            </div>
            <div class="watermark-preview">
              <span :style="{ opacity: watermarkForm.opacity, transform: `rotate(${watermarkForm.rotate}deg)` }">
                {{ watermarkForm.text || '内部系统' }} / {{ watermarkForm.showRole ? '角色名 / 用户名' : '用户名' }}
              </span>
            </div>
          </ElForm>
        </section>
      </ElTabPane>

      <ElTabPane label="安全与登录" name="auth">
        <section class="settings-panel panel">
          <PanelHeader
            title="默认登录方式"
            description="保存默认登录方式、登录入口和 OIDC 基础信息。敏感项只允许重新提交，不会明文回显。"
          >
            <template #actions>
              <ActionGroup>
                <ElButton @click="reload">重置</ElButton>
                <ElButton type="primary" :loading="saving.auth" @click="saveAuth">保存登录配置</ElButton>
              </ActionGroup>
            </template>
          </PanelHeader>
          <ElForm class="settings-form" label-position="top">
            <ElRadioGroup v-model="authForm.mode" class="login-mode-grid">
              <ElRadioButton label="password">
                <strong>账号密码</strong>
                <span>优先显示账号密码登录页</span>
              </ElRadioButton>
              <ElRadioButton label="domain">
                <strong>域登录</strong>
                <span>默认跳转统一域账号登录</span>
              </ElRadioButton>
              <ElRadioButton label="oidc">
                <strong>OIDC 登录</strong>
                <span>默认跳转 OAuth2 / OpenID Connect</span>
              </ElRadioButton>
            </ElRadioGroup>

            <section v-if="authForm.mode === 'password'" class="auth-config-section">
              <div class="auth-config-copy">
                <strong>账号密码页入口</strong>
                <span>控制账号密码登录页是否显示域登录和 OIDC 的辅助入口。</span>
              </div>
              <div class="form-grid">
                <ElFormItem label="显示域登录入口">
                  <ElSwitch v-model="authForm.passwordShowDomainEntry" active-text="显示" inactive-text="隐藏" />
                </ElFormItem>
                <ElFormItem label="显示 OIDC 入口">
                  <ElSwitch v-model="authForm.passwordShowOidcEntry" active-text="显示" inactive-text="隐藏" />
                </ElFormItem>
              </div>
            </section>

            <section v-if="authForm.mode === 'domain'" class="auth-config-section">
              <div class="auth-config-copy">
                <strong>域登录配置</strong>
                <span>域登录需要登录地址、AppID 和 AppKey。AppKey 为敏感项，保存后不会明文回显。</span>
              </div>
              <div class="form-grid">
                <ElFormItem label="域登录地址" class="is-wide">
                  <ElInput v-model="authForm.domainLoginUrl" placeholder="https://login.example.com" clearable />
                </ElFormItem>
                <ElFormItem label="AppID">
                  <ElInput v-model="authForm.domainAppid" placeholder="请输入域登录 AppID" clearable />
                </ElFormItem>
                <ElFormItem label="AppKey">
                  <ElInput
                    v-model="authForm.domainAppkey"
                    type="password"
                    show-password
                    placeholder="留空则保持原配置"
                  />
                </ElFormItem>
              </div>
            </section>

            <section v-if="authForm.mode === 'oidc'" class="auth-config-section">
              <div class="auth-config-copy">
                <strong>OIDC 配置</strong>
                <span>OIDC 使用授权码模式对接统一身份服务。Client Secret 为敏感项，保存后不会明文回显。</span>
              </div>
              <div class="form-grid">
                <ElFormItem label="OIDC Issuer">
                  <ElInput v-model="authForm.oidcIssuer" placeholder="https://issuer.example.com" clearable />
                </ElFormItem>
                <ElFormItem label="Client ID">
                  <ElInput v-model="authForm.oidcClientId" clearable />
                </ElFormItem>
                <ElFormItem label="Redirect URI">
                  <ElInput v-model="authForm.oidcRedirectUri" clearable />
                </ElFormItem>
                <ElFormItem label="Scope">
                  <ElInput v-model="authForm.oidcScope" clearable />
                </ElFormItem>
                <ElFormItem label="Client Secret">
                  <ElInput
                    v-model="authForm.oidcClientSecret"
                    type="password"
                    show-password
                    placeholder="留空则保持原配置"
                  />
                </ElFormItem>
              </div>
            </section>
          </ElForm>
        </section>
      </ElTabPane>
    </ElTabs>
  </PageContainer>
</template>

<style scoped>
.settings-summary {
  display: grid;
  margin-bottom: 14px;
  padding: 14px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-panel);
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.settings-summary div {
  display: grid;
  gap: 4px;
}

.settings-summary strong {
  color: var(--text-primary);
  font-size: 13px;
}

.settings-summary span {
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.6;
}

.settings-panel {
  overflow: hidden;
}

.settings-form {
  padding: 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.form-grid .is-wide {
  grid-column: span 2;
}

.login-mode-grid {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.login-mode-grid :deep(.el-radio-button__inner) {
  display: grid;
  width: 100%;
  min-height: 76px;
  align-content: center;
  padding: 12px 14px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  text-align: left;
  background: var(--surface-panel);
  box-shadow: none;
  gap: 5px;
}

.login-mode-grid :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  border-color: color-mix(in srgb, var(--brand-primary) 56%, var(--border-subtle));
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 8%, var(--surface-panel));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--brand-primary) 36%, transparent);
}

.login-mode-grid :deep(.el-radio-button:first-child .el-radio-button__inner),
.login-mode-grid :deep(.el-radio-button:last-child .el-radio-button__inner) {
  border-radius: var(--radius-md);
}

.login-mode-grid strong,
.login-mode-grid span {
  display: block;
}

.login-mode-grid strong {
  font-size: 13px;
}

.login-mode-grid span {
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.5;
}

.auth-config-section {
  display: grid;
  margin-top: 14px;
  padding: 14px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  gap: 14px;
}

.auth-config-copy {
  display: grid;
  gap: 5px;
}

.auth-config-copy strong {
  color: var(--text-primary);
  font-size: 14px;
}

.auth-config-copy span {
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.6;
}

.settings-form :deep(.el-input-number) {
  width: 100%;
}

.slider-setting {
  display: grid;
  width: 100%;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) 116px;
  gap: 12px;
}

.slider-setting :deep(.el-slider) {
  min-width: 0;
}

.slider-setting :deep(.el-input-number) {
  width: 116px;
}

.watermark-preview {
  display: grid;
  min-height: 150px;
  margin-top: 8px;
  place-items: center;
  border: 1px dashed var(--border-subtle);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  background: var(--surface-soft);
  overflow: hidden;
}

.watermark-preview span {
  color: var(--text-primary);
  font-size: 14px;
  transform-origin: center;
}

@media (width <= 820px) {
  .settings-summary,
  .form-grid,
  .login-mode-grid {
    grid-template-columns: 1fr;
  }

  .form-grid .is-wide {
    grid-column: auto;
  }

  .slider-setting {
    grid-template-columns: minmax(0, 1fr) 108px;
  }

  .slider-setting :deep(.el-input-number) {
    width: 108px;
  }
}
</style>
