<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Edit, Plus, Refresh, Search, Setting, User } from '@element-plus/icons-vue'
import RowActions from '@/components/data/RowActions.vue'
import SummaryGrid from '@/components/data/SummaryGrid.vue'
import SummaryItem from '@/components/data/SummaryItem.vue'
import FormDrawer from '@/components/form/FormDrawer.vue'
import ActionGroup from '@/components/page/ActionGroup.vue'
import BlockTitle from '@/components/page/BlockTitle.vue'
import FilterBar from '@/components/page/FilterBar.vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PanelHeader from '@/components/page/PanelHeader.vue'
import WorkbenchLayout from '@/components/page/WorkbenchLayout.vue'
import ProTable from '@/components/data/ProTable.vue'

interface DemoRecord {
  id: number
  name: string
  owner: string
  status: 'running' | 'pending' | 'disabled'
  scope: string
  type: string
  updatedAt: string
}

interface WorkbenchItem {
  id: number
  title: string
  code: string
  status: 'enabled' | 'disabled'
}

interface ComponentSpec {
  name: string
  duty: string
  useWhen: string
}

interface PageRecipe {
  title: string
  scene: string
  components: string[]
}

interface StandardRule {
  title: string
  description: string
}

interface DynamicCondition {
  id: number
  field: string
  operator: string
  value: string
}

