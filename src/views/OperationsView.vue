<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Edit, Plus, Search } from '@element-plus/icons-vue'
import PageContainer from '@/components/page/PageContainer.vue'
import FilterBar from '@/components/page/FilterBar.vue'
import ProTable from '@/components/data/ProTable.vue'
import FormDrawer from '@/components/form/FormDrawer.vue'
import PermissionButton from '@/components/auth/PermissionButton.vue'
import { operationsApi } from '@/services/operations-api'
import { useAuthStore } from '@/stores/auth'
import { useRoute } from 'vue-router'
import type { OperationItem, OperationStatus } from '@/types/operation'

const auth = useAuthStore()
const route = useRoute()
const rows = ref<OperationItem[]>([])
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const drawer = ref(false)
const error = ref('')
const query = reactive({ page: 1, limit: 10, keyword: '', status: '' as OperationStatus | '', game: '' })
const labels: Record<OperationStatus, string> = {
  running: '进行中',
  scheduled: '待开始',
  paused: '已暂停',
  ended: '已结束',
}
const defaults = (): OperationItem => ({
  id: 0,
  name: '',
  game: '星海远征',
  owner: auth.profile?.displayName ?? '',
  status: 'scheduled',
  audience: 0,
  conversion: 0,
  startAt: new Date().toISOString().slice(0, 10),
  updatedAt: '',
})
const form = reactive<OperationItem>(defaults())

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const result = await operationsApi.list(query)
    rows.value = result.tblData ?? []
    total.value = result.total ?? 0
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '活动列表加载失败'
  } finally {
    loading.value = false
  }
}

function search(): void {
  query.page = 1
  void load()
}

function edit(row?: unknown): void {
  Object.assign(form, (row as OperationItem | undefined) ?? defaults())
  drawer.value = true
}

async function save(): Promise<void> {
  if (!form.name.trim() || !form.game.trim() || !form.owner.trim() || !form.startAt) {
    ElMessage.warning('请填写活动名称、项目、负责人和开始日期')
    return
  }
  saving.value = true
  try {
    await operationsApi.save({ ...form })
    drawer.value = false
    ElMessage.success('活动已保存')
    await load()
  } catch {
    /* The request layer displays the error; the form stays open for retry. */
  } finally {
    saving.value = false
  }
}

async function remove(value: unknown): Promise<void> {
  const row = value as OperationItem
  try {
    await ElMessageBox.confirm(`确认删除活动“${row.name}”？`, '删除活动', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    await operationsApi.remove(row.id)
    if (rows.value.length === 1 && query.page > 1) query.page--
    await load()
    ElMessage.success('活动已删除')
  } catch {
    /* The request layer displays the error. */
  }
}

onMounted(() => {
  void load()
  if (route.query.create === '1' && auth.can('operations:create')) edit()
  globalThis.addEventListener('mock:scenario-changed', search)
})
onBeforeUnmount(() => globalThis.removeEventListener('mock:scenario-changed', search))
</script>

<template>
  <PageContainer eyebrow="Operations" title="活动管理" description="管理活动排期、负责人和运行状态。">
    <template #actions>
      <PermissionButton permission="operations:create" :icon="Plus" type="primary" @click="edit()"
        >创建活动</PermissionButton
      >
    </template>
    <FilterBar>
      <ElInput v-model="query.keyword" placeholder="搜索活动、项目或负责人" clearable @keyup.enter="search" />
      <ElSelect v-model="query.status" placeholder="活动状态" clearable>
        <ElOption v-for="(label, value) in labels" :key="value" :label="label" :value="value" />
      </ElSelect>
      <ElButton :icon="Search" @click="search">查询</ElButton>
    </FilterBar>
    <ProTable
      v-model:page="query.page"
      v-model:page-size="query.limit"
      :total="total"
      :loading="loading"
      title="活动列表"
      show-refresh
      :error-title="error ? '加载失败' : ''"
      :error-description="error"
      @refresh="load"
      @update:page="load"
      @update:page-size="search"
    >
      <ElTable :data="rows" empty-text="暂无活动，可以创建第一条活动">
        <ElTableColumn prop="name" label="活动名称" min-width="200" />
        <ElTableColumn prop="game" label="项目" min-width="130" />
        <ElTableColumn prop="owner" label="负责人" min-width="130" />
        <ElTableColumn label="状态" width="110">
          <template #default="{ row }"
            ><ElTag>{{ labels[row.status as OperationStatus] }}</ElTag></template
          >
        </ElTableColumn>
        <ElTableColumn prop="startAt" label="开始日期" min-width="130" />
        <ElTableColumn prop="audience" label="触达人数" min-width="110" />
        <ElTableColumn
          v-if="auth.can('operations:edit') || auth.can('operations:delete')"
          label="操作"
          width="170"
          fixed="right"
        >
          <template #default="{ row }">
            <PermissionButton permission="operations:edit" :icon="Edit" text @click="edit(row)">编辑</PermissionButton>
            <PermissionButton permission="operations:delete" :icon="Delete" text type="danger" @click="remove(row)"
              >删除</PermissionButton
            >
          </template>
        </ElTableColumn>
      </ElTable>
    </ProTable>
    <FormDrawer v-model="drawer" :title="form.id ? '编辑活动' : '创建活动'" :saving="saving" @submit="save">
      <ElForm label-position="top">
        <ElFormItem label="活动名称" required><ElInput v-model="form.name" placeholder="请输入活动名称" /></ElFormItem>
        <ElFormItem label="项目" required><ElInput v-model="form.game" placeholder="请输入项目" /></ElFormItem>
        <ElFormItem label="负责人" required><ElInput v-model="form.owner" placeholder="请输入负责人" /></ElFormItem>
        <ElFormItem label="状态"
          ><ElSelect v-model="form.status">
            <ElOption v-for="(label, value) in labels" :key="value" :label="label" :value="value" /> </ElSelect
        ></ElFormItem>
        <ElFormItem label="开始日期" required
          ><ElDatePicker v-model="form.startAt" type="date" value-format="YYYY-MM-DD"
        /></ElFormItem>
        <ElFormItem label="触达人数"><ElInputNumber v-model="form.audience" :min="0" :step="100" /></ElFormItem>
      </ElForm>
    </FormDrawer>
  </PageContainer>
</template>
