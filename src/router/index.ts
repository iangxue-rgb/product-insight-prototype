import { createRouter, createWebHashHistory, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AppShell from '@/components/layout/AppShell.vue'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    icon?: string
    public?: boolean
    permission?: string
    resourceCodes?: string[]
    resourcePaths?: string[]
    nav?: boolean
    platformOnly?: boolean
    requiresSpaces?: boolean
    devOnly?: boolean
    watermark?: boolean
  }
}

const spacesEnabled = import.meta.env.VITE_ENABLE_SPACES === 'true'
const permissionsEnabled = import.meta.env.VITE_ENABLE_PERMISSIONS !== 'false'
export const appRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/',
    component: AppShell,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/DashboardView.vue'),
        meta: {
          title: '数据总览',
          icon: 'DataBoard',
          nav: true,
          permission: 'dashboard:view',
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/page', '/manager'],
        },
      },
      {
        path: 'product-space',
        name: 'product-space',
        component: () => import('@/views/ProductSpaceView.vue'),
        meta: {
          title: '产品空间',
          icon: 'Grid',
          nav: true,
          permission: 'dashboard:view',
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/product-space'],
        },
      },
      {
        path: 'attribution',
        name: 'product-attribution',
        component: () => import('@/views/ProductInsightView.vue'),
        meta: {
          title: '运营归因',
          icon: 'TrendCharts',
          nav: true,
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/attribution', '/insights'],
        },
      },
      {
        path: 'attribution/events',
        name: 'product-attribution-events',
        component: () => import('@/views/ProductInsightView.vue'),
        meta: {
          title: '事件列表',
          icon: 'Menu',
          nav: false,
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/attribution', '/attribution/events', '/insights'],
        },
      },
      {
        path: 'attribution/metrics',
        name: 'product-attribution-metrics',
        component: () => import('@/views/ProductInsightView.vue'),
        meta: {
          title: '核心指标',
          icon: 'DataAnalysis',
          nav: false,
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/attribution', '/attribution/metrics', '/insights'],
        },
      },
      {
        path: 'crashes/issues',
        name: 'product-crash-issues',
        component: () => import('@/views/StabilityIssueListView.vue'),
        meta: {
          title: '崩溃问题列表',
          icon: 'Warning',
          nav: false,
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/crashes', '/crashes/issues', '/insights'],
        },
      },
      {
        path: 'crashes',
        name: 'product-crashes',
        component: () => import('@/views/ProductInsightView.vue'),
        meta: {
          title: '崩溃',
          icon: 'WarningFilled',
          nav: true,
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/crashes', '/insights'],
        },
      },
      {
        path: 'anr/issues',
        name: 'product-anr-issues',
        component: () => import('@/views/StabilityIssueListView.vue'),
        meta: {
          title: 'ANR 问题列表',
          icon: 'Warning',
          nav: false,
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/anr', '/anr/issues', '/insights'],
        },
      },
      {
        path: 'anr',
        name: 'product-anr',
        component: () => import('@/views/ProductInsightView.vue'),
        meta: {
          title: 'ANR',
          icon: 'WarningFilled',
          nav: true,
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/anr', '/insights'],
        },
      },
      {
        path: 'hangs/issues',
        name: 'product-hang-issues',
        component: () => import('@/views/StabilityIssueListView.vue'),
        meta: {
          title: '卡顿问题列表',
          icon: 'TrendCharts',
          nav: false,
          permission: 'dashboard:view',
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/hangs', '/hangs/issues', '/insights'],
        },
      },
      {
        path: 'hangs/metrics',
        name: 'product-hang-metrics',
        component: () => import('@/views/HangMetricsView.vue'),
        meta: {
          title: '卡顿指标分析',
          icon: 'TrendCharts',
          nav: false,
          permission: 'dashboard:view',
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/hangs', '/hangs/metrics', '/insights'],
        },
      },
      {
        path: 'hangs',
        redirect: '/hangs/metrics',
        meta: { title: '卡顿', nav: false },
      },
      {
        path: 'memory',
        name: 'product-memory',
        component: () => import('@/views/StabilityDetailView.vue'),
        meta: {
          title: '内存分析',
          icon: 'Monitor',
          nav: false,
          permission: 'dashboard:view',
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/memory', '/insights'],
        },
      },
      {
        path: 'startup',
        name: 'product-startup',
        component: () => import('@/views/StabilityDetailView.vue'),
        meta: {
          title: '启动分析',
          icon: 'Clock',
          nav: false,
          permission: 'dashboard:view',
          resourceCodes: ['page:dashboard'],
          resourcePaths: ['/dashboard', '/startup', '/insights'],
        },
      },
      {
        path: 'insights',
        redirect: '/attribution',
        meta: { title: '产品洞察', nav: false },
      },
      {
        path: 'platform/project-spaces',
        name: 'project-spaces',
        component: () => import('@/views/ProjectSpacesView.vue'),
        meta: {
          title: '空间管理',
          icon: 'Grid',
          nav: true,
          resourceCodes: ['page:platform_project_spaces'],
          resourcePaths: ['/platform', '/platform/project-spaces'],
          requiresSpaces: true,
        },
      },
      {
        path: 'platform/project-spaces/:id',
        name: 'space-access',
        component: () => import('@/views/SpaceDetailView.vue'),
        meta: {
          title: '成员与授权',
          resourceCodes: ['page:platform_project_spaces'],
          resourcePaths: ['/platform', '/platform/project-spaces'],
          requiresSpaces: true,
        },
      },
      {
        path: 'platform/settings',
        name: 'system-settings',
        component: () => import('@/views/SystemSettingsView.vue'),
        meta: {
          title: '系统设置',
          icon: 'Setting',
          nav: false,
          resourceCodes: ['page:system_settings'],
          resourcePaths: ['/platform/settings'],
          platformOnly: true,
        },
      },
      {
        path: 'permission',
        redirect: () => resolvePermissionLanding(),
        meta: {
          title: '权限中心',
          icon: 'Lock',
          nav: true,
          resourceCodes: [
            'page:permission_access',
            'page:permission_users',
            'page:permission_roles',
            'page:permission_resources',
          ],
          resourcePaths: [
            '/permission',
            '/permission/access',
            '/permission/users',
            '/permission/roles',
            '/permission/resources',
          ],
          platformOnly: true,
        },
      },
      {
        path: 'permission/access',
        name: 'permission-access',
        component: () => import('@/views/DefaultAccessView.vue'),
        meta: {
          title: '用户授权',
          icon: 'Lock',
          nav: false,
          resourceCodes: ['page:permission_access'],
          resourcePaths: ['/permission', '/permission/access'],
          platformOnly: true,
        },
      },
      {
        path: 'permission/resources',
        name: 'resources',
        component: () => import('@/views/ResourceManagementView.vue'),
        meta: {
          title: '资源目录',
          icon: 'Lock',
          nav: false,
          resourceCodes: ['page:permission_resources'],
          resourcePaths: ['/permission', '/permission/resources'],
          platformOnly: true,
        },
      },
      {
        path: 'permission/roles',
        name: 'roles',
        component: () => import('@/views/RolesView.vue'),
        meta: {
          title: '角色模板',
          icon: 'Key',
          nav: false,
          resourceCodes: ['page:permission_roles'],
          resourcePaths: ['/permission', '/permission/roles'],
          platformOnly: true,
        },
      },
      {
        path: 'permission/users',
        name: 'users',
        component: () => import('@/views/UsersView.vue'),
        meta: {
          title: '身份目录',
          icon: 'User',
          nav: false,
          resourceCodes: ['page:permission_users'],
          resourcePaths: ['/permission', '/permission/users'],
          platformOnly: true,
        },
      },
    ],
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('@/views/ResultView.vue'),
    props: { code: '403', title: '无权访问', description: '当前账号没有访问这个页面的权限。' },
    meta: { title: '无权访问', public: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/ResultView.vue'),
    props: { code: '404', title: '页面不存在', description: '链接可能已失效，或者页面已被移动。' },
    meta: { title: '页面不存在', public: true },
  },
]

