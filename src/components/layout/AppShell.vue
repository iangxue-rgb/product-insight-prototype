<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Clock,
  Warning,
  DataBoard,
  DataAnalysis,
  Grid,
  Help,
  Lock,
  Menu,
  Monitor,
  Moon,
  Setting,
  Sunny,
  TrendCharts,
} from '@element-plus/icons-vue'
import FrameworkHelpDrawer from '@/components/layout/FrameworkHelpDrawer.vue'
import AppWatermark from '@/components/layout/AppWatermark.vue'
import CopyRight from '@/components/CopyRight/index.vue'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const theme = useThemeStore()
const appName = import.meta.env.VITE_APP_TITLE ?? '后台管理系统'
const appShortName = import.meta.env.VITE_APP_SHORT_NAME ?? appName.slice(0, 1)
const appSubtitle = import.meta.env.VITE_APP_SUBTITLE ?? 'Admin Console'
const collapsed = ref(false)
const expandedNavGroups = ref<Record<string, boolean>>({})
const mobileOpen = ref(false)
const helpOpen = ref(false)
const demoOpen = ref(false)
const mockEnabled = import.meta.env.VITE_ENABLE_MOCK === 'true'
const permissionsEnabled = import.meta.env.VITE_ENABLE_PERMISSIONS !== 'false'
const DemoSettingsDrawer = defineAsyncComponent(() => import('@/components/layout/DemoSettingsDrawer.vue'))
const spacesEnabled = import.meta.env.VITE_ENABLE_SPACES === 'true'
const frameHelpVisible = import.meta.env.VITE_SHOW_FRAME_HELP !== 'false'
const permissionSections = [
  {
    path: '/permission/access',
    permissions: ['page:permission_access', '/permission/access'],
    hiddenWhenSpacesEnabled: true,
  },
  {
    path: '/permission/users',
    permissions: ['page:permission_users', '/permission/users'],
  },
  {
    path: '/permission/roles',
    permissions: ['page:permission_roles', '/permission/roles'],
  },
  {
    path: '/permission/resources',
    permissions: ['page:permission_resources', '/permission/resources'],
  },
]
const navItems = [
  {
    path: '/dashboard',
    label: '数据总览',
    icon: DataBoard,
    permissions: ['dashboard:view', 'page:dashboard', '/dashboard', '/page', '/manager'],
  },
  {
    path: '/product-space',
    label: '产品空间',
    icon: Grid,
    permissions: ['dashboard:view', 'page:dashboard', '/dashboard', '/product-space'],
  },
  {
    path: '/attribution',
    label: '运营归因',
    icon: TrendCharts,
    permissions: ['dashboard:view', 'page:dashboard', '/dashboard', '/attribution', '/insights'],
    children: [
      { path: '/attribution', label: '归因看板', icon: DataBoard, permissions: [] },
      { path: '/attribution/events', label: '事件列表', icon: Menu, permissions: [] },
      { path: '/attribution/metrics', label: '核心指标', icon: DataAnalysis, permissions: [] },
    ],
  },
  {
    path: '/stability',
    label: '稳定性分析',
    icon: DataAnalysis,
    permissions: ['dashboard:view', 'page:dashboard', '/dashboard', '/crashes', '/insights'],
    children: [
      {
        path: '/crashes',
        label: '崩溃',
        icon: Warning,
        permissions: [],
        children: [
          { path: '/crashes', label: '概览', icon: DataBoard, permissions: [] },
          { path: '/crashes/issues', label: '问题列表', icon: Grid, permissions: [] },
        ],
      },
      {
        path: '/anr',
        label: 'ANR',
        icon: Clock,
        permissions: [],
        children: [
          { path: '/anr', label: '概览', icon: DataBoard, permissions: [] },
          { path: '/anr/issues', label: '问题列表', icon: Grid, permissions: [] },
        ],
      },
      {
        path: '/hangs',
        label: '卡顿',
        icon: TrendCharts,
        permissions: [],
        children: [
          { path: '/hangs/metrics', label: '指标分析', icon: DataBoard, permissions: [] },
          { path: '/hangs/issues', label: '问题列表', icon: Grid, permissions: [] },
        ],
      },
      { path: '/memory', label: '内存', icon: Monitor, permissions: [] },
      { path: '/startup', label: '启动', icon: Clock, permissions: [] },
    ],
  },
  {
    path: '/platform/project-spaces',
    label: '空间管理',
    icon: Grid,
    permissions: ['page:platform_project_spaces', '/platform', '/platform/project-spaces'],
    requiresSpaces: true,
  },
  {
    path: '/permission/access',
    label: '权限中心',
    icon: Lock,
    permissions: [
      'page:permission_access',
      'page:permission_users',
      'page:permission_roles',
      'page:permission_resources',
      '/permission',
      '/permission/access',
      '/permission/users',
      '/permission/roles',
      '/permission/resources',
    ],
    sections: permissionSections,
    activePrefix: '/permission',
    platformOnly: true,
  },
]
const visibleNav = computed(() =>
  navItems.filter(
    (item) =>
      (!('devOnly' in item) || !item.devOnly || import.meta.env.DEV) &&
      (!('mockOnly' in item) || !item.mockOnly || mockEnabled) &&
      (!item.path.startsWith('/permission') || permissionsEnabled) &&
      (!('requiresSpaces' in item) || !item.requiresSpaces || spacesEnabled) &&
      (!item.platformOnly || auth.profile?.isPlatformAdmin) &&
      auth.canAny(item.permissions),
  ),
)
const spaces = computed(() => auth.profile?.spaces ?? [])
const watermarkVisible = computed(() => route.meta.watermark !== false)
const settingsActive = computed(() => route.path === '/platform/settings')
const contextLabel = computed(() => {
  if (['/crashes', '/anr', '/hangs', '/memory', '/startup'].some((path) => route.path.startsWith(path))) {
    return '稳定性分析'
  }
  if (route.path.startsWith('/product-space')) return '产品空间'
  if (route.path.startsWith('/attribution')) return '产品洞察'
  if (route.path.startsWith('/demo')) return '开发规范'
  if (route.path.startsWith('/permission')) return '权限中心'
  if (route.path.startsWith('/platform')) return '平台管理'
  return '工作台'
})

