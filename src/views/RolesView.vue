<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Edit, Key, Plus, Search } from '@element-plus/icons-vue'
import SummaryGrid from '@/components/data/SummaryGrid.vue'
import SummaryItem from '@/components/data/SummaryItem.vue'
import FormDrawer from '@/components/form/FormDrawer.vue'
import ActionGroup from '@/components/page/ActionGroup.vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PanelHeader from '@/components/page/PanelHeader.vue'
import WorkbenchLayout from '@/components/page/WorkbenchLayout.vue'
import PermissionCenterTabs from '@/components/permission/PermissionCenterTabs.vue'
import PermissionButton from '@/components/auth/PermissionButton.vue'
import { adminApi } from '@/services/admin-api'
import type { ResourceRecord, RoleRecord } from '@/types/admin'

const rows = ref<RoleRecord[]>([])
const resourceTree = ref<ResourceRecord[]>([])
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const permissionLoading = ref(false)
const drawer = ref(false)
const tree = ref()
const currentRole = ref<RoleRecord>()
const selectedPermissionIds = ref<number[]>([])
const query = reactive({
  page: 1,
  limit: 50,
  keyword: '',
  status: undefined as number | undefined,
  searchType: 'fuzzy',
})
const form = reactive<RoleRecord>({ roleName: '', roleCode: '', description: '', status: 1 })
const activeRoleCount = computed(() => rows.value.filter((role) => role.status === 1).length)
const selectedPermissionCount = computed(() => selectedPermissionIds.value.length)
const resourceMap = computed(() => {
  const map = new Map<number, ResourceRecord>()
  const walk = (items: ResourceRecord[]): void => {
    items.forEach((item) => {
      if (item.id) map.set(item.id, item)
      if (item.children?.length) walk(item.children)
    })
  }
  walk(resourceTree.value)
  return map
})
const permissionSummary = computed(() => {
  const summary = { group: 0, page: 0, button: 0, api: 0 }
  selectedPermissionIds.value.forEach((id) => {
    const type = resourceMap.value.get(id)?.resourceType
    if (type === 'group') summary.group += 1
    if (type === 'page') summary.page += 1
    if (type === 'button') summary.button += 1
    if (type === 'api') summary.api += 1
  })
  return summary
})

function buildTree(list: ResourceRecord[]): ResourceRecord[] {
  const map = new Map<number, ResourceRecord>()
  const roots: ResourceRecord[] = []
  list.forEach((item) => item.id && map.set(item.id, { ...item, children: [] }))
  map.forEach((item) => {
    const parent = map.get(item.parentId)
    if (parent) parent.children?.push(item)
    else roots.push(item)
  })
  return roots
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await adminApi.listRoles(query)
    rows.value = data.tblData ?? []
    total.value = data.total ?? rows.value.length
    if (!rows.value.some((role) => role.id === currentRole.value?.id)) {
      currentRole.value = undefined
      selectedPermissionIds.value = []
    }
    if (!currentRole.value && rows.value[0]) await selectRole(rows.value[0])
  } finally {
    loading.value = false
  }
}

function edit(row?: unknown): void {
  Object.assign(
    form,
    (row as RoleRecord | undefined) ?? { id: undefined, roleName: '', roleCode: '', description: '', status: 1 },
  )
  drawer.value = true
}