const drawerVisible = ref(false)
const detailVisible = ref(false)
const activeTab = ref('guide')
const tablePage = ref(1)
const batchPage = ref(1)
const drawerMode = ref<'create' | 'edit'>('create')
const currentRecord = ref<DemoRecord>()
const selectedBatchRows = ref<DemoRecord[]>([])
const query = reactive({
  keyword: '',
  status: '',
  owner: '',
  scope: '',
  types: [] as string[],
  updatedRange: [] as string[],
  onlyAbnormal: false,
})
const complexForm = reactive({
  name: '',
  code: '',
  owner: '',
  effectiveRange: [] as string[],
  enabled: true,
  approveRequired: true,
  conditions: [
    { id: 1, field: 'owner', operator: 'eq', value: '平台运营' },
    { id: 2, field: 'status', operator: 'neq', value: 'disabled' },
  ] as DynamicCondition[],
  description: '',
})
const records = ref<DemoRecord[]>([
  {
    id: 1,
    name: '资产审核流',
    owner: '平台运营',
    status: 'running',
    scope: '全局',
    type: '审批流',
    updatedAt: '2026-07-02 18:20',
  },
  {
    id: 2,
    name: '权限变更审批',
    owner: '系统管理',
    status: 'pending',
    scope: '空间内',
    type: '权限策略',
    updatedAt: '2026-07-02 15:46',
  },
  {
    id: 3,
    name: '内容发布策略',
    owner: '内容中台',
    status: 'running',
    scope: '指定目录',
    type: '发布策略',
    updatedAt: '2026-07-01 22:10',
  },
  {
    id: 4,
    name: '临时访问策略',
    owner: '安全团队',
    status: 'disabled',
    scope: '指定成员',
    type: '临时访问',
    updatedAt: '2026-06-30 09:12',
  },
])
const workbenchItems = ref<WorkbenchItem[]>([
  { id: 1, title: '空间管理员', code: 'space_admin', status: 'enabled' },
  { id: 2, title: '内容审核员', code: 'content_reviewer', status: 'enabled' },
  { id: 3, title: '只读观察员', code: 'readonly_viewer', status: 'disabled' },
])
const ownerOptions = ['平台运营', '系统管理', '内容中台', '安全团队']
const scopeOptions = ['全局', '空间内', '指定目录', '指定成员']
const typeOptions = ['审批流', '发布策略', '权限策略', '临时访问']
const componentSpecs: ComponentSpec[] = [
  { name: 'PageContainer', duty: '页面标题、描述、页面级操作', useWhen: '所有后台业务页面的最外层容器' },
  { name: 'FilterBar', duty: '查询条件排列与响应式换行', useWhen: '列表页、管理页、检索页的筛选区' },
  { name: 'ProTable', duty: '表格容器、工具栏、分页区', useWhen: '标准列表页和带分页的数据管理页' },
  { name: 'RowActions', duty: '表格行操作按钮排列', useWhen: 'Element Plus 表格操作列' },
  { name: 'WorkbenchLayout', duty: '左侧列表/树 + 右侧详情', useWhen: '权限、资源、成员授权等高频配置页' },
  { name: 'PanelHeader', duty: '面板标题、说明、右侧操作', useWhen: '卡片面板、工作台详情、列表侧栏顶部' },
  { name: 'SummaryGrid / SummaryItem', duty: '指标卡片与统计摘要', useWhen: '页面概览、详情摘要、权限数量统计' },
  { name: 'BlockTitle', duty: '内容块标题和辅助说明', useWhen: '表单分组、授权配置块、子资源列表' },
  { name: 'ActionGroup', duty: '详情区或面板区操作按钮组', useWhen: '非表格行的操作按钮集合' },
]
const pageRecipes: PageRecipe[] = [
  {
    title: '标准列表页',
    scene: '空间管理、身份目录、运营活动等以表格为主体的页面。',
    components: ['PageContainer', 'FilterBar', 'ProTable', 'RowActions', 'FormDrawer'],
  },
  {
    title: '工作台页',
    scene: '角色模板、资源目录、成员授权等需要连续配置的页面。',
    components: ['PageContainer', 'WorkbenchLayout', 'PanelHeader', 'SummaryGrid', 'BlockTitle', 'ActionGroup'],
  },
  {
    title: '详情配置页',
    scene: '有摘要指标、详情属性、可编辑区块的配置页。',
    components: ['PageContainer', 'SummaryGrid', 'PanelHeader', 'BlockTitle', 'FormDrawer'],
  },
  {
    title: '批量操作页',
    scene: '账号、资源、策略等需要多选后统一启停、转交或删除的页面。',
    components: ['PageContainer', 'FilterBar', 'ProTable selection', 'ActionGroup', 'RowActions'],
  },
  {
    title: '复杂表单页',
    scene: '规则配置、审批策略、准入条件等字段较多且需要分组提交的页面。',
    components: ['PageContainer', 'PanelHeader', 'BlockTitle', 'ActionGroup', 'FormDrawer'],
  },
]
const standardRules: StandardRule[] = [
  {
    title: '不要重复写筛选区和操作列样式',
    description: '筛选区统一使用 FilterBar，表格操作列统一使用 RowActions。',
  },
  {
    title: '高频配置页优先使用工作台布局',
    description: '左侧负责对象选择，右侧负责详情、摘要、保存操作，减少页面跳转。',
  },
  {
    title: '面板顶部不要各写一套 header',
    description: '标题、说明、右侧按钮统一使用 PanelHeader，块标题统一使用 BlockTitle。',
  },
  {
    title: '页面说明要短，信息尽量结构化',
    description: '使用标签、数量、状态、操作入口表达信息，避免大段解释文案。',
  },
]
const currentItem = ref(workbenchItems.value[0])
const form = reactive({ name: '', code: '', owner: '', description: '', enabled: true })
const drawerTitle = computed(() => (drawerMode.value === 'edit' ? '编辑示例' : '新建示例'))
const filteredRecords = computed(() =>
  records.value.filter((item) => {
    const matchedKeyword = !query.keyword || `${item.name}${item.owner}${item.scope}`.includes(query.keyword)
    const matchedStatus = !query.status || item.status === query.status
    const matchedOwner = !query.owner || item.owner === query.owner
    const matchedScope = !query.scope || item.scope === query.scope
    const matchedType = !query.types.length || query.types.includes(item.type)
    const updatedDate = item.updatedAt.slice(0, 10)
    const matchedDate =
      query.updatedRange.length !== 2 || (updatedDate >= query.updatedRange[0] && updatedDate <= query.updatedRange[1])
    const matchedAbnormal = !query.onlyAbnormal || item.status !== 'running'
    return (
      matchedKeyword && matchedStatus && matchedOwner && matchedScope && matchedType && matchedDate && matchedAbnormal
    )
  }),
)