function navTarget(item: (typeof navItems)[number]): string {
  return (
    item.sections?.find((section) => isSectionVisible(section) && auth.canAny(section.permissions))?.path ??
    item.children?.[0]?.children?.[0]?.path ??
    item.children?.[0]?.path ??
    item.path
  )
}

function isSectionVisible(section: (typeof permissionSections)[number]): boolean {
  return !section.hiddenWhenSpacesEnabled || !spacesEnabled
}

function isNavActive(item: (typeof navItems)[number]): boolean {
  return (
    route.path === item.path ||
    Boolean(item.activePrefix && route.path.startsWith(item.activePrefix)) ||
    Boolean(
      item.children?.some(
        (child) =>
          route.path === child.path || Boolean(child.children?.some((grandchild) => route.path === grandchild.path)),
      ),
    )
  )
}

function isNavGroupOpen(item: (typeof navItems)[number]): boolean {
  return expandedNavGroups.value[item.path] ?? isNavActive(item)
}

function toggleNavGroup(item: (typeof navItems)[number]): void {
  if (collapsed.value) {
    const firstChild = item.children?.[0]
    if (firstChild) void router.push(firstChild.path)
    return
  }
  expandedNavGroups.value[item.path] = !isNavGroupOpen(item)
}

async function logout(): Promise<void> {
  auth.signOut()
  await router.replace('/login')
}

async function switchSpace(spaceId: number): Promise<void> {
  await auth.switchSpace(spaceId)
  const current = navItems.find((item) => isNavActive(item))
  if (!current || !auth.canAny(current.permissions)) {
    const first = visibleNav.value[0]
    await router.replace(first ? navTarget(first) : '/403')
  }
}

