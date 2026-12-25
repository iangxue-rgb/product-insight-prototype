<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Key, Plus, Search, View } from '@element-plus/icons-vue'
import RowActions from '@/components/data/RowActions.vue'
import FormDrawer from '@/components/form/FormDrawer.vue'
import FilterBar from '@/components/page/FilterBar.vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PermissionCenterTabs from '@/components/permission/PermissionCenterTabs.vue'
import PermissionButton from '@/components/auth/PermissionButton.vue'
import ProTable from '@/components/data/ProTable.vue'
import { adminApi } from '@/services/admin-api'
import type { ProjectSpace, ResourceRecord, RoleRecord, SpaceMemberAccess, UserRecord } from '@/types/admin'

type UserRow = UserRecord & { isPlatformAdmin?: boolean }
type EffectiveResource = Pick<ResourceRecord, 'resourceCode' | 'resourceName' | 'resourceType'>
type UserSpaceAccess = ProjectSpace &
  Pick<SpaceMemberAccess, 'roles' | 'dataScopes'> & {
    effectiveResources: EffectiveResource[]
    isDefaultSpace?: boolean
  }
type ResourceType = ResourceRecord['resourceType']

const DEFAULT_SPACE_CODE = '__default__'
const spacesEnabled = import.meta.env.VITE_ENABLE_SPACES === 'true'
const router = useRouter()
const rows = ref<UserRow[]>([])
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const spaceAccessLoading = ref(false)
const drawer = ref(false)
const spaceDrawer = ref(false)
const platformUpdatingId = ref<number>()
const defaultSpace = ref<ProjectSpace>()
const platformAdminRole = ref<RoleRecord>()
const currentUser = ref<UserRow>()
const userSpaces = ref<UserSpaceAccess[]>([])
const query = reactive({
  page: 1,
  limit: 50,
  keyword: '',
  status: undefined as number | undefined,
  searchType: 'fuzzy',
})
const form = reactive<Partial<UserRecord> & { pwd: string }>({
  cnname: '',
  username: '',
  position: '',
  status: 1,
  pwd: '',
})
const resourceTypes: ResourceType[] = ['page', 'button', 'api', 'group']
const platformAdminCount = computed(() => rows.value.filter((user) => user.isPlatformAdmin).length)
const activeUserCount = computed(() => rows.value.filter((user) => user.status === 1).length)
const previewSummary = computed(() => ({
  spaces: userSpaces.value.length,
  roles: userSpaces.value.reduce((totalCount, space) => totalCount + space.roles.length, 0),
  resources: userSpaces.value.reduce((totalCount, space) => totalCount + space.effectiveResources.length, 0),
}))

async function loadPlatformAdminContext(): Promise<void> {
  const [spaces, roles] = await Promise.all([
    adminApi.listProjectSpaces({ page: 1, limit: 1, includeSystem: 1, spaceCode: '__default__' }),
    adminApi.listRoles({ page: 1, limit: 1000, searchType: 'roleCode', keyword: 'platform_admin' }),
  ])
  defaultSpace.value = spaces.tblData?.[0]
  platformAdminRole.value = roles.tblData?.find((role) => role.roleCode === 'platform_admin')
}

async function load(): Promise<void> {
  loading.value = true
  try {
    if (!defaultSpace.value || !platformAdminRole.value) await loadPlatformAdminContext()
    const data = await adminApi.listUsers({ ...query, includePlatformAdmin: 1 })
    rows.value = (data.tblData ?? []) as UserRow[]
    total.value = data.total ?? rows.value.length
  } finally {
    loading.value = false
  }
}

function edit(row?: unknown): void {
  Object.assign(
    form,
    (row as UserRecord | undefined) ?? { userid: undefined, cnname: '', username: '', position: '', status: 1 },
  )
  form.pwd = ''
  drawer.value = true
}

