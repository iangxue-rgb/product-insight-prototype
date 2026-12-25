<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Connection, Delete, Edit, Files, Grid, Link, Plus, Search } from '@element-plus/icons-vue'
import SummaryGrid from '@/components/data/SummaryGrid.vue'
import SummaryItem from '@/components/data/SummaryItem.vue'
import FormDrawer from '@/components/form/FormDrawer.vue'
import ActionGroup from '@/components/page/ActionGroup.vue'
import BlockTitle from '@/components/page/BlockTitle.vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PanelHeader from '@/components/page/PanelHeader.vue'
import WorkbenchLayout from '@/components/page/WorkbenchLayout.vue'
import PermissionCenterTabs from '@/components/permission/PermissionCenterTabs.vue'
import PermissionButton from '@/components/auth/PermissionButton.vue'
import { adminApi } from '@/services/admin-api'
import type { ResourceRecord } from '@/types/admin'

const loading = ref(false)
const saving = ref(false)
const drawer = ref(false)
const resources = ref<ResourceRecord[]>([])
const keyword = ref('')
const selectedResourceId = ref<number>()
const form = reactive<ResourceRecord>(emptyResource())
const parentOptions = computed(() => resources.value.filter((item) => ['group', 'page'].includes(item.resourceType)))
const resourceTypeStats = computed(() => ({
  group: resources.value.filter((item) => item.resourceType === 'group').length,
  page: resources.value.filter((item) => item.resourceType === 'page').length,
  button: resources.value.filter((item) => item.resourceType === 'button').length,
  api: resources.value.filter((item) => item.resourceType === 'api').length,
}))
const visibleTree = computed(() =>
  buildTree(
    resources.value.filter((item) => {
      const value = keyword.value.trim().toLowerCase()
      return !value || `${item.resourceName}${item.resourceCode}${item.path}`.toLowerCase().includes(value)
    }),
  ),
)
const selectedResource = computed(() => resources.value.find((item) => item.id === selectedResourceId.value))
const childResources = computed(() =>
  resources.value
    .filter((item) => item.parentId === selectedResourceId.value)
    .sort((a, b) => a.sortOrder - b.sortOrder),
)

function emptyResource(): ResourceRecord {
  return {
    resourceName: '',
    resourceCode: '',
    resourceType: 'page',
    parentId: 0,
    path: '',
    method: '',
    icon: '',
    sortOrder: 0,
    status: 1,
  }
}

function buildTree(list: ResourceRecord[]): ResourceRecord[] {
  const map = new Map<number, ResourceRecord>()
  const roots: ResourceRecord[] = []
  list.forEach((item) => item.id && map.set(item.id, { ...item, children: [] }))
  map.forEach((item) => {
    const parent = map.get(item.parentId)
    if (parent) parent.children?.push(item)
    else roots.push(item)
  })
  const sort = (nodes: ResourceRecord[]) =>
    nodes.sort((a, b) => a.sortOrder - b.sortOrder).forEach((node) => sort(node.children ?? []))
  sort(roots)
  return roots
}

async function load(): Promise<void> {
  loading.value = true
  try {
    resources.value = (await adminApi.listResources({ page: 1, limit: 1000 })).tblData ?? []
    if (!resources.value.some((item) => item.id === selectedResourceId.value))
      selectedResourceId.value = resources.value[0]?.id
  } finally {
    loading.value = false
  }
}

function edit(row?: unknown): void {
  Object.assign(form, emptyResource(), (row as ResourceRecord | undefined) ?? {})
  drawer.value = true
}

function selectResource(row: ResourceRecord): void {
  selectedResourceId.value = row.id
}

function createChild(parent?: ResourceRecord): void {
  const next = emptyResource()
  if (parent?.id) {
    next.parentId = parent.id
    next.resourceType = parent.resourceType === 'group' ? 'page' : 'button'
  }
  Object.assign(form, next)
  drawer.value = true
}

