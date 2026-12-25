<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Delete, Plus, Search, UserFilled } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import SummaryGrid from '@/components/data/SummaryGrid.vue'
import SummaryItem from '@/components/data/SummaryItem.vue'
import ActionGroup from '@/components/page/ActionGroup.vue'
import BlockTitle from '@/components/page/BlockTitle.vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PanelHeader from '@/components/page/PanelHeader.vue'
import WorkbenchLayout from '@/components/page/WorkbenchLayout.vue'
import PermissionButton from '@/components/auth/PermissionButton.vue'
import { adminApi } from '@/services/admin-api'
import type { DataScope, SpaceAccessOverview, SpaceMemberAccess, SpaceMemberSummary, UserRecord } from '@/types/admin'

interface ScopeForm {
  entityType: string
  mode: DataScope['mode']
  idsText: string
}

const BUILTIN_SCOPE_META = {
  app: {
    label: '示例范围一',
    description: '控制用户可访问的第一类示例数据。',
    idLabel: '示例数据一 ID',
  },
  campaign: {
    label: '示例范围二',
    description: '控制用户可访问的第二类示例数据。',
    idLabel: '示例数据二 ID',
  },
  creative: {
    label: '示例范围三',
    description: '控制用户可访问的第三类示例数据。',
    idLabel: '示例数据三 ID',
  },
}