async function save(): Promise<void> {
  if (!form.roleName.trim() || !form.roleCode.trim()) return void ElMessage.warning('请填写角色名称和编码')
  saving.value = true
  try {
    await (form.id ? adminApi.updateRole(form) : adminApi.createRole(form))
    drawer.value = false
    ElMessage.success('角色已保存')
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(value: unknown): Promise<void> {
  const row = value as RoleRecord
  if (!row.id) return
  await ElMessageBox.confirm(`确认删除角色“${row.roleName}”？`, '删除角色', { type: 'warning' })
  await adminApi.deleteRole(row.id)
  if (currentRole.value?.id === row.id) currentRole.value = undefined
  await load()
}

async function ensureResourceTree(): Promise<void> {
  if (resourceTree.value.length) return
  const all = await adminApi.listResources({ page: 1, limit: 1000 })
  resourceTree.value = buildTree(all.tblData ?? [])
}

async function selectRole(value: unknown): Promise<void> {
  const row = value as RoleRecord
  if (!row.id) return
  currentRole.value = row
  permissionLoading.value = true
  try {
    await ensureResourceTree()
    const assigned = await adminApi.getRolePermissions(row.id)
    const ids = (assigned.resourceIds ?? []).map(Number)
    await nextTick()
    tree.value?.setCheckedKeys(ids)
    selectedPermissionIds.value = [...new Set(ids)]
  } finally {
    permissionLoading.value = false
  }
}

function refreshPermissionCount(): void {
  if (!tree.value) return
  selectedPermissionIds.value = [...new Set([...tree.value.getCheckedKeys(), ...tree.value.getHalfCheckedKeys()])].map(
    Number,
  )
}

async function savePermissions(): Promise<void> {
  if (!currentRole.value?.id) return
  saving.value = true
  try {
    const ids = [...tree.value.getCheckedKeys(), ...tree.value.getHalfCheckedKeys()].map(Number)
    await adminApi.setRolePermissions(currentRole.value.id, [...new Set(ids)])
    selectedPermissionIds.value = [...new Set(ids)]
    ElMessage.success('角色权限已更新')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <PageContainer
    eyebrow="Role Templates"
    title="角色模板"
    description="定义可复用的权限集合；用户进入空间后，再按该空间分配一个或多个角色模板。"
  >
    <PermissionCenterTabs />
    <WorkbenchLayout>
      <template #aside>
        <aside class="role-list panel">
          <PanelHeader title="角色模板" :description="`${activeRoleCount} 个启用，${total} 个模板`">
            <template #actions>
              <PermissionButton permission="button:permission_roles:add" type="primary" :icon="Plus" @click="edit()">
                新增
              </PermissionButton>
            </template>
          </PanelHeader>
          <div class="role-filters">
            <ElInput
              v-model="query.keyword"
              :prefix-icon="Search"
              clearable
              placeholder="搜索角色"
              @keyup.enter="load"
            />
            <ElSelect v-model="query.status" clearable placeholder="状态" @change="load">
              <ElOption label="启用" :value="1" /><ElOption label="停用" :value="0" />
            </ElSelect>
            <ElButton @click="load">查询</ElButton>
          </div>
          <div v-loading="loading" class="role-items">
            <button
              v-for="role in rows"
              :key="role.id"
              class="role-item"
              :class="{ 'is-active': role.id === currentRole?.id }"
              type="button"
              @click="selectRole(role)"
            >
              <span class="role-mark"
                ><ElIcon><Key /></ElIcon
              ></span>
              <span class="role-copy">
                <strong>{{ role.roleName }}</strong>
                <small>{{ role.roleCode }}</small>
              </span>
              <ElTag :type="role.status === 1 ? 'success' : 'info'" effect="plain" size="small">
                {{ role.status === 1 ? '启用' : '停用' }}
              </ElTag>
            </button>
            <ElEmpty v-if="!loading && !rows.length" description="暂无角色模板" />
          </div>
        </aside>
      </template>

      <section class="permission-panel panel">
        <PanelHeader
          eyebrow="功能权限"
          :title="currentRole?.roleName || '选择角色模板'"
          :description="currentRole?.description || '从左侧选择一个角色模板，配置页面、按钮和接口权限。'"
        >
          <template v-if="currentRole" #actions>
            <ActionGroup>
              <ElTag effect="plain">{{ selectedPermissionCount }} 项权限</ElTag>
              <ElButton :icon="Edit" @click="edit(currentRole)">编辑资料</ElButton>
              <ElButton type="danger" plain :icon="Delete" @click="remove(currentRole)">删除</ElButton>
            </ActionGroup>
          </template>
        </PanelHeader>
        <ElAlert
          title="角色模板只定义功能权限；空间内的数据范围，请在“空间管理 / 成员与授权”中配置。"
          type="info"
          :closable="false"
          show-icon
        />
        <div v-if="currentRole" v-loading="permissionLoading" class="permission-body">
          <SummaryGrid margin="0 0 12px">
            <SummaryItem label="资源组" :value="permissionSummary.group" />
            <SummaryItem label="页面" :value="permissionSummary.page" />
            <SummaryItem label="按钮" :value="permissionSummary.button" />
            <SummaryItem label="API" :value="permissionSummary.api" />
          </SummaryGrid>
          <ElTree
            ref="tree"
            class="permission-tree"
            :data="resourceTree"
            node-key="id"
            show-checkbox
            default-expand-all
            :props="{ label: 'resourceName', children: 'children' }"
            @check="refreshPermissionCount"
          />
        </div>
        <ElEmpty v-else description="请选择一个角色模板" />
        <footer v-if="currentRole">
          <span>保存后会立即影响使用该角色模板的空间成员。</span>
          <PermissionButton
            permission="button:permission_roles:set_permissions"
            type="primary"
            :loading="saving"
            @click="savePermissions"
          >
            保存角色权限
          </PermissionButton>
        </footer>
      </section>
    </WorkbenchLayout>
    <FormDrawer v-model="drawer" :title="form.id ? '编辑角色' : '添加角色'" :saving="saving" @submit="save">
      <ElForm label-position="top">
        <ElFormItem label="角色名称" required><ElInput v-model="form.roleName" /></ElFormItem>
        <ElFormItem label="角色编码" required>
          <ElInput v-model="form.roleCode" :disabled="Boolean(form.id)" />
        </ElFormItem>
        <ElFormItem label="说明"><ElInput v-model="form.description" type="textarea" :rows="4" /></ElFormItem>
        <ElFormItem label="状态"><ElSwitch v-model="form.status" :active-value="1" :inactive-value="0" /></ElFormItem>
      </ElForm>
    </FormDrawer>
  </PageContainer>
</template>

<style scoped>
.role-list,
.permission-panel {
  overflow: hidden;
}

.permission-panel footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid var(--border-subtle);
  gap: 14px;
}

.permission-panel footer span,
.role-copy small {
  color: var(--text-tertiary);
  font-size: 12px;
}

.role-filters {
  display: grid;
  padding: 12px;
  border-bottom: 1px solid var(--border-subtle);
  grid-template-columns: minmax(0, 1fr) 98px auto;
  gap: 8px;
}

.role-items {
  min-height: 420px;
  max-height: 620px;
  overflow: auto;
}

.role-item {
  display: grid;
  width: 100%;
  min-height: 66px;
  align-items: center;
  padding: 10px 12px;
  border: 0;
  border-bottom: 1px solid var(--border-subtle);
  color: var(--text-primary);
  text-align: left;
  background: transparent;
  cursor: pointer;
  grid-template-columns: 34px minmax(0, 1fr) auto;
  gap: 10px;
}

.role-item:hover,
.role-item.is-active {
  background: color-mix(in srgb, var(--brand-primary) 9%, transparent);
}

.role-item.is-active {
  box-shadow: inset 3px 0 0 var(--brand-primary);
}

.role-mark {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 10px;
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 10%, transparent);
}

.role-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.role-copy strong,
.role-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.permission-panel :deep(.el-alert) {
  border-radius: 0;
  border-right: 0;
  border-left: 0;
}

.permission-body {
  min-height: 420px;
  padding: 16px;
}

.permission-tree {
  padding: 12px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-soft);
}

.permission-panel footer {
  border-top: 1px solid var(--border-subtle);
  border-bottom: 0;
}
</style>