async function save(): Promise<void> {
  if (!form.resourceName.trim() || !form.resourceCode.trim()) return void ElMessage.warning('请填写资源名称和编码')
  if (form.resourceType !== 'group' && !form.path.trim()) return void ElMessage.warning('请填写路径或权限标识')
  saving.value = true
  try {
    await (form.id ? adminApi.updateResource(form) : adminApi.createResource(form))
    drawer.value = false
    ElMessage.success('资源已保存')
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(value: unknown): Promise<void> {
  const row = value as ResourceRecord
  if (!row.id) return
  await ElMessageBox.confirm(`确认删除资源“${row.resourceName}”？`, '删除资源', { type: 'warning' })
  await adminApi.deleteResource(row.id)
  ElMessage.success('资源已删除')
  if (selectedResourceId.value === row.id) selectedResourceId.value = undefined
  await load()
}

function typeLabel(type: ResourceRecord['resourceType']): string {
  const labels = { group: '分组', page: '页面', button: '按钮', api: '接口' }
  return labels[type] ?? type
}

function typeIcon(type: ResourceRecord['resourceType']) {
  if (type === 'group') return Grid
  if (type === 'page') return Files
  if (type === 'api') return Connection
  return Link
}

onMounted(load)
</script>

<template>
  <PageContainer
    eyebrow="Resource Catalog"
    title="资源目录"
    description="面向平台开发与权限管理员维护菜单、页面、按钮和接口定义；日常成员授权无需进入这里。"
  >
    <template #actions>
      <PermissionButton permission="button:permission_resources:add" type="primary" :icon="Plus" @click="createChild()"
        >添加资源</PermissionButton
      >
    </template>
    <PermissionCenterTabs />
    <WorkbenchLayout aside-width="minmax(320px, 420px)">
      <template #aside>
        <aside class="resource-tree-panel panel">
          <PanelHeader title="资源树" :description="`${resources.length} 项资源定义`" />
          <div class="resource-search">
            <ElInput v-model="keyword" :prefix-icon="Search" clearable placeholder="搜索名称、编码或路径" />
          </div>
          <ElTree
            v-loading="loading"
            class="resource-tree"
            :data="visibleTree"
            node-key="id"
            default-expand-all
            :expand-on-click-node="false"
            :props="{ label: 'resourceName', children: 'children' }"
            @node-click="selectResource"
          >
            <template #default="{ data }">
              <div class="resource-node" :class="{ 'is-active': data.id === selectedResourceId }">
                <ElIcon><component :is="typeIcon(data.resourceType)" /></ElIcon>
                <span>{{ data.resourceName }}</span>
                <small>{{ typeLabel(data.resourceType) }}</small>
              </div>
            </template>
          </ElTree>
        </aside>
      </template>

      <section class="resource-detail panel">
        <PanelHeader
          eyebrow="资源定义"
          :title="selectedResource?.resourceName || '选择资源'"
          :description="selectedResource?.resourceCode || '从左侧选择一个资源，查看结构和维护定义。'"
        >
          <template v-if="selectedResource" #actions>
            <ActionGroup>
              <ElButton :icon="Edit" @click="edit(selectedResource)">编辑</ElButton>
              <PermissionButton
                permission="button:permission_resources:add"
                type="primary"
                :icon="Plus"
                @click="createChild(selectedResource)"
              >
                添加子资源
              </PermissionButton>
              <ElButton type="danger" plain :icon="Delete" @click="remove(selectedResource)">删除</ElButton>
            </ActionGroup>
          </template>
        </PanelHeader>

        <SummaryGrid padding="16px" border-bottom>
          <SummaryItem label="分组" :value="resourceTypeStats.group" />
          <SummaryItem label="页面" :value="resourceTypeStats.page" />
          <SummaryItem label="按钮" :value="resourceTypeStats.button" />
          <SummaryItem label="接口" :value="resourceTypeStats.api" />
        </SummaryGrid>

        <template v-if="selectedResource">
          <section class="detail-grid">
            <article>
              <span>资源类型</span>
              <ElTag effect="plain">{{ typeLabel(selectedResource.resourceType) }}</ElTag>
            </article>
            <article>
              <span>资源状态</span>
              <ElTag :type="selectedResource.status === 1 ? 'success' : 'info'" effect="plain">
                {{ selectedResource.status === 1 ? '启用' : '停用' }}
              </ElTag>
            </article>
            <article>
              <span>排序</span>
              <strong>{{ selectedResource.sortOrder }}</strong>
            </article>
            <article>
              <span>HTTP 方法</span>
              <strong>{{ selectedResource.method || '-' }}</strong>
            </article>
          </section>

          <section class="code-block">
            <div>
              <span>资源编码</span>
              <code>{{ selectedResource.resourceCode }}</code>
            </div>
            <div>
              <span>路径 / 权限标识</span>
              <code>{{ selectedResource.path || '-' }}</code>
            </div>
          </section>

          <section class="children-panel">
            <BlockTitle title="子资源" :description="`${childResources.length} 项`" padded border-bottom />
            <div class="child-list">
              <button
                v-for="child in childResources"
                :key="child.id"
                type="button"
                class="child-item"
                @click="selectResource(child)"
              >
                <ElIcon><component :is="typeIcon(child.resourceType)" /></ElIcon>
                <span>{{ child.resourceName }}</span>
                <ElTag effect="plain" size="small">{{ typeLabel(child.resourceType) }}</ElTag>
              </button>
              <ElEmpty v-if="!childResources.length" description="暂无子资源" />
            </div>
          </section>
        </template>
        <ElEmpty v-else description="请选择一个资源" />
      </section>
    </WorkbenchLayout>
    <FormDrawer v-model="drawer" :title="form.id ? '编辑资源' : '添加资源'" :saving="saving" @submit="save">
      <ElForm label-position="top">
        <ElFormItem label="资源名称" required><ElInput v-model="form.resourceName" /></ElFormItem>
        <ElFormItem label="资源编码" required
          ><ElInput v-model="form.resourceCode" :disabled="Boolean(form.id)" placeholder="例如 page:permission_users"
        /></ElFormItem>
        <div class="form-grid">
          <ElFormItem label="资源类型"
            ><ElSelect v-model="form.resourceType"
              ><ElOption label="分组" value="group" /><ElOption label="页面" value="page" /><ElOption
                label="按钮"
                value="button" /><ElOption label="接口" value="api" /></ElSelect
          ></ElFormItem>
          <ElFormItem label="父资源"
            ><ElSelect v-model="form.parentId" clearable
              ><ElOption label="无" :value="0" /><ElOption
                v-for="item in parentOptions"
                :key="item.id"
                :label="item.resourceName"
                :value="item.id!" /></ElSelect
          ></ElFormItem>
        </div>
        <ElFormItem label="路径 / 权限标识" :required="form.resourceType !== 'group'"
          ><ElInput v-model="form.path"
        /></ElFormItem>
        <div class="form-grid">
          <ElFormItem v-if="form.resourceType === 'api'" label="HTTP 方法"
            ><ElSelect v-model="form.method"
              ><ElOption
                v-for="method in ['GET', 'POST', 'PUT', 'DELETE']"
                :key="method"
                :label="method"
                :value="method" /></ElSelect
          ></ElFormItem>
          <ElFormItem label="排序"><ElInputNumber v-model="form.sortOrder" :min="0" /></ElFormItem>
        </div>
        <ElFormItem label="状态"><ElSwitch v-model="form.status" :active-value="1" :inactive-value="0" /></ElFormItem>
      </ElForm>
    </FormDrawer>
  </PageContainer>
</template>

<style scoped>
.resource-tree-panel,
.resource-detail {
  overflow: hidden;
}

.detail-grid span,
.code-block span {
  color: var(--text-tertiary);
  font-size: 12px;
}

.resource-search {
  padding: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.resource-tree {
  min-height: 520px;
  max-height: 680px;
  overflow: auto;
  padding: 8px 8px 14px;
}

.resource-tree :deep(.el-tree-node__content) {
  height: 38px;
  border-radius: var(--radius-sm);
}

.resource-node {
  display: grid;
  width: 100%;
  min-width: 0;
  align-items: center;
  color: var(--text-primary);
  grid-template-columns: 20px minmax(0, 1fr) auto;
  gap: 8px;
}

.resource-node.is-active {
  color: var(--brand-primary);
  font-weight: 650;
}

.resource-node span,
.child-item span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resource-node small {
  color: var(--text-tertiary);
  font-size: 11px;
}

.detail-grid article,
.code-block,
.children-panel {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-soft);
}

.detail-grid strong {
  color: var(--text-primary);
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}

.detail-grid {
  display: grid;
  padding: 16px 16px 0;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.detail-grid article {
  display: flex;
  min-height: 76px;
  flex-direction: column;
  justify-content: center;
  padding: 12px;
  gap: 8px;
}

.code-block {
  display: grid;
  margin: 12px 16px 0;
  padding: 14px;
  gap: 12px;
}

.code-block div {
  display: grid;
  gap: 6px;
}

.code-block code {
  overflow: hidden;
  color: var(--text-primary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.children-panel {
  margin: 12px 16px 16px;
  overflow: hidden;
}

.child-list {
  min-height: 120px;
}

.child-item {
  display: grid;
  width: 100%;
  min-height: 48px;
  align-items: center;
  padding: 0 14px;
  border: 0;
  border-bottom: 1px solid var(--border-subtle);
  color: var(--text-primary);
  text-align: left;
  background: transparent;
  cursor: pointer;
  grid-template-columns: 20px minmax(0, 1fr) auto;
  gap: 10px;
}

.child-item:hover {
  background: color-mix(in srgb, var(--brand-primary) 8%, transparent);
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (width <= 980px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
}

@media (width <= 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