async function save(): Promise<void> {
  if (!form.username?.trim() || !form.cnname?.trim()) return void ElMessage.warning('请填写用户名和中文名')
  saving.value = true
  try {
    const payload: Partial<UserRecord> & { pwd?: string } = {
      ...form,
      pwd: form.pwd.trim(),
    }
    if (!payload.pwd) delete payload.pwd
    await (form.userid ? adminApi.updateUser(payload) : adminApi.createUser(payload))
    drawer.value = false
    ElMessage.success(form.userid ? '用户资料已更新' : '平台用户已创建')
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(value: unknown): Promise<void> {
  const row = value as UserRecord
  await ElMessageBox.confirm(
    `确认删除平台用户“${row.cnname || row.username}”？该用户的所有空间成员关系也会删除。`,
    '删除用户',
    { type: 'warning' },
  )
  await adminApi.deleteUser(row.userid)
  ElMessage.success('用户已删除')
  await load()
}

async function togglePlatformAdmin(value: unknown): Promise<void> {
  const row = value as UserRow
  if (!defaultSpace.value?.id || !platformAdminRole.value?.id) {
    ElMessage.warning('平台管理员角色未初始化')
    return
  }
  const nextEnabled = !row.isPlatformAdmin
  await ElMessageBox.confirm(
    nextEnabled
      ? `确认将“${row.cnname || row.username}”设为平台超级管理员？`
      : `确认移除“${row.cnname || row.username}”的平台超级管理员身份？`,
    nextEnabled ? '设为平台管理员' : '移除平台管理员',
    { type: 'warning' },
  )

  platformUpdatingId.value = row.userid
  try {
    const current = await adminApi.getUserRoles(row.userid, defaultSpace.value.id)
    const roleIds = new Set((current.roleIds ?? []).map(Number))
    if (nextEnabled) roleIds.add(platformAdminRole.value.id)
    else roleIds.delete(platformAdminRole.value.id)
    await adminApi.setUserRoles(row.userid, [...roleIds], defaultSpace.value.id)
    row.isPlatformAdmin = nextEnabled
    ElMessage.success(nextEnabled ? '已设为平台管理员' : '已移除平台管理员身份')
  } finally {
    platformUpdatingId.value = undefined
  }
}

async function openSpaceAccess(value: unknown): Promise<void> {
  const row = value as UserRow
  currentUser.value = row
  spaceDrawer.value = true
  spaceAccessLoading.value = true
  try {
    const [userSpaceData, allSpaceData] = await Promise.all([
      adminApi.getUserProjectSpaces(row.userid),
      adminApi.listProjectSpaces({ page: 1, limit: 1000, includeSystem: 1 }),
    ])
    const ids = new Set((userSpaceData.projectSpaceIds ?? []).map(Number))
    const allSpaces = allSpaceData.tblData ?? []
    const spaces = allSpaces.filter((space) => space.id && ids.has(Number(space.id)))
    const systemDefaultSpace =
      defaultSpace.value ??
      allSpaces.find((space) => space.spaceCode === DEFAULT_SPACE_CODE || space.id === defaultSpace.value?.id)
    if (
      !spacesEnabled &&
      systemDefaultSpace?.id &&
      !spaces.some((space) => Number(space.id) === Number(systemDefaultSpace.id))
    ) {
      spaces.unshift(systemDefaultSpace)
    }
    userSpaces.value = await Promise.all(
      spaces.map(async (space) => {
        const access = (await adminApi.getSpaceMemberAccess(space.id as number, row.userid)) as SpaceMemberAccess & {
          error?: string
        }
        if (access.error) {
          return { ...space, roles: [], dataScopes: [], effectiveResources: [] }
        }
        return {
          ...space,
          isDefaultSpace: space.spaceCode === DEFAULT_SPACE_CODE,
          roles: access.roles ?? [],
          dataScopes: access.dataScopes ?? [],
          effectiveResources: access.effectiveResources ?? [],
        }
      }),
    )
  } finally {
    spaceAccessLoading.value = false
  }
}

async function goSpaceAccess(space: UserSpaceAccess): Promise<void> {
  if (!spacesEnabled && space.isDefaultSpace) {
    await router.push('/permission/access')
    return
  }
  if (!space.id) return
  await router.push(`/platform/project-spaces/${space.id}`)
}

function displaySpaceName(space: UserSpaceAccess): string {
  if (!spacesEnabled && space.isDefaultSpace) return '默认项目'
  return space.spaceName
}

function displaySpaceCode(space: UserSpaceAccess): string {
  if (!spacesEnabled && space.isDefaultSpace) return `默认空间 · ${space.spaceCode}`
  return space.spaceCode
}

function resourceTypeLabel(type: ResourceType): string {
  if (type === 'group') return '资源组'
  if (type === 'page') return '页面'
  if (type === 'button') return '按钮'
  return 'API'
}

function resourcesByType(space: UserSpaceAccess, type: ResourceType): EffectiveResource[] {
  return space.effectiveResources.filter((resource) => resource.resourceType === type)
}

function dataScopeModeLabel(mode: SpaceMemberAccess['dataScopes'][number]['mode']): string {
  if (mode === 'all') return '全部数据'
  if (mode === 'allow') return '指定数据'
  return '无数据'
}

function dataScopeDescription(scope: SpaceMemberAccess['dataScopes'][number]): string {
  if (scope.mode === 'allow') return `${scope.ids.length} 个对象`
  return dataScopeModeLabel(scope.mode)
}

onMounted(load)
</script>

<template>
  <PageContainer
    eyebrow="Identity Directory"
    title="身份目录"
    description="维护平台账号、账号状态和平台管理员身份；业务空间内的角色与数据范围在空间成员授权中配置。"
  >
    <template #actions>
      <PermissionButton permission="button:permission_users:add" type="primary" :icon="Plus" @click="edit()">
        添加用户
      </PermissionButton>
    </template>
    <PermissionCenterTabs />
    <section class="identity-rules">
      <div>
        <strong>权限边界</strong>
        <span>这里仅维护平台账号和平台管理员身份，不直接分配业务空间权限。</span>
      </div>
      <div>
        <strong>授权路径</strong>
        <span>创建用户后，请进入空间管理，将用户加入目标空间并配置角色与数据范围。</span>
      </div>
      <div>
        <strong>当前页</strong>
        <span>{{ activeUserCount }} 个启用账号，{{ platformAdminCount }} 个平台管理员。</span>
      </div>
    </section>
    <FilterBar>
      <ElInput
        v-model="query.keyword"
        :prefix-icon="Search"
        clearable
        placeholder="搜索用户名或中文名"
        @keyup.enter="load"
      />
      <ElSelect v-model="query.status" clearable placeholder="全部状态" @change="load">
        <ElOption label="启用" :value="1" /><ElOption label="停用" :value="0" />
      </ElSelect>
      <ElButton @click="load">查询</ElButton>
    </FilterBar>
    <ProTable
      v-model:page="query.page"
      :loading="loading"
      title="平台用户"
      :description="`共 ${total} 个身份`"
      :total="total"
      show-refresh
      class="table"
      @refresh="load"
      @update:page="load"
    >
      <ElTable :data="rows">
        <ElTableColumn label="用户" min-width="220">
          <template #default="{ row }">
            <div class="identity">
              <span>{{ (row.cnname || row.username).slice(0, 1) }}</span>
              <div>
                <strong>{{ row.cnname || row.username }}</strong
                ><small>{{ row.username }}</small>
              </div>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="position" label="职位" width="130" show-overflow-tooltip />
        <ElTableColumn label="所属空间" width="110" align="center">
          <template #default="{ row }">
            <ElButton text type="primary" class="space-count" @click="openSpaceAccess(row)">
              {{ row.spaceCount ?? 0 }}
            </ElButton>
          </template>
        </ElTableColumn>
        <ElTableColumn label="账号状态" width="110">
          <template #default="{ row }">
            <ElTag :type="row.status === 1 ? 'success' : 'info'">{{ row.status === 1 ? '启用' : '停用' }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="平台身份" width="130">
          <template #default="{ row }">
            <ElTag v-if="row.isPlatformAdmin" type="danger" effect="plain">超级管理员</ElTag>
            <ElTag v-else effect="plain">普通用户</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="430" fixed="right" align="center">
          <template #default="{ row }">
            <RowActions>
              <PermissionButton permission="button:permission_users:edit" text type="primary" @click="edit(row)">
                编辑资料
              </PermissionButton>
              <ElButton text type="primary" :icon="View" @click="openSpaceAccess(row)">权限预览</ElButton>
              <PermissionButton
                permission="button:permission_users:platform_admin"
                text
                :type="row.isPlatformAdmin ? 'warning' : 'primary'"
                :loading="platformUpdatingId === row.userid"
                @click="togglePlatformAdmin(row)"
              >
                {{ row.isPlatformAdmin ? '移除平台管理员' : '设为平台管理员' }}
              </PermissionButton>
              <PermissionButton
                permission="button:permission_users:delete"
                text
                type="danger"
                :icon="Delete"
                @click="remove(row)"
              >
                删除
              </PermissionButton>
            </RowActions>
          </template>
        </ElTableColumn>
      </ElTable>
    </ProTable>
    <FormDrawer v-model="drawer" :title="form.userid ? '编辑用户资料' : '添加平台用户'" :saving="saving" @submit="save">
      <ElForm label-position="top">
        <ElFormItem label="中文名" required><ElInput v-model="form.cnname" /></ElFormItem>
        <ElFormItem label="用户名" required>
          <ElInput v-model="form.username" :disabled="Boolean(form.userid)" />
        </ElFormItem>
        <ElFormItem :label="form.userid ? '新密码' : '初始密码'">
          <ElInput
            v-model="form.pwd"
            type="password"
            show-password
            autocomplete="new-password"
            :placeholder="form.userid ? '留空表示不修改密码' : '请输入初始密码'"
          />
        </ElFormItem>
        <ElFormItem label="职位"><ElInput v-model="form.position" /></ElFormItem>
        <ElFormItem label="账号状态">
          <ElSwitch v-model="form.status" :active-value="1" :inactive-value="0" />
        </ElFormItem>
      </ElForm>
    </FormDrawer>
    <ElDrawer
      v-model="spaceDrawer"
      :title="`${currentUser?.cnname || currentUser?.username || '用户'}的权限预览`"
      size="min(900px, 96vw)"
      destroy-on-close
    >
      <section class="permission-preview">
        <header class="preview-hero">
          <span class="preview-avatar">{{ (currentUser?.cnname || currentUser?.username || '用').slice(0, 1) }}</span>
          <div class="preview-copy">
            <strong>{{ currentUser?.cnname || currentUser?.username }}</strong>
            <span>{{ currentUser?.username }} · {{ currentUser?.position || '未设置职位' }}</span>
          </div>
          <div class="preview-stats">
            <div>
              <strong>{{ previewSummary.spaces }}</strong>
              <span>{{ spacesEnabled ? '空间' : '项目' }}</span>
            </div>
            <div>
              <strong>{{ previewSummary.roles }}</strong>
              <span>角色</span>
            </div>
            <div>
              <strong>{{ previewSummary.resources }}</strong>
              <span>权限</span>
            </div>
          </div>
        </header>

        <div v-loading="spaceAccessLoading" class="space-preview-list">
          <article v-for="space in userSpaces" :key="space.id" class="space-preview-card">
            <header class="space-preview-head">
              <span class="space-mark"
                ><ElIcon><Key /></ElIcon
              ></span>
              <div>
                <strong>{{ displaySpaceName(space) }}</strong>
                <small>{{ displaySpaceCode(space) }}</small>
              </div>
              <ElButton type="primary" plain @click="goSpaceAccess(space)">进入授权配置</ElButton>
            </header>

            <div class="space-preview-meta">
              <div>
                <span>角色</span>
                <strong>{{ space.roles.length }}</strong>
              </div>
              <div>
                <span>数据范围</span>
                <strong>{{ space.dataScopes.length }}</strong>
              </div>
              <div>
                <span>有效权限</span>
                <strong>{{ space.effectiveResources.length }}</strong>
              </div>
            </div>

            <section class="preview-block">
              <h3>{{ spacesEnabled ? '空间角色' : '默认项目角色' }}</h3>
              <div class="tag-list">
                <ElTag v-for="role in space.roles" :key="role.id" effect="plain">{{ role.roleName }}</ElTag>
                <span v-if="!space.roles.length" class="muted">尚未分配角色</span>
              </div>
            </section>

            <section class="preview-block">
              <h3>数据访问权限</h3>
              <div class="scope-list">
                <ElTag v-for="scope in space.dataScopes" :key="scope.entityType" effect="plain">
                  {{ scope.entityType }} · {{ dataScopeDescription(scope) }}
                </ElTag>
                <span v-if="!space.dataScopes.length" class="muted">未配置数据范围</span>
              </div>
            </section>

            <section class="preview-block">
              <h3>功能权限</h3>
              <div class="resource-groups">
                <div v-for="type in resourceTypes" :key="type" class="resource-group">
                  <div class="resource-group-title">
                    <span>{{ resourceTypeLabel(type) }}</span>
                    <strong>{{ resourcesByType(space, type).length }}</strong>
                  </div>
                  <div class="resource-tags">
                    <ElTag
                      v-for="resource in resourcesByType(space, type).slice(0, 8)"
                      :key="resource.resourceCode"
                      effect="plain"
                    >
                      {{ resource.resourceName }}
                    </ElTag>
                    <span v-if="resourcesByType(space, type).length > 8" class="more-count">
                      +{{ resourcesByType(space, type).length - 8 }}
                    </span>
                    <span v-if="!resourcesByType(space, type).length" class="muted">无</span>
                  </div>
                </div>
              </div>
            </section>
          </article>
          <ElEmpty
            v-if="!spaceAccessLoading && !userSpaces.length"
            :description="spacesEnabled ? '暂无空间权限' : '暂无默认项目权限'"
          />
        </div>
      </section>
    </ElDrawer>
  </PageContainer>
</template>

<style scoped>
.identity-rules {
  display: grid;
  margin-bottom: 14px;
  padding: 14px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-panel);
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.identity-rules div {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: 2px 8px;
  gap: 4px;
}

.identity-rules div + div {
  border-left: 1px solid var(--border-subtle);
}

.identity-rules strong {
  color: var(--text-primary);
  font-size: 13px;
}

.identity-rules span {
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.6;
}

.table {
  margin-top: 16px;
}

.identity {
  display: flex;
  align-items: center;
  gap: 10px;
}

.space-count {
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  font-weight: 650;
}

.space-count :deep(span) {
  font-weight: 650;
}

.permission-preview {
  display: grid;
  gap: 14px;
}

.preview-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--brand-primary) 9%, transparent), transparent 46%),
    var(--surface-soft);
  gap: 14px;
}