function statusMeta(status: DemoRecord['status']): { label: string; type: 'success' | 'warning' | 'info' } {
  if (status === 'running') return { label: '运行中', type: 'success' }
  if (status === 'pending') return { label: '待确认', type: 'warning' }
  return { label: '已停用', type: 'info' }
}

function openDrawer(): void {
  drawerMode.value = 'create'
  Object.assign(form, { name: '', code: '', owner: '', description: '', enabled: true })
  drawerVisible.value = true
}

function resetQuery(): void {
  Object.assign(query, {
    keyword: '',
    status: '',
    owner: '',
    scope: '',
    types: [],
    updatedRange: [],
    onlyAbnormal: false,
  })
}

function refreshDemoTable(): void {
  ElMessage.success('示例列表已刷新')
}

function handleBatchSelection(rows: DemoRecord[]): void {
  selectedBatchRows.value = rows
}

async function confirmBulkAction(action: string): Promise<void> {
  if (!selectedBatchRows.value.length) {
    ElMessage.warning('请先选择需要操作的记录')
    return
  }
  await ElMessageBox.confirm(`确认对 ${selectedBatchRows.value.length} 条记录执行“${action}”？`, '批量操作确认', {
    type: 'warning',
  })
  const selectedIds = selectedBatchRows.value.map((item) => item.id)
  if (action.includes('删除')) {
    records.value = records.value.filter((item) => !selectedIds.includes(item.id))
  } else {
    const nextStatus = action.includes('启用') ? 'running' : 'disabled'
    records.value = records.value.map((item) =>
      selectedIds.includes(item.id) ? { ...item, status: nextStatus } : item,
    )
  }
  selectedBatchRows.value = []
  ElMessage.success(`${action}已提交`)
}

function addCondition(): void {
  const nextId = Math.max(0, ...complexForm.conditions.map((item) => item.id)) + 1
  complexForm.conditions.push({ id: nextId, field: 'scope', operator: 'eq', value: '' })
}

function removeCondition(id: number): void {
  if (complexForm.conditions.length <= 1) {
    ElMessage.warning('至少保留一个条件')
    return
  }
  complexForm.conditions = complexForm.conditions.filter((item) => item.id !== id)
}

function resetComplexForm(): void {
  Object.assign(complexForm, {
    name: '',
    code: '',
    owner: '',
    effectiveRange: [],
    enabled: true,
    approveRequired: true,
    conditions: [{ id: 1, field: 'owner', operator: 'eq', value: '' }],
    description: '',
  })
}

function saveComplexForm(continueCreate = false): void {
  if (!complexForm.name.trim() || !complexForm.code.trim() || !complexForm.owner) {
    ElMessage.warning('请完善名称、编码和负责人')
    return
  }
  if (complexForm.conditions.some((item) => !item.field || !item.operator || !item.value.trim())) {
    ElMessage.warning('请完善动态条件')
    return
  }
  ElMessage.success(continueCreate ? '已保存，继续创建下一条' : '复杂表单已保存')
  if (continueCreate) resetComplexForm()
}

function editRecord(value: unknown): void {
  const row = value as DemoRecord
  drawerMode.value = 'edit'
  detailVisible.value = false
  Object.assign(form, {
    name: row.name,
    code: `demo_${row.id}`,
    owner: row.owner,
    description: `${row.name} 的配置说明`,
    enabled: row.status !== 'disabled',
  })
  drawerVisible.value = true
}

function viewRecord(value: unknown): void {
  const row = value as DemoRecord
  currentRecord.value = row
  detailVisible.value = true
}

function saveDemoForm(): void {
  drawerVisible.value = false
  ElMessage.success('示例表单已保存')
}
</script>