function resolvePermissionLanding(): string {
  const auth = useAuthStore()
  const sections = [
    {
      path: '/permission/access',
      permissions: ['page:permission_access', '/permission/access'],
      hiddenWhenSpacesEnabled: true,
    },
    { path: '/permission/users', permissions: ['page:permission_users', '/permission/users'] },
    { path: '/permission/roles', permissions: ['page:permission_roles', '/permission/roles'] },
    { path: '/permission/resources', permissions: ['page:permission_resources', '/permission/resources'] },
  ]
  return (
    sections.find((section) => (!section.hiddenWhenSpacesEnabled || !spacesEnabled) && auth.canAny(section.permissions))
      ?.path ?? '/403'
  )
}

const router = createRouter({
  history:
    import.meta.env.VITE_ROUTER_MODE === 'hash'
      ? createWebHashHistory(import.meta.env.BASE_URL)
      : createWebHistory(import.meta.env.BASE_URL),
  routes: appRoutes,
  scrollBehavior: () => ({ top: 0 }),
})

export function canAccessRoute(auth: ReturnType<typeof useAuthStore>, route: RouteRecordRaw): boolean {
  if (/^\/?permission(?:\/|$)/.test(route.path) && !permissionsEnabled) return false
  if (route.meta?.devOnly && !import.meta.env.DEV) return false
  if (route.name === 'permission-access' && spacesEnabled) return false
  if (route.meta?.requiresSpaces && !spacesEnabled) return false
  if (route.meta?.platformOnly && !auth.profile?.isPlatformAdmin) return false
  if (auth.profile?.isPlatformAdmin || auth.profile?.roles.includes('admin')) return true
  const candidates = [
    ...(route.meta?.permission ? [String(route.meta.permission)] : []),
    ...((route.meta?.resourceCodes as string[] | undefined) ?? []),
    ...((route.meta?.resourcePaths as string[] | undefined) ?? []),
  ]
  return candidates.length === 0 || auth.canAny(candidates)
}

router.beforeEach(async (to) => {
  document.title = `${to.meta.title ?? '控制台'} · ${import.meta.env.VITE_APP_TITLE ?? '后台管理系统'}`
  const auth = useAuthStore()
  if (to.name === 'login' && auth.isAuthenticated) return { name: 'dashboard' }
  if (to.meta.public) return true

  if (!auth.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } }
  await auth.ensureProfile()
  if (!canAccessRoute(auth, to.matched[to.matched.length - 1] ?? to)) return { name: 'forbidden' }
  return true
})

export default router