async function openSystemSettings(): Promise<void> {
  await router.push('/platform/settings')
}
</script>

<template>
  <div class="shell" :class="{ 'is-collapsed': collapsed }">
    <aside class="sidebar" :class="{ 'is-mobile-open': mobileOpen }">
      <div class="brand">
        <div class="brand-mark">{{ appShortName }}</div>
        <div v-show="!collapsed" class="brand-copy">
          <strong>{{ appName }}</strong
          ><span>{{ appSubtitle }}</span>
        </div>
      </div>
      <nav class="nav" aria-label="主导航">
        <p v-show="!collapsed" class="nav-label">工作台</p>
        <div v-for="item in visibleNav" :key="item.path" class="nav-entry">
          <template v-if="item.children?.length">
            <button
              type="button"
              class="nav-item nav-group-toggle"
              :class="{ 'is-active': isNavActive(item) }"
              :title="collapsed ? item.label : undefined"
              :aria-expanded="isNavGroupOpen(item)"
              @click="toggleNavGroup(item)"
            >
              <ElIcon :size="18" class="nav-group-icon"><component :is="item.icon" /></ElIcon>
              <span v-show="!collapsed">{{ item.label }}</span>
              <ElIcon v-if="!collapsed" class="nav-group-caret" :size="14">
                <ArrowDown v-if="isNavGroupOpen(item)" />
                <ArrowRight v-else />
              </ElIcon>
            </button>
            <div v-show="!collapsed && isNavGroupOpen(item)" class="nav-submenu">
              <template v-for="child in item.children" :key="child.path">
                <template v-if="child.children?.length">
                  <button
                    type="button"
                    class="nav-item nav-subitem nav-subgroup-toggle"
                    :class="{ 'is-active': isNavActive(child) }"
                    :aria-expanded="isNavGroupOpen(child)"
                    @click="toggleNavGroup(child)"
                  >
                    <ElIcon :size="16" class="nav-subitem-icon"><component :is="child.icon" /></ElIcon>
                    <span>{{ child.label }}</span>
                    <ElIcon :size="13" class="nav-subgroup-caret">
                      <ArrowDown v-if="isNavGroupOpen(child)" />
                      <ArrowRight v-else />
                    </ElIcon>
                  </button>
                  <div v-show="isNavGroupOpen(child)" class="nav-nested-submenu">
                    <RouterLink
                      v-for="grandchild in child.children"
                      :key="grandchild.path"
                      :to="grandchild.path"
                      class="nav-item nav-nested-subitem"
                      :class="{ 'is-active': route.path === grandchild.path }"
                      @click="mobileOpen = false"
                    >
                      <span>{{ grandchild.label }}</span>
                    </RouterLink>
                  </div>
                </template>
                <RouterLink
                  v-else
                  :to="child.path"
                  class="nav-item nav-subitem"
                  :class="{ 'is-active': route.path === child.path }"
                  @click="mobileOpen = false"
                >
                  <ElIcon :size="16" class="nav-subitem-icon"><component :is="child.icon" /></ElIcon>
                  <span>{{ child.label }}</span>
                </RouterLink>
              </template>
            </div>
          </template>
          <RouterLink
            v-else
            :to="navTarget(item)"
            class="nav-item"
            :class="{ 'is-active': isNavActive(item) }"
            :title="collapsed ? item.label : undefined"
            @click="mobileOpen = false"
          >
            <ElIcon :size="19"><component :is="item.icon" /></ElIcon>
            <span v-show="!collapsed">{{ item.label }}</span>
          </RouterLink>
        </div>
      </nav>
      <div class="sidebar-footer">
        <button class="collapse-button" type="button" @click="collapsed = !collapsed">
          <ElIcon><ArrowLeft /></ElIcon><span v-show="!collapsed">收起导航</span>
        </button>
      </div>
    </aside>

    <button v-if="mobileOpen" class="mobile-mask" type="button" aria-label="关闭导航" @click="mobileOpen = false" />

    <section class="workspace">
      <header class="topbar">
        <button class="icon-button mobile-menu" type="button" aria-label="打开导航" @click="mobileOpen = true">
          <ElIcon :size="20"><Menu /></ElIcon>
        </button>
        <div class="context">
          <span>{{ contextLabel }}</span
          ><b>/</b><strong>{{ route.meta.title }}</strong>
        </div>
        <div class="top-actions">
          <button v-if="mockEnabled" class="icon-button" type="button" aria-label="演示设置" @click="demoOpen = true">
            <ElIcon :size="19"><Monitor /></ElIcon>
          </button>
          <div id="app-product-context" class="topbar-product-slot" />
          <div v-if="spacesEnabled && spaces.length" class="space-switcher">
            <span class="space-switcher-icon">
              <ElIcon><Grid /></ElIcon>
            </span>
            <ElSelect
              class="space-select"
              :model-value="auth.profile?.currentSpace.id || undefined"
              placeholder="选择空间"
              :loading="auth.loading"
              popper-class="space-select-popper"
              @change="switchSpace"
            >
              <ElOption v-for="space in spaces" :key="space.id" :label="space.spaceName" :value="space.id">
                <div class="space-option">
                  <strong>{{ space.spaceName }}</strong>
                  <small>{{ space.spaceCode }}</small>
                </div>
              </ElOption>
            </ElSelect>
          </div>
          <button class="icon-button" type="button" :aria-label="theme.label" @click="theme.toggleDark()">
            <ElIcon :size="19"><Moon v-if="!theme.isDark" /><Sunny v-else /></ElIcon>
          </button>
          <button
            v-if="frameHelpVisible"
            class="icon-button"
            type="button"
            aria-label="框架帮助"
            @click="helpOpen = true"
          >
            <ElIcon :size="19"><Help /></ElIcon>
          </button>
          <button
            v-if="auth.profile?.isPlatformAdmin"
            class="icon-button"
            :class="{ 'is-active': settingsActive }"
            type="button"
            aria-label="系统设置"
            @click="openSystemSettings"
          >
            <ElIcon :size="19"><Setting /></ElIcon>
          </button>
          <ElDropdown trigger="click">
            <button class="profile" type="button">
              <span class="avatar">{{ auth.profile?.displayName.slice(0, 1) ?? '管' }}</span>
              <span class="profile-copy"
                ><strong>{{ auth.profile?.displayName ?? '管理员' }}</strong
                ><small>{{
                  auth.profile?.isPlatformAdmin
                    ? '平台管理员'
                    : auth.profile?.roles.includes('operator')
                      ? '运营'
                      : '只读访客'
                }}</small></span
              >
            </button>
            <template #dropdown>
              <ElDropdownMenu><ElDropdownItem @click="logout">退出登录</ElDropdownItem></ElDropdownMenu>
            </template>
          </ElDropdown>
        </div>
      </header>
      <main class="main">
        <RouterView v-slot="{ Component }">
          <component :is="Component" :key="route.path" />
        </RouterView>
      </main>
      <CopyRight />
      <AppWatermark :enabled="watermarkVisible" />
      <FrameworkHelpDrawer v-model="helpOpen" />
      <DemoSettingsDrawer v-if="mockEnabled" v-model="demoOpen" />
    </section>
  </div>