<template>
  <PageContainer
    eyebrow="Admin Standard"
    title="后台页面规范"
    description="开发期样板页面，用于校准后台标题区、筛选区、表格、工作台、抽屉和状态区的默认呈现。"
  >
    <template #actions>
      <ElButton :icon="Refresh">刷新</ElButton>
      <ElButton type="primary" :icon="Plus" @click="openDrawer">新建示例</ElButton>
    </template>

    <ElTabs v-model="activeTab" class="standard-tabs">
      <ElTabPane label="规范总览" name="guide">
        <section class="guide-grid">
          <article class="guide-panel panel">
            <PanelHeader title="页面类型与组件组合" description="新页面先判断页面类型，再按推荐组合搭建骨架。" />
            <div class="recipe-list">
              <article v-for="recipe in pageRecipes" :key="recipe.title" class="recipe-item">
                <BlockTitle :title="recipe.title" :description="recipe.scene" margin-bottom="10px" />
                <div class="component-chain">
                  <ElTag v-for="component in recipe.components" :key="component" effect="plain">
                    {{ component }}
                  </ElTag>
                </div>
              </article>
            </div>
          </article>

          <article class="guide-panel panel">
            <PanelHeader title="组件职责" description="每个结构组件只解决一种稳定问题，避免页面内重复写样式。" />
            <div class="component-specs">
              <div v-for="spec in componentSpecs" :key="spec.name" class="component-spec">
                <strong>{{ spec.name }}</strong>
                <span>{{ spec.duty }}</span>
                <small>{{ spec.useWhen }}</small>
              </div>
            </div>
          </article>
        </section>

        <section class="rules-panel panel">
          <PanelHeader title="落地约束" description="这些约束用于减少页面风格漂移，新增页面默认遵守。" />
          <div class="rule-grid">
            <article v-for="rule in standardRules" :key="rule.title" class="rule-card">
              <strong>{{ rule.title }}</strong>
              <span>{{ rule.description }}</span>
            </article>
          </div>
        </section>

        <section class="composition-panel panel">
          <PanelHeader title="推荐骨架" description="复制结构时保留组件组合，业务字段和接口在页面内实现。" />
          <div class="composition-grid">
            <article>
              <BlockTitle title="列表页" description="检索、批量操作、分页管理" />
              <code>PageContainer / FilterBar / ProTable / RowActions / FormDrawer</code>
            </article>
            <article>
              <BlockTitle title="工作台页" description="对象选择、详情编辑、权限配置" />
              <code>PageContainer / WorkbenchLayout / PanelHeader / SummaryGrid / BlockTitle</code>
            </article>
          </div>
        </section>
      </ElTabPane>

      <ElTabPane label="标准列表" name="list">
        <FilterBar columns="minmax(260px, 1.4fr) 150px 150px 150px minmax(210px, 1fr) minmax(260px, 1.2fr) auto auto">
          <ElInput v-model="query.keyword" :prefix-icon="Search" clearable placeholder="搜索名称、负责人或范围" />
          <ElSelect v-model="query.status" clearable placeholder="全部状态">
            <ElOption label="运行中" value="running" />
            <ElOption label="待确认" value="pending" />
            <ElOption label="已停用" value="disabled" />
          </ElSelect>
          <ElSelect v-model="query.owner" clearable placeholder="负责人">
            <ElOption v-for="owner in ownerOptions" :key="owner" :label="owner" :value="owner" />
          </ElSelect>
          <ElSelect v-model="query.scope" clearable placeholder="范围">
            <ElOption v-for="scope in scopeOptions" :key="scope" :label="scope" :value="scope" />
          </ElSelect>
          <ElSelect v-model="query.types" multiple collapse-tags collapse-tags-tooltip clearable placeholder="策略类型">
            <ElOption v-for="type in typeOptions" :key="type" :label="type" :value="type" />
          </ElSelect>
          <ElDatePicker
            v-model="query.updatedRange"
            type="daterange"
            range-separator="-"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
          />
          <ElSwitch v-model="query.onlyAbnormal" active-text="仅异常" />
          <ActionGroup :wrap="false">
            <ElButton type="primary">查询</ElButton>
            <ElButton @click="resetQuery">重置</ElButton>
          </ActionGroup>
        </FilterBar>
        <div class="filter-note">
          <ElTag effect="plain">筛选区规范</ElTag>
          <span>高频条件前置，低频条件靠后；日期范围和多选下拉需要给稳定宽度，移动端统一堆叠。</span>
        </div>

        <ProTable
          v-model:page="tablePage"
          title="策略列表"
          :description="`${filteredRecords.length} 条记录`"
          :total="filteredRecords.length"
          show-refresh
          class="standard-table"
          @refresh="refreshDemoTable"
        >
          <template #actions>
            <div class="toolbar-actions">
              <ElButton>批量停用</ElButton>
              <ElButton type="primary" :icon="Plus" @click="openDrawer">新建</ElButton>
            </div>
          </template>
          <ElTable :data="filteredRecords">
            <ElTableColumn prop="name" label="名称" min-width="180" show-overflow-tooltip />
            <ElTableColumn prop="owner" label="负责人" width="130" />
            <ElTableColumn prop="scope" label="范围" width="130" />
            <ElTableColumn prop="type" label="类型" width="120" />
            <ElTableColumn label="状态" width="110">
              <template #default="{ row }">
                <ElTag :type="statusMeta(row.status).type" effect="plain">{{ statusMeta(row.status).label }}</ElTag>
              </template>
            </ElTableColumn>
            <ElTableColumn prop="updatedAt" label="更新时间" width="170" />
            <ElTableColumn label="操作" width="170" fixed="right" align="center">
              <template #default="{ row }">
                <RowActions>
                  <ElButton text type="primary" @click="editRecord(row)">编辑</ElButton>
                  <ElButton text type="primary" @click="viewRecord(row)">详情</ElButton>
                </RowActions>
              </template>
            </ElTableColumn>
          </ElTable>
        </ProTable>
      </ElTabPane>

      <ElTabPane label="工作台" name="workbench">
        <WorkbenchLayout>
          <template #aside>
            <aside class="workbench-list panel">
              <PanelHeader title="角色集合" :description="`${workbenchItems.length} 个模板`">
                <template #actions>
                  <ElButton type="primary" :icon="Plus">新增</ElButton>
                </template>
              </PanelHeader>
              <button
                v-for="item in workbenchItems"
                :key="item.id"
                class="workbench-item"
                :class="{ 'is-active': item.id === currentItem.id }"
                type="button"
                @click="currentItem = item"
              >
                <span class="item-icon"
                  ><ElIcon><User /></ElIcon
                ></span>
                <span>
                  <strong>{{ item.title }}</strong>
                  <small>{{ item.code }}</small>
                </span>
                <ElTag :type="item.status === 'enabled' ? 'success' : 'info'" effect="plain" size="small">
                  {{ item.status === 'enabled' ? '启用' : '停用' }}
                </ElTag>
              </button>
            </aside>
          </template>

          <section class="workbench-detail panel">
            <PanelHeader eyebrow="访问配置" :title="currentItem.title" :description="currentItem.code">
              <template #actions>
                <ActionGroup>
                  <ElButton :icon="Edit">编辑资料</ElButton>
                  <ElButton type="primary" :icon="Setting">保存配置</ElButton>
                </ActionGroup>
              </template>
            </PanelHeader>
            <SummaryGrid padding="16px 16px 0">
              <SummaryItem label="页面" value="12" />
              <SummaryItem label="按钮" value="38" />
              <SummaryItem label="接口" value="64" />
              <SummaryItem label="数据范围" value="3" />
            </SummaryGrid>
            <div class="detail-body">
              <ElDescriptions :column="2" border>
                <ElDescriptionsItem label="授权模式">空间内授权</ElDescriptionsItem>
                <ElDescriptionsItem label="生效范围">当前业务空间</ElDescriptionsItem>
                <ElDescriptionsItem label="审批策略">变更后审批</ElDescriptionsItem>
                <ElDescriptionsItem label="最近更新">2026-07-02 18:20</ElDescriptionsItem>
              </ElDescriptions>
            </div>
          </section>
        </WorkbenchLayout>
      </ElTabPane>

      <ElTabPane label="批量操作" name="batch">
        <ProTable
          v-model:page="batchPage"
          title="可批量处理列表"
          description="适合启停、删除、转交、同步等多记录操作场景"
          :selected-count="selectedBatchRows.length"
          :total="records.length"
        >
          <template #batch-actions>
            <ActionGroup>
              <ElButton :disabled="!selectedBatchRows.length" @click="confirmBulkAction('批量启用')">
                批量启用
              </ElButton>
              <ElButton :disabled="!selectedBatchRows.length" @click="confirmBulkAction('批量停用')">
                批量停用
              </ElButton>
              <ElButton
                :disabled="!selectedBatchRows.length"
                type="danger"
                plain
                :icon="Delete"
                @click="confirmBulkAction('批量删除')"
              >
                删除
              </ElButton>
            </ActionGroup>
          </template>
          <ElTable :data="records" row-key="id" @selection-change="handleBatchSelection">
            <ElTableColumn type="selection" width="48" />
            <ElTableColumn prop="name" label="名称" min-width="190" show-overflow-tooltip />
            <ElTableColumn prop="type" label="类型" width="120" />
            <ElTableColumn prop="owner" label="负责人" width="130" />
            <ElTableColumn prop="scope" label="范围" width="120" />
            <ElTableColumn label="状态" width="110">
              <template #default="{ row }">
                <ElTag :type="statusMeta(row.status).type" effect="plain">{{ statusMeta(row.status).label }}</ElTag>
              </template>
            </ElTableColumn>
            <ElTableColumn prop="updatedAt" label="更新时间" width="170" />
            <ElTableColumn label="操作" width="170" fixed="right" align="center">
              <template #default="{ row }">
                <RowActions>
                  <ElButton text type="primary" @click="editRecord(row)">编辑</ElButton>
                  <ElButton text type="primary" @click="viewRecord(row)">详情</ElButton>
                </RowActions>
              </template>
            </ElTableColumn>
          </ElTable>
        </ProTable>
      </ElTabPane>

      <ElTabPane label="复杂表单" name="form">
        <section class="complex-form-panel panel">
          <PanelHeader
            title="规则配置表单"
            description="适合字段较多、需要分组、动态条件和底部统一提交的后台配置页面。"
          >
            <template #actions>
              <ActionGroup>
                <ElButton @click="resetComplexForm">重置</ElButton>
                <ElButton type="primary" @click="saveComplexForm()">保存</ElButton>
              </ActionGroup>
            </template>
          </PanelHeader>

          <ElForm class="complex-form" label-position="top">
            <section class="form-section">
              <BlockTitle title="基础信息" description="名称、编码和负责人作为主信息，优先放在第一组。" />
              <div class="form-grid">
                <ElFormItem label="规则名称" required>
                  <ElInput v-model="complexForm.name" placeholder="请输入规则名称" />
                </ElFormItem>
                <ElFormItem label="规则编码" required>
                  <ElInput v-model="complexForm.code" placeholder="例如 standard_access_rule" />
                </ElFormItem>
                <ElFormItem label="负责人" required>
                  <ElSelect v-model="complexForm.owner" clearable placeholder="请选择负责人">
                    <ElOption v-for="owner in ownerOptions" :key="owner" :label="owner" :value="owner" />
                  </ElSelect>
                </ElFormItem>
                <ElFormItem label="生效日期">
                  <ElDatePicker
                    v-model="complexForm.effectiveRange"
                    type="daterange"
                    range-separator="-"
                    start-placeholder="开始日期"
                    end-placeholder="结束日期"
                    value-format="YYYY-MM-DD"
                  />
                </ElFormItem>
              </div>
            </section>

            <section class="form-section">
              <BlockTitle title="启用策略" description="开关类配置放在同一行，避免散落在多个面板里。" />
              <div class="switch-grid">
                <label class="switch-item">
                  <span>
                    <strong>启用规则</strong>
                    <small>关闭后不再影响线上访问判断</small>
                  </span>
                  <ElSwitch v-model="complexForm.enabled" />
                </label>
                <label class="switch-item">
                  <span>
                    <strong>需要审批</strong>
                    <small>保存后进入审批流，审批通过后生效</small>
                  </span>
                  <ElSwitch v-model="complexForm.approveRequired" />
                </label>
              </div>
            </section>

            <section class="form-section">
              <BlockTitle title="动态条件" description="多条件配置建议使用行内组合，字段、关系和值保持稳定宽度。">
                <template #actions>
                  <ElButton :icon="Plus" @click="addCondition">添加条件</ElButton>
                </template>
              </BlockTitle>
              <div class="condition-list">
                <div v-for="condition in complexForm.conditions" :key="condition.id" class="condition-row">
                  <ElSelect v-model="condition.field" placeholder="字段">
                    <ElOption label="负责人" value="owner" />
                    <ElOption label="状态" value="status" />
                    <ElOption label="范围" value="scope" />
                    <ElOption label="类型" value="type" />
                  </ElSelect>
                  <ElSelect v-model="condition.operator" placeholder="关系">
                    <ElOption label="等于" value="eq" />
                    <ElOption label="不等于" value="neq" />
                    <ElOption label="包含" value="contains" />
                  </ElSelect>
                  <ElInput v-model="condition.value" placeholder="请输入匹配值" />
                  <ElButton :icon="Delete" circle plain type="danger" @click="removeCondition(condition.id)" />
                </div>
              </div>
            </section>

            <section class="form-section">
              <BlockTitle title="补充说明" description="低频长文本放在末尾，不打断主流程。" />
              <ElFormItem label="说明">
                <ElInput
                  v-model="complexForm.description"
                  type="textarea"
                  :rows="4"
                  placeholder="请输入变更背景、影响范围或审批说明"
                />
              </ElFormItem>
            </section>
          </ElForm>

          <footer class="form-footer">
            <ActionGroup>
              <ElButton @click="resetComplexForm">重置</ElButton>
              <ElButton @click="saveComplexForm(true)">保存并继续新增</ElButton>
              <ElButton type="primary" @click="saveComplexForm()">保存</ElButton>
            </ActionGroup>
          </footer>
        </section>
      </ElTabPane>

      <ElTabPane label="状态区" name="states">
        <section class="state-grid">
          <article class="state-card panel">
            <ElEmpty description="暂无数据" />
          </article>
          <article class="state-card panel">
            <ElResult icon="warning" title="权限不足" sub-title="当前账号没有访问该资源的权限。">
              <template #extra><ElButton type="primary">返回上一页</ElButton></template>
            </ElResult>
          </article>
        </section>
      </ElTabPane>
    </ElTabs>

    <FormDrawer v-model="drawerVisible" :title="drawerTitle" @submit="saveDemoForm">
      <ElForm label-position="top">
        <ElFormItem label="名称" required><ElInput v-model="form.name" placeholder="请输入名称" /></ElFormItem>
        <ElFormItem label="编码" required><ElInput v-model="form.code" placeholder="请输入唯一编码" /></ElFormItem>
        <ElFormItem label="负责人"><ElInput v-model="form.owner" placeholder="请输入负责人" /></ElFormItem>
        <ElFormItem label="说明"><ElInput v-model="form.description" type="textarea" :rows="4" /></ElFormItem>
        <ElFormItem label="状态"
          ><ElSwitch v-model="form.enabled" active-text="启用" inactive-text="停用"
        /></ElFormItem>
      </ElForm>
    </FormDrawer>

    <ElDrawer v-model="detailVisible" title="示例详情" size="min(520px, 94vw)" destroy-on-close>
      <ElDescriptions v-if="currentRecord" :column="1" border>
        <ElDescriptionsItem label="名称">{{ currentRecord.name }}</ElDescriptionsItem>
        <ElDescriptionsItem label="负责人">{{ currentRecord.owner }}</ElDescriptionsItem>
        <ElDescriptionsItem label="范围">{{ currentRecord.scope }}</ElDescriptionsItem>
        <ElDescriptionsItem label="状态">
          <ElTag :type="statusMeta(currentRecord.status).type" effect="plain">
            {{ statusMeta(currentRecord.status).label }}
          </ElTag>
        </ElDescriptionsItem>
        <ElDescriptionsItem label="更新时间">{{ currentRecord.updatedAt }}</ElDescriptionsItem>
      </ElDescriptions>
      <template #footer>
        <ElButton @click="detailVisible = false">关闭</ElButton>
        <ElButton v-if="currentRecord" type="primary" @click="editRecord(currentRecord)">编辑</ElButton>
      </template>
    </ElDrawer>
  </PageContainer>
