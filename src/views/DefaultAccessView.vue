<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Delete, Edit, Plus, Search, UserFilled } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import SummaryGrid from '@/components/data/SummaryGrid.vue'
import SummaryItem from '@/components/data/SummaryItem.vue'
import RowActions from '@/components/data/RowActions.vue'
import BlockTitle from '@/components/page/BlockTitle.vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PanelHeader from '@/components/page/PanelHeader.vue'
import PermissionButton from '@/components/auth/PermissionButton.vue'
import PermissionCenterTabs from '@/components/permission/PermissionCenterTabs.vue'
import { adminApi } from '@/services/admin-api'
import type {
  DataScope,
  ProjectSpace,
  SpaceAccessOverview,
  SpaceMemberAccess,
  SpaceMemberSummary,
  UserRecord,
} from '@/types/admin'

interface ScopeForm {
  entityType: string
  mode: DataScope['mode']
  idsText: string
}

const DEFAULT_SPACE_CODE = '__default__'

const defaultSpace = ref<ProjectSpace>()
const overview = ref<SpaceAccessOverview>()
const allUsers = ref<UserRecord[]>([])
const loading = ref(false)
const saving = ref(false)
const drawer = ref(false)
const keyword = ref('')
const editingAccess = ref<SpaceMemberAccess>()
const form = reactive<{ userid?: number; roleIds: number[]; dataScopes: ScopeForm[] }>({
  userid: undefined,
  roleIds: [],
  dataScopes: [],
})

const members = computed(() => {
  const value = keyword.value.trim().toLowerCase()
  if (!value) return overview.value?.members ?? []
  return (overview.value?.members ?? []).filter((member) =>
    `${member.cnname ?? ''}${member.username}${member.position ?? ''}`.toLowerCase().includes(value),
  )
})
const existingUserIds = computed(() => new Set((overview.value?.members ?? []).map((member) => member.userid)))
const availableUsers = computed(() =>
  allUsers.value.filter((user) => !existingUserIds.value.has(user.userid) || user.userid === form.userid),
)
const roleOptions = computed(() =>
  (overview.value?.roles ?? []).filter((role) => role.id).map((role) => ({ ...role, id: Number(role.id) })),
)

function emptyScopes(): ScopeForm[] {
  return (overview.value?.dataScopeTypes ?? []).map((type) => ({
    entityType: type.entityType,
    mode: 'none',
    idsText: '',
  }))
}

async function resolveDefaultSpace(): Promise<ProjectSpace | undefined> {
  const data = await adminApi.listProjectSpaces({
    page: 1,
    limit: 1,
    includeSystem: 1,
    spaceCode: DEFAULT_SPACE_CODE,
  })
  return data.tblData?.[0]
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const space = defaultSpace.value ?? (await resolveDefaultSpace())
    if (!space?.id) {
      overview.value = undefined
      ElMessage.error('默认授权空间不存在，请先完成权限 V2 初始化')
      return
    }
    defaultSpace.value = space
    const [access, users] = await Promise.all([
      adminApi.getSpaceAccessOverview(space.id),
      adminApi.listUsers({ page: 1, limit: 1000 }),
    ])
    overview.value = access
    allUsers.value = users.tblData ?? []
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  editingAccess.value = undefined
  Object.assign(form, { userid: undefined, roleIds: [], dataScopes: emptyScopes() })
  drawer.value = true
}

async function openEdit(value: unknown): Promise<void> {
  const member = value as SpaceMemberSummary
  if (!defaultSpace.value?.id) return
  const access = await adminApi.getSpaceMemberAccess(defaultSpace.value.id, member.userid)
  editingAccess.value = access
  const scopes = emptyScopes()
  access.dataScopes.forEach((current) => {
    const target = scopes.find((scope) => scope.entityType === current.entityType)
    if (target) {
      target.mode = current.mode
      target.idsText = current.ids.join('\n')
    }
  })
  Object.assign(form, { userid: member.userid, roleIds: access.roleIds.map(Number), dataScopes: scopes })
  drawer.value = true
}