.preview-avatar,
.space-mark {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 11%, transparent);
}

.preview-avatar {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 750;
}

.preview-copy,
.space-preview-head > div {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.preview-copy strong {
  color: var(--text-primary);
  font-size: 16px;
}

.preview-copy span,
.space-preview-head small {
  color: var(--text-tertiary);
  font-size: 12px;
}

.preview-stats {
  display: grid;
  margin-left: auto;
  grid-template-columns: repeat(3, 76px);
  gap: 8px;
}

.preview-stats div,
.space-preview-meta div,
.resource-group {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-panel);
}

.preview-stats div {
  display: grid;
  min-height: 54px;
  place-items: center;
  gap: 2px;
}

.preview-stats strong,
.space-preview-meta strong,
.resource-group-title strong {
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.preview-stats span,
.space-preview-meta span,
.resource-group-title span {
  color: var(--text-tertiary);
  font-size: 12px;
}

.space-preview-list {
  display: grid;
  min-height: 220px;
  gap: 12px;
}

.space-preview-card {
  display: grid;
  padding: 14px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-panel);
  gap: 14px;
}

.space-preview-head {
  display: grid;
  align-items: center;
  grid-template-columns: 36px minmax(0, 1fr) auto;
  gap: 12px;
}

.space-mark {
  width: 36px;
  height: 36px;
  border-radius: 10px;
}