const route = useRoute()
const router = useRouter()
const spaceId = Number(route.params.id)
const overview = ref<SpaceAccessOverview>()
const allUsers = ref<UserRecord[]>([])
const loading = ref(false)
const saving = ref(false)
const accessLoading = ref(false)
const drawer = ref(false)
const keyword = ref('')
const selectedUserid = ref<number>()
const selectedAccess = ref<SpaceMemberAccess>()
const form = reactive<{ userid?: number; roleIds: number[]; dataScopes: ScopeForm[] }>({
  userid: undefined,
  roleIds: [],
  dataScopes: [],
})
const accessForm = reactive<{ roleIds: number[]; dataScopes: ScopeForm[] }>({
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
const selectedMember = computed(() => overview.value?.members.find((member) => member.userid === selectedUserid.value))

function emptyScopes(): ScopeForm[] {
  return (overview.value?.dataScopeTypes ?? []).map((type) => ({
    entityType: type.entityType,
    mode: 'none',
    idsText: '',
  }))
}

function buildScopeForms(dataScopes: Array<DataScope & { entityType: string }> = []): ScopeForm[] {
  const scopes = emptyScopes()
  dataScopes.forEach((current) => {
    const target = scopes.find((scope) => scope.entityType === current.entityType)
    if (target) {
      target.mode = current.mode
      target.idsText = current.ids.join('\n')
    }
  })
  return scopes
}

function serializeScopes(dataScopes: ScopeForm[]): Array<DataScope & { entityType: string }> {
  return dataScopes.map((scope) => ({
    entityType: scope.entityType,
    mode: scope.mode,
    ids:
      scope.mode === 'allow'
        ? scope.idsText
            .split(/[\n,]/)
            .map((item) => item.trim())
            .filter(Boolean)
        : [],
  }))
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const [access, users] = await Promise.all([
      adminApi.getSpaceAccessOverview(spaceId),
      adminApi.listUsers({ page: 1, limit: 1000 }),
    ])
    overview.value = access
    allUsers.value = users.tblData ?? []
    const nextMember = access.members.find((member) => member.userid === selectedUserid.value) ?? access.members[0]
    if (nextMember) await selectMember(nextMember)
    else {
      selectedUserid.value = undefined
      selectedAccess.value = undefined
    }
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  Object.assign(form, { userid: undefined, roleIds: [], dataScopes: emptyScopes() })
  drawer.value = true
}

async function selectMember(value: unknown): Promise<void> {
  const member = value as SpaceMemberSummary | undefined
  if (!member?.userid) return
  selectedUserid.value = member.userid
  accessLoading.value = true
  try {
    const access = await adminApi.getSpaceMemberAccess(spaceId, member.userid)
    selectedAccess.value = access
    Object.assign(accessForm, { roleIds: access.roleIds.map(Number), dataScopes: buildScopeForms(access.dataScopes) })
  } finally {
    accessLoading.value = false
  }
}

async function save(): Promise<void> {
  if (!form.userid) return void ElMessage.warning('请选择成员')
  if (form.roleIds.length === 0) return void ElMessage.warning('请至少分配一个角色')
  saving.value = true
  try {
    await adminApi.saveSpaceMemberAccess(spaceId, form.userid, form.roleIds, serializeScopes(form.dataScopes))
    drawer.value = false
    ElMessage.success('成员已添加并完成授权')
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(value: unknown): Promise<void> {
  const member = value as SpaceMemberSummary
  await ElMessageBox.confirm(
    `确认将“${member.cnname || member.username}”移出当前空间？角色和数据权限会同时清除。`,
    '移除成员',
    { type: 'warning' },
  )
  await adminApi.removeSpaceMember(spaceId, member.userid)
  ElMessage.success('成员已移出空间')
  await load()
}

function removeSelectedMember(): void {
  if (selectedMember.value) void remove(selectedMember.value)
}

async function saveSelectedAccess(): Promise<void> {
  if (!selectedUserid.value) return
  if (accessForm.roleIds.length === 0) return void ElMessage.warning('请至少分配一个角色')
  saving.value = true
  try {
    await adminApi.saveSpaceMemberAccess(
      spaceId,
      selectedUserid.value,
      accessForm.roleIds,
      serializeScopes(accessForm.dataScopes),
    )
    ElMessage.success('成员权限已更新')
    await load()
  } finally {
    saving.value = false
  }
}

function scopeMeta(entityType: string): { label: string; description: string; idLabel: string } {
  const registered = overview.value?.dataScopeTypes.find((item) => item.entityType === entityType)
  const builtin = BUILTIN_SCOPE_META[entityType as keyof typeof BUILTIN_SCOPE_META]
  return {
    label: builtin?.label ?? registered?.label ?? entityType,
    description: builtin?.description ?? registered?.description ?? '',
    idLabel: builtin?.idLabel ?? registered?.idLabel ?? '实体 ID',
  }
}

function scopeLabel(entityType: string): string {
  return scopeMeta(entityType).label
}

onMounted(load)
</script>

<template>
  <PageContainer
    eyebrow="Space Access"
    :title="overview?.space.spaceName || '空间详情'"
    :description="overview?.space.description || '在当前空间内统一维护成员、角色与数据访问范围。'"
  >
    <template #actions>
      <ElButton :icon="ArrowLeft" @click="router.push('/platform/project-spaces')">返回空间列表</ElButton>
      <PermissionButton
        permission="button:platform_project_spaces:members"
        type="primary"
        :icon="Plus"
        @click="openCreate"
      >
        添加成员
      </PermissionButton>
    </template>

    <SummaryGrid gap="12px" margin="0 0 16px">
      <SummaryItem
        label="空间编码"
        :value="overview?.space.spaceCode || '—'"
        variant="panel"
        min-height="96px"
        padding="18px"
      />
      <SummaryItem
        label="成员数量"
        :value="overview?.members.length ?? 0"
        variant="panel"
        min-height="96px"
        padding="18px"
      />
      <SummaryItem
        label="可用角色模板"
        :value="overview?.roles.length ?? 0"
        variant="panel"
        min-height="96px"
        padding="18px"
      />
      <SummaryItem
        label="空间状态"
        :value="overview?.space.status === 1 ? '正常' : '已停用'"
        variant="panel"
        min-height="96px"
        padding="18px"
      />
    </SummaryGrid>

    <section class="member-panel panel">
      <PanelHeader title="成员与授权" description="按成员查看空间角色、数据范围和最终功能权限。" padding="18px">
        <template #actions>
          <ElInput v-model="keyword" class="panel-search" :prefix-icon="Search" clearable placeholder="搜索成员" />
        </template>
      </PanelHeader>
      <WorkbenchLayout class="access-workbench" aside-width="minmax(260px, 340px)" top-gap="0" gap="0">
        <template #aside>
          <aside v-loading="loading" class="member-list">
            <button
              v-for="member in members"
              :key="member.userid"
              class="member-row"
              :class="{ 'is-active': member.userid === selectedUserid }"
              type="button"
              @click="selectMember(member)"
            >
              <span class="member-avatar"
                ><ElIcon><UserFilled /></ElIcon
              ></span>
              <span class="member-copy">
                <strong>{{ member.cnname || member.username }}</strong>
                <small>{{ member.username }}</small>
              </span>
              <span class="member-meta">{{ member.roles.length }} 角色</span>
            </button>
            <ElEmpty v-if="!loading && !members.length" description="暂无空间成员" />
          </aside>
        </template>

        <section v-loading="accessLoading" class="access-detail">
          <template v-if="selectedMember">
            <header>
              <div class="member-profile">
                <span class="member-avatar is-large">{{
                  (selectedMember.cnname || selectedMember.username).slice(0, 1)
                }}</span>
                <div>
                  <h3>{{ selectedMember.cnname || selectedMember.username }}</h3>
                  <p>{{ selectedMember.username }} · {{ selectedMember.position || '未设置职位' }}</p>
                </div>
              </div>
              <ActionGroup>
                <ElButton type="primary" :loading="saving" @click="saveSelectedAccess">保存授权</ElButton>
                <ElButton type="danger" plain :icon="Delete" @click="removeSelectedMember">移出空间</ElButton>
              </ActionGroup>
            </header>

            <section class="detail-block">
              <BlockTitle title="空间角色" :description="`${accessForm.roleIds.length} 个角色模板`" />
              <ElSelect
                v-model="accessForm.roleIds"
                class="role-select"
                multiple
                collapse-tags
                collapse-tags-tooltip
                filterable
                placeholder="请选择空间角色"
              >
                <ElOption v-for="role in roleOptions" :key="role.id" :value="role.id" :label="role.roleName">
                  <div class="role-option">
                    <span>{{ role.roleName }}</span>
                    <small>{{ role.description || role.roleCode }}</small>
                  </div>
                </ElOption>
              </ElSelect>
            </section>

            <section class="detail-block">
              <BlockTitle title="数据范围" description="未配置时默认为无数据权限" />
              <div class="scope-editor-grid">
                <article v-for="scope in accessForm.dataScopes" :key="scope.entityType">
                  <strong>{{ scopeLabel(scope.entityType) }}</strong>
                  <small>{{ scopeMeta(scope.entityType).description }}</small>
                  <ElRadioGroup v-model="scope.mode" size="small">
                    <ElRadioButton value="none">无权限</ElRadioButton>
                    <ElRadioButton value="all">全部</ElRadioButton>
                    <ElRadioButton value="allow">指定</ElRadioButton>
                  </ElRadioGroup>
                  <ElInput
                    v-if="scope.mode === 'allow'"
                    v-model="scope.idsText"
                    type="textarea"
                    :rows="2"
                    :placeholder="`输入${scopeMeta(scope.entityType).idLabel}，每行一个`"
                  />
                </article>
              </div>
            </section>

            <section class="detail-block">
              <BlockTitle title="最终功能权限" description="由已分配角色模板合并计算" />
              <div class="permission-summary">
                <strong>{{ selectedAccess?.effectiveResources.length ?? 0 }}</strong>
                <span>项页面、按钮或 API 权限</span>
              </div>
            </section>
          </template>
          <ElEmpty v-else description="请选择一个空间成员" />
        </section>
      </WorkbenchLayout>
    </section>

    <ElDrawer v-model="drawer" title="添加成员并授权" size="min(720px, 96vw)" destroy-on-close>
      <ElForm label-position="top">
        <ElFormItem label="成员" required>
          <ElSelect v-model="form.userid" filterable placeholder="搜索并选择平台用户">
            <ElOption
              v-for="user in availableUsers"
              :key="user.userid"
              :value="user.userid"
              :label="`${user.cnname || user.username} (${user.username})`"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="空间角色" required>
          <ElSelect
            v-model="form.roleIds"
            class="role-select"
            multiple
            collapse-tags
            collapse-tags-tooltip
            filterable
            placeholder="请选择空间角色"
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
            <small>{{ scopeMeta(scope.entityType).description }}</small>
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
            :placeholder="`输入${scopeMeta(scope.entityType).idLabel}，每行一个`"
          />
        </section>
      </ElForm>
      <template #footer>
        <ElButton @click="drawer = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="save">保存成员授权</ElButton>
      </template>
    </ElDrawer>
  </PageContainer>
</template>

<style scoped>
.scope-card small,
.muted {
  color: var(--text-tertiary);
  font-size: 12px;
}

.member-panel {
  overflow: hidden;
}

.panel-search {
  width: min(300px, 40vw);
}

.access-workbench {
  min-height: 520px;
}

.member-list {
  overflow: auto;
  border-right: 1px solid var(--border-subtle);
}

.member-row {
  display: grid;
  width: 100%;
  min-height: 66px;
  align-items: center;
  padding: 10px 14px;
  border: 0;
  border-bottom: 1px solid var(--border-subtle);
  color: var(--text-primary);
  text-align: left;
  background: transparent;
  cursor: pointer;
  grid-template-columns: 34px minmax(0, 1fr) auto;
  gap: 10px;
}

.member-row:hover,
.member-row.is-active {
  background: color-mix(in srgb, var(--brand-primary) 9%, transparent);
}

.member-row.is-active {
  box-shadow: inset 3px 0 0 var(--brand-primary);
}

.member-avatar {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 10px;
  color: var(--brand-primary);
  font-weight: 700;
  background: color-mix(in srgb, var(--brand-primary) 10%, transparent);
}

.member-avatar.is-large {
  width: 44px;
  height: 44px;
  color: #fff;
  background: linear-gradient(145deg, #1f2937, #4b5563);
}

.member-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.member-copy strong,
.member-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-meta {
  color: var(--text-tertiary);
  font-size: 12px;
  white-space: nowrap;
}

.access-detail {
  min-width: 0;
  padding: 16px;
}

.access-detail > header,
.member-profile,
.permission-summary {
  display: flex;
  align-items: center;
}

.access-detail > header {
  justify-content: space-between;
  margin-bottom: 14px;
  gap: 16px;
}

.member-profile {
  min-width: 0;
  gap: 12px;
}

.member-profile h3,
.member-profile p {
  margin: 0;
}

.member-profile p {
  margin-top: 4px;
  color: var(--text-tertiary);
  font-size: 12px;
}

.detail-block {
  margin-top: 10px;
  padding: 14px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-soft);
}

.scope-editor-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(180px, 1fr));
  gap: 8px;
}

.scope-editor-grid article {
  display: flex;
  min-height: 150px;
  flex-direction: column;
  padding: 12px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-panel);
  gap: 8px;
}

.scope-editor-grid article small {
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.5;
}

.permission-summary {
  gap: 10px;
}

.permission-summary strong {
  color: var(--brand-primary);
  font-size: 28px;
}

.permission-summary span {
  color: var(--text-tertiary);
  font-size: 12px;
}

.scope-card > div {
  display: flex;
}

.scope-card > div {
  flex-direction: column;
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

@media (width <= 860px) {
  .access-detail > header {
    align-items: flex-start;
    flex-direction: column;
  }

  .scope-editor-grid {
    grid-template-columns: 1fr;
  }
}

@media (width <= 980px) {
  .member-list {
    max-height: 320px;
    border-right: 0;
    border-bottom: 1px solid var(--border-subtle);
  }
}
</style>