async function save(): Promise<void> {
  if (!defaultSpace.value?.id) return void ElMessage.warning('默认授权空间未就绪')
  if (!form.userid) return void ElMessage.warning('请选择用户')
  if (form.roleIds.length === 0) return void ElMessage.warning('请至少分配一个角色模板')
  saving.value = true
  try {
    await adminApi.saveSpaceMemberAccess(
      defaultSpace.value.id,
      form.userid,
      form.roleIds,
      form.dataScopes.map((scope) => ({
        entityType: scope.entityType,
        mode: scope.mode,
        ids:
          scope.mode === 'allow'
            ? scope.idsText
                .split(/[\n,]/)
                .map((item) => item.trim())
                .filter(Boolean)
            : [],
      })),
    )
    drawer.value = false
    ElMessage.success(editingAccess.value ? '用户权限已更新' : '用户已完成授权')
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(value: unknown): Promise<void> {
  const member = value as SpaceMemberSummary
  if (!defaultSpace.value?.id) return
  await ElMessageBox.confirm(
    `确认移除“${member.cnname || member.username}”的默认项目权限？角色和数据范围会同时清除。`,
    '移除用户授权',
    { type: 'warning' },
  )
  await adminApi.removeSpaceMember(defaultSpace.value.id, member.userid)
  ElMessage.success('用户授权已移除')
  await load()
}

function scopeLabel(entityType: string): string {
  return overview.value?.dataScopeTypes.find((item) => item.entityType === entityType)?.label ?? entityType
}

function modeLabel(mode: DataScope['mode'], count = 0): string {
  if (mode === 'all') return '全部'
  if (mode === 'allow') return `指定 ${count} 项`
  return '无权限'
}

onMounted(load)
</script>

<template>
  <PageContainer
    eyebrow="Permission Center"
    title="用户授权"
    description="适用于不划分业务空间的项目，在这里直接给平台用户分配角色模板和数据访问范围。"
  >
    <template #actions>
      <PermissionButton permission="button:permission_access:manage" type="primary" :icon="Plus" @click="openCreate">
        添加授权
      </PermissionButton>
    </template>

    <PermissionCenterTabs />

    <SummaryGrid gap="12px" margin="0 0 16px">
      <SummaryItem
        label="授权用户"
        :value="overview?.members.length ?? 0"
        variant="panel"
        min-height="96px"
        padding="18px"
      />
      <SummaryItem
        label="角色模板"
        :value="overview?.roles.length ?? 0"
        variant="panel"
        min-height="96px"
        padding="18px"
      />
      <SummaryItem
        label="数据范围类型"
        :value="overview?.dataScopeTypes.length ?? 0"
        variant="panel"
        min-height="96px"
        padding="18px"
      />
      <SummaryItem label="授权上下文" value="默认项目" variant="panel" min-height="96px" padding="18px" />
    </SummaryGrid>

    <section class="access-panel panel">
      <PanelHeader
        title="默认项目权限"
        description="不创建业务空间时，用户登录后使用这一组默认角色和数据范围。"
        padding="18px"
      >
        <template #actions>
          <ElInput v-model="keyword" class="panel-search" :prefix-icon="Search" clearable placeholder="搜索用户" />
        </template>
      </PanelHeader>
      <ElTable v-loading="loading" :data="members" row-key="userid">
        <ElTableColumn label="用户" min-width="210">
          <template #default="{ row }">
            <div class="member-cell">
              <span>
                <ElIcon><UserFilled /></ElIcon>
              </span>
              <div>
                <strong>{{ row.cnname || row.username }}</strong>
                <small>{{ row.username }}</small>
              </div>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="角色模板" min-width="240">
          <template #default="{ row }">
            <div class="tag-list">
              <ElTag v-for="role in row.roles" :key="role.id" effect="plain">{{ role.roleName }}</ElTag>
              <span v-if="!row.roles.length" class="muted">尚未分配</span>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="数据范围" min-width="260">
          <template #default="{ row }">
            <div class="scope-list">
              <span v-for="scope in row.dataScopes" :key="scope.entityType">
                {{ scopeLabel(scope.entityType) }}：{{ modeLabel(scope.mode, scope.count) }}
              </span>
              <span v-if="!row.dataScopes.length" class="muted">默认无数据权限</span>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="position" label="职位" width="140" />
        <ElTableColumn label="操作" width="190" fixed="right" align="center">
          <template #default="{ row }">
            <RowActions>
              <ElButton text type="primary" :icon="Edit" @click="openEdit(row)">编辑权限</ElButton>
              <ElButton text type="danger" :icon="Delete" @click="remove(row)" />
            </RowActions>
          </template>
        </ElTableColumn>
      </ElTable>
    </section>

    <ElDrawer
      v-model="drawer"
      :title="editingAccess ? '编辑用户权限' : '添加用户授权'"
      size="min(720px, 96vw)"
      destroy-on-close
    >
      <ElForm label-position="top">
        <ElFormItem label="用户" required>
          <ElSelect
            v-model="form.userid"
            filterable
            :disabled="Boolean(editingAccess)"
            placeholder="搜索并选择平台用户"
          >
            <ElOption
              v-for="user in availableUsers"
              :key="user.userid"
              :value="user.userid"
              :label="`${user.cnname || user.username} (${user.username})`"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="角色模板" required>
          <ElSelect
            v-model="form.roleIds"
            class="role-select"
            multiple
            collapse-tags
            collapse-tags-tooltip
            filterable
            placeholder="请选择角色模板"
          >
            <ElOption v-for="role in roleOptions" :key="role.id" :value="role.id" :label="role.roleName">
              <div class="role-option">
                <span>{{ role.roleName }}</span>
                <small>{{ role.description || role.roleCode }}</small>
              </div>
            </ElOption>
          </ElSelect>
        </ElFormItem>

        <BlockTitle
          title="数据访问范围"
          description="未配置时默认为无数据权限。"
          margin-top="26px"
          margin-bottom="12px"
        />
        <section v-for="scope in form.dataScopes" :key="scope.entityType" class="scope-card">
          <div>
            <strong>{{ scopeLabel(scope.entityType) }}</strong>
            <small>{{
              overview?.dataScopeTypes.find((item) => item.entityType === scope.entityType)?.description
            }}</small>
          </div>
          <ElRadioGroup v-model="scope.mode">
            <ElRadioButton value="none">无权限</ElRadioButton>
            <ElRadioButton value="all">全部</ElRadioButton>
            <ElRadioButton value="allow">指定范围</ElRadioButton>
          </ElRadioGroup>
          <ElInput
            v-if="scope.mode === 'allow'"
            v-model="scope.idsText"
            type="textarea"
            :rows="3"
            :placeholder="`输入${overview?.dataScopeTypes.find((item) => item.entityType === scope.entityType)?.idLabel || '实体 ID'}，每行一个`"
          />
        </section>

        <ElAlert
          v-if="editingAccess?.effectiveResources.length"
          :title="`当前角色合计包含 ${editingAccess.effectiveResources.length} 项页面、按钮或 API 权限`"
          type="success"
          :closable="false"
          show-icon
        />
      </ElForm>
      <template #footer>
        <ElButton @click="drawer = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="save">保存用户授权</ElButton>
      </template>
    </ElDrawer>
  </PageContainer>
</template>

<style scoped>
.member-cell small,
.scope-card small,
.muted {
  color: var(--text-tertiary);
  font-size: 12px;
}

.access-panel {
  overflow: hidden;
}

.panel-search {
  width: min(300px, 40vw);
}

.member-cell,
.member-cell div,
.scope-list,
.scope-card > div {
  display: flex;
}

.member-cell {
  align-items: center;
  gap: 10px;
}

.member-cell > span {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 10px;
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 10%, transparent);
}

.member-cell div,
.scope-list,
.scope-card > div {
  flex-direction: column;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.scope-list {
  gap: 4px;
  font-size: 12px;
}

.role-select {
  width: 100%;
}

.role-option {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.role-option small {
  overflow: hidden;
  color: var(--text-tertiary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scope-card {
  display: grid;
  margin-bottom: 10px;
  padding: 14px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  gap: 12px;
}

.scope-card > div {
  gap: 4px;
}
</style>