</template>

<style scoped lang="scss">
.shell {
  --sidebar-width: 244px;

  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  min-height: 100vh;
  transition: grid-template-columns var(--duration-base) var(--ease-standard);
}

.shell.is-collapsed {
  --sidebar-width: 76px;
}

.sidebar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 20px 14px;
  border-right: 1px solid var(--border-subtle);
  background: color-mix(in srgb, var(--surface-raised) 88%, transparent);
  backdrop-filter: blur(20px);
}

.brand {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 0 8px;
  gap: 12px;
}

.brand-mark {
  display: grid;
  flex: 0 0 36px;
  height: 36px;
  place-items: center;
  border-radius: 11px;
  color: #fff;
  font-size: 18px;
  font-weight: 800;
  background: linear-gradient(145deg, #7273ef, #4849c6);
  box-shadow: 0 8px 20px rgb(91 92 226 / 28%);
}

.brand-copy,
.profile-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.brand-copy strong {
  font-size: 15px;
  letter-spacing: 0.02em;
}

.brand-copy span,
.profile-copy small {
  margin-top: 2px;
  color: var(--text-tertiary);
  font-size: 11px;
}

.nav {
  display: flex;
  flex: 1;
  flex-direction: column;
  margin-top: 34px;
  gap: 5px;
}

.nav-entry,
.nav-submenu {
  display: flex;
  flex-direction: column;
}

.nav-entry {
  gap: 3px;
}

.nav-group-toggle {
  width: 100%;
  text-align: left;
}

.nav-group-toggle.is-active {
  color: var(--brand-primary);
  background: transparent;
}

.nav-group-icon {
  color: var(--brand-primary);
}

.nav-group-caret {
  margin-left: auto;
  color: var(--text-tertiary);
}

.nav-submenu {
  margin-left: 24px;
  padding-left: 9px;
  gap: 4px;
}

.nav-subitem {
  position: relative;
  height: 36px;
  padding: 0 12px;
  border-radius: var(--radius-md);
  font-size: 13px;
}

.nav-subitem-icon {
  flex: 0 0 auto;
  color: var(--text-tertiary);
}

.nav-subitem.is-active .nav-subitem-icon {
  color: var(--brand-primary);
}

.nav-subitem.is-active::before {
  position: absolute;
  top: 9px;
  bottom: 9px;
  left: 0;
  width: 2px;
  border-radius: 2px;
  background: var(--brand-primary);
  content: '';
}

.nav-subgroup-toggle {
  height: 36px;
  padding-right: 9px;
  padding-left: 12px;
  font-size: 13px;
}

.nav-subgroup-toggle.is-active {
  color: var(--text-primary);
  background: transparent;
}

.nav-subgroup-caret {
  margin-left: auto;
  color: var(--text-tertiary);
}

.nav-nested-submenu {
  display: flex;
  flex-direction: column;
  margin: 1px 0 4px 18px;
  padding-left: 8px;
  border-left: 1px solid var(--border-subtle);
  gap: 2px;
}

.nav-nested-subitem {
  height: 31px;
  padding: 0 10px;
  border-radius: 6px;
  font-size: 12px;
}

.nav-label {
  margin: 0 12px 9px;
  color: var(--text-tertiary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.nav-item,
.collapse-button {
  display: flex;
  align-items: center;
  height: 44px;
  padding: 0 13px;
  border: 0;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  background: transparent;
  cursor: pointer;
  gap: 12px;
  transition: all var(--duration-fast) var(--ease-standard);
}

.nav-item:hover,
.collapse-button:hover {
  color: var(--text-primary);
  background: var(--surface-soft);
}

.nav-item.router-link-active,
.nav-item.is-active {
  color: var(--brand-primary);
  font-weight: 650;
  background: color-mix(in srgb, var(--brand-primary) 11%, transparent);
}

.sidebar-footer {
  padding-top: 12px;
  border-top: 1px solid var(--border-subtle);
}

.collapse-button {
  width: 100%;
}

.is-collapsed .collapse-button :deep(svg) {
  transform: rotate(180deg);
}

.workspace {
  display: flex;
  min-width: 0;
  min-height: 100vh;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  height: 72px;
  align-items: center;
  justify-content: space-between;
  padding: 0 30px;
  border-bottom: 1px solid var(--border-subtle);
  background: color-mix(in srgb, var(--surface-page) 82%, transparent);
  backdrop-filter: blur(20px);
}

.context {
  display: flex;
  align-items: center;
  color: var(--text-tertiary);
  font-size: 13px;
  gap: 9px;
}

.context b {
  font-weight: 400;
}

.context strong {
  color: var(--text-primary);
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.topbar-product-slot {
  display: flex;
  min-width: 0;
  align-items: center;
}

.space-switcher {
  display: flex;
  width: 206px;
  height: 40px;
  align-items: center;
  padding: 0 8px 0 10px;
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  background: color-mix(in srgb, var(--surface-panel) 92%, transparent);
  box-shadow: 0 8px 20px rgb(15 23 42 / 4%);
  gap: 8px;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard),
    background var(--duration-fast) var(--ease-standard);
}

.space-switcher:hover,
.space-switcher:focus-within {
  border-color: color-mix(in srgb, var(--brand-primary) 34%, var(--border-subtle));
  background: var(--surface-panel);
  box-shadow: 0 10px 24px rgb(15 23 42 / 7%);
}

.space-switcher-icon {
  display: grid;
  flex: 0 0 24px;
  width: 24px;
  height: 24px;
  place-items: center;
  border-radius: 7px;
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 10%, transparent);
}

.space-select {
  flex: 1;
  min-width: 0;
}

.space-select :deep(.el-select__wrapper) {
  min-height: 30px;
  padding: 0;
  box-shadow: none;
  background: transparent;
}

.space-select :deep(.el-select__wrapper.is-focused) {
  box-shadow: none;
}

.space-select :deep(.el-select__selected-item) {
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 650;
}

.space-select :deep(.el-select__placeholder) {
  color: var(--text-primary);
}

.icon-button,
.profile {
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  background: var(--surface-panel);
  cursor: pointer;
}

.icon-button {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 10px;
}

.icon-button:hover,
.icon-button.is-active {
  border-color: color-mix(in srgb, var(--brand-primary) 32%, var(--border-subtle));
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 9%, var(--surface-panel));
}

.profile {
  display: flex;
  align-items: center;
  padding: 3px 7px 3px 4px;
  border-color: transparent;
  border-radius: 12px;
  gap: 9px;
}

.avatar {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 10px;
  color: #fff;
  font-weight: 700;
  background: linear-gradient(145deg, #1f2937, #4b5563);
}

.profile-copy {
  align-items: flex-start;
}

.profile-copy strong {
  font-size: 12px;
}

:global(.space-select-popper .el-select-dropdown__item) {
  height: auto;
  min-height: 46px;
  padding: 8px 12px;
  line-height: 1.2;
}

:global(.space-select-popper .space-option) {
  display: flex;
  min-width: 150px;
  flex-direction: column;
  gap: 4px;
}

:global(.space-select-popper .space-option strong) {
  color: var(--text-primary);
  font-size: 13px;
}

:global(.space-select-popper .space-option small) {
  overflow: hidden;
  color: var(--text-tertiary);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.main {
  box-sizing: border-box;
  width: 100%;
  max-width: none;
  flex: 1;
  margin: 0;
  padding: 28px 32px 32px;
}

.mobile-menu,
.mobile-mask {
  display: none;
}

@media (width <= 860px) {
  .shell,
  .shell.is-collapsed {
    display: block;
  }

  .sidebar {
    position: fixed;
    width: 244px;
    transform: translateX(-102%);
    transition: transform var(--duration-base) var(--ease-standard);
  }

  .sidebar.is-mobile-open {
    transform: translateX(0);
  }

  .mobile-mask {
    position: fixed;
    z-index: 15;
    display: block;
    border: 0;
    inset: 0;
    background: rgb(0 0 0 / 36%);
  }

  .mobile-menu {
    display: grid;
  }

  .context,
  .profile-copy {
    display: none;
  }

  .topbar {
    padding: 0 18px;
  }

  .main {
    padding: 20px 16px;
  }
}
</style>
