<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'
import RowActions from '@/components/data/RowActions.vue'
import FormDrawer from '@/components/form/FormDrawer.vue'
import FilterBar from '@/components/page/FilterBar.vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PermissionButton from '@/components/auth/PermissionButton.vue'
import ProTable from '@/components/data/ProTable.vue'
import { adminApi } from '@/services/admin-api'
import type { ProjectSpace } from '@/types/admin'

const router = useRouter()
const loading = ref(false)
const saving = ref(false)
const drawer = ref(false)
const rows = ref<ProjectSpace[]>([])
const total = ref(0)
const query = reactive({ page: 1, limit: 50, keyword: '', status: undefined as number | undefined })
const form = reactive<ProjectSpace>({ spaceCode: '', spaceName: '', description: '', status: 1 })

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await adminApi.listProjectSpaces(query)
    rows.value = data.tblData ?? []
    total.value = data.total ?? rows.value.length
  } finally {
    loading.value = false
  }
}

function edit(row?: unknown): void {
  Object.assign(
    form,
    (row as ProjectSpace | undefined) ?? { id: undefined, spaceCode: '', spaceName: '', description: '', status: 1 },
  )
  drawer.value = true
}

async function save(): Promise<void> {
  if (!form.spaceCode.trim() || !form.spaceName.trim()) return void ElMessage.warning('请填写空间编码和名称')
  saving.value = true
  try {
    await (form.id ? adminApi.updateProjectSpace(form) : adminApi.createProjectSpace(form))
    ElMessage.success(form.id ? '空间已更新' : '空间已创建')
    drawer.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function manageAccess(value: unknown): Promise<void> {
  const row = value as ProjectSpace
  if (!row.id) return
  await router.push(`/platform/project-spaces/${row.id}`)
}

onMounted(load)
</script>

<template>
  <PageContainer
    eyebrow="Platform"
    title="空间管理"
    description="创建业务空间并进入空间详情，统一维护成员、角色和数据访问范围。"
  >
    <template #actions>
      <PermissionButton permission="button:platform_project_spaces:add" type="primary" :icon="Plus" @click="edit()">
        新建空间
      </PermissionButton>
    </template>
    <FilterBar>
      <ElInput
        v-model="query.keyword"
        :prefix-icon="Search"
        clearable
        placeholder="搜索空间编码或名称"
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
      title="空间列表"
      :description="`共 ${total} 个空间`"
      :total="total"
      show-refresh
      class="table"
      @refresh="load"
      @update:page="load"
    >
      <ElTable :data="rows">
        <ElTableColumn prop="spaceCode" label="空间编码" width="180" show-overflow-tooltip />
        <ElTableColumn prop="spaceName" label="空间名称" width="180" show-overflow-tooltip />
        <ElTableColumn label="空间人数" width="110" align="center">
          <template #default="{ row }">
            <span class="member-count">{{ row.memberCount ?? 0 }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="description" label="说明" min-width="220" show-overflow-tooltip />
        <ElTableColumn label="状态" width="100">
          <template #default="{ row }">
            <ElTag :type="row.status === 1 ? 'success' : 'info'">{{ row.status === 1 ? '启用' : '停用' }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="190" fixed="right" align="center">
          <template #default="{ row }">
            <RowActions>
              <PermissionButton permission="button:platform_project_spaces:edit" text type="primary" @click="edit(row)">
                编辑
              </PermissionButton>
              <PermissionButton
                permission="button:platform_project_spaces:members"
                text
                type="primary"
                @click="manageAccess(row)"
              >
                成员与授权
              </PermissionButton>
            </RowActions>
          </template>
        </ElTableColumn>
      </ElTable>
    </ProTable>
    <FormDrawer v-model="drawer" :title="form.id ? '编辑空间' : '新建空间'" :saving="saving" @submit="save">
      <ElForm label-position="top">
        <ElFormItem label="空间编码" required
          ><ElInput v-model="form.spaceCode" :disabled="Boolean(form.id)" placeholder="例如 game_ops"
        /></ElFormItem>
        <ElFormItem label="空间名称" required><ElInput v-model="form.spaceName" /></ElFormItem>
        <ElFormItem label="说明"><ElInput v-model="form.description" type="textarea" :rows="4" /></ElFormItem>
        <ElFormItem label="状态"><ElSwitch v-model="form.status" :active-value="1" :inactive-value="0" /></ElFormItem>
      </ElForm>
    </FormDrawer>
  </PageContainer>
</template>

<style scoped>
.table {
  margin-top: 16px;
}

.member-count {
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
</style>