</template>

<style scoped>
.standard-tabs {
  --el-tabs-header-height: 42px;
}

.guide-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(360px, 0.9fr);
  gap: 14px;
}

.guide-panel,
.rules-panel,
.composition-panel {
  overflow: hidden;
}

.recipe-list,
.component-specs {
  display: grid;
  padding: 14px;
  gap: 10px;
}

.recipe-item,
.rule-card,
.composition-grid article {
  padding: 14px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-soft);
}

.component-chain {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.component-spec {
  display: grid;
  min-height: 64px;
  align-content: center;
  padding: 10px 12px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  gap: 4px;
}

.component-spec span,
.component-spec small,
.rule-card span,
.composition-grid code {
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.55;
}

.component-spec strong,
.rule-card strong {
  color: var(--text-primary);
}

.rules-panel,
.composition-panel {
  margin-top: 14px;
}

.rule-grid,
.composition-grid {
  display: grid;
  padding: 14px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.rule-card {
  display: grid;
  gap: 6px;
}

.composition-grid code {
  display: block;
  white-space: normal;
}

.standard-table {
  margin-top: 14px;
}

.filter-note {
  display: flex;
  align-items: center;
  margin-top: 10px;
  color: var(--text-tertiary);
  font-size: 12px;
  gap: 8px;
}

.filter-note span {
  line-height: 1.6;
}

.standard-tabs :deep(.filter-bar .el-date-editor.el-input__wrapper) {
  width: 100%;
}

.standard-tabs :deep(.filter-bar .el-switch) {
  justify-content: center;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  white-space: nowrap;
  gap: 8px;
}

.workbench-list,
.workbench-detail {
  overflow: hidden;
}

.workbench-list p,
.workbench-item small,
.workbench-detail span {
  color: var(--text-tertiary);
  font-size: 12px;
}

.workbench-item {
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

.workbench-item:hover,
.workbench-item.is-active {
  background: color-mix(in srgb, var(--brand-primary) 9%, transparent);
}

.workbench-item.is-active {
  box-shadow: inset 3px 0 0 var(--brand-primary);
}

.item-icon {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 10px;
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 10%, transparent);
}

.workbench-item > span:nth-child(2) {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.workbench-item strong,
.workbench-item small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-body {
  padding: 16px;
}

.complex-form-panel {
  overflow: hidden;
}

.complex-form {
  padding: 16px;
}

.form-section + .form-section {
  margin-top: 18px;
  padding-top: 18px;
  border-top: 1px solid var(--border-subtle);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.standard-tabs :deep(.complex-form .el-select),
.standard-tabs :deep(.complex-form .el-date-editor.el-input__wrapper) {
  width: 100%;
}

.switch-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.switch-item {
  display: flex;
  min-height: 70px;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  gap: 12px;
}

.switch-item span {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.switch-item strong {
  color: var(--text-primary);
  font-size: 13px;
}

.switch-item small {
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.5;
}

.condition-list {
  display: grid;
  gap: 8px;
}

.condition-row {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(150px, 0.8fr) minmax(120px, 0.6fr) minmax(220px, 1.2fr) 36px;
  gap: 8px;
}

.form-footer {
  display: flex;
  justify-content: flex-end;
  padding: 12px 16px;
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-soft);
}

.state-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.state-card {
  display: grid;
  min-height: 280px;
  place-items: center;
  padding: 18px;
}

@media (width <= 980px) {
  .guide-grid,
  .state-grid {
    grid-template-columns: 1fr;
  }

  .rule-grid,
  .composition-grid,
  .form-grid,
  .switch-grid {
    grid-template-columns: 1fr;
  }
}

@media (width <= 720px) {
  .filter-note {
    align-items: flex-start;
    flex-direction: column;
  }

  .condition-row {
    grid-template-columns: 1fr;
  }

  .condition-row .el-button {
    justify-self: flex-start;
  }
}
</style>
