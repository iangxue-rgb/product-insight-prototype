<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Key, Lock, User } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const spacesEnabled = import.meta.env.VITE_ENABLE_SPACES === 'true'

const tabs = [
  {
    path: '/permission/access',
    label: '用户授权',
    description: '默认项目权限',
    icon: Lock,
    permissions: ['page:permission_access', '/permission/access'],
    hiddenWhenSpacesEnabled: true,
  },
  {
    path: '/permission/users',
    label: '身份目录',
    description: '平台身份',
    icon: User,
    permissions: ['page:permission_users', '/permission/users'],
  },
  {
    path: '/permission/roles',
    label: '角色模板',
    description: '功能权限集合',
    icon: Key,
    permissions: ['page:permission_roles', '/permission/roles'],
  },
  {
    path: '/permission/resources',
    label: '资源目录',
    description: '页面、按钮与 API',
    icon: Lock,
    permissions: ['page:permission_resources', '/permission/resources'],
  },
]

const visibleTabs = computed(() =>
  tabs.filter(
    (tab) =>
      (!tab.hiddenWhenSpacesEnabled || !spacesEnabled) &&
      (auth.profile?.isPlatformAdmin || auth.profile?.roles.includes('admin') || auth.canAny(tab.permissions)),
  ),
)

const activePath = computed({
  get: () => visibleTabs.value.find((tab) => route.path.startsWith(tab.path))?.path ?? visibleTabs.value[0]?.path,
  set: (value) => {
    if (value && value !== route.path) void router.push(value)
  },
})
</script>

<template>
  <section v-if="visibleTabs.length > 1" class="permission-center-tabs panel">
    <ElTabs v-model="activePath" class="domain-tabs">
      <ElTabPane v-for="tab in visibleTabs" :key="tab.path" :name="tab.path">
        <template #label>
          <span class="tab-label">
            <ElIcon><component :is="tab.icon" /></ElIcon>
            <span>{{ tab.label }}</span>
            <small>{{ tab.description }}</small>
          </span>
        </template>
      </ElTabPane>
    </ElTabs>
  </section>
</template>

<style scoped>
.permission-center-tabs {
  margin-bottom: 16px;
  padding: 6px 12px 0;
  overflow: hidden;
}

.domain-tabs :deep(.el-tabs__header) {
  margin: 0;
}

.domain-tabs :deep(.el-tabs__nav-wrap::after) {
  display: none;
}

.domain-tabs :deep(.el-tabs__active-bar) {
  height: 3px;
  border-radius: 999px 999px 0 0;
}

.domain-tabs :deep(.el-tabs__item) {
  height: 58px;
  padding: 0 20px;
}

.tab-label {
  display: inline-grid;
  align-items: center;
  grid-template-columns: auto auto;
  gap: 3px 8px;
}

.tab-label small {
  grid-column: 2;
  color: var(--text-tertiary);
  font-size: 11px;
  font-weight: 500;
}

@media (width <= 720px) {
  .permission-center-tabs {
    padding-inline: 8px;
  }

  .domain-tabs :deep(.el-tabs__item) {
    height: 52px;
    padding: 0 12px;
  }

  .tab-label small {
    display: none;
  }
}
</style>