.space-preview-head strong,
.space-preview-head small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.space-preview-meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.space-preview-meta div {
  display: flex;
  min-height: 50px;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
}

.preview-block {
  display: grid;
  gap: 8px;
}

.preview-block h3 {
  margin: 0;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 700;
}

.tag-list,
.scope-list,
.resource-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.resource-groups {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.resource-group {
  display: grid;
  min-height: 92px;
  align-content: flex-start;
  padding: 10px;
  gap: 8px;
}

.resource-group-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.more-count {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  border: 1px dashed var(--border-subtle);
  border-radius: 999px;
  color: var(--text-tertiary);
  font-size: 12px;
}

.identity > span {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 10px;
  color: var(--brand-primary);
  font-weight: 700;
  background: color-mix(in srgb, var(--brand-primary) 10%, transparent);
}

.identity div {
  display: flex;
  flex-direction: column;
}

.identity small,
.muted {
  color: var(--text-tertiary);
  font-size: 12px;
}

@media (width <= 720px) {
  .identity-rules {
    grid-template-columns: 1fr;
  }

  .identity-rules div + div {
    padding-top: 10px;
    border-top: 1px solid var(--border-subtle);
    border-left: 0;
  }

  .preview-hero {
    align-items: flex-start;
    flex-direction: column;
  }

  .space-preview-head {
    grid-template-columns: 1fr;
  }

  .preview-stats,
  .space-preview-meta,
  .resource-groups {
    width: 100%;
    grid-template-columns: 1fr;
  }

  .preview-stats {
    margin-left: 0;
  }
}
</style>
