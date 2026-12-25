<script setup lang="ts">
import { computed, ref, useSlots, watch } from 'vue'
import { Refresh } from '@element-plus/icons-vue'

const props = withDefaults(
  defineProps<{
    loading?: boolean
    total: number
    page?: number
    pageSize?: number
    pageSizes?: number[]
    title?: string
    description?: string | number
    selectedCount?: number
    selectionLabel?: string
    pagination?: boolean
    showRefresh?: boolean
    refreshDisabled?: boolean
    density?: 'default' | 'compact'
    errorTitle?: string
    errorDescription?: string
  }>(),
  {
    loading: false,
    page: 1,
    pageSize: 10,
    pageSizes: () => [10, 20, 50, 100],
    title: '',
    description: '',
    selectedCount: 0,
    selectionLabel: '已选择',
    pagination: true,
    showRefresh: false,
    refreshDisabled: false,
    density: 'default',
    errorTitle: '',
    errorDescription: '',
  },
)

const emit = defineEmits<{
  refresh: []
  'update:page': [value: number]
  'update:pageSize': [value: number]
}>()

const slots = useSlots()
const localPageSize = ref(props.pageSize)
const hasToolbar = computed(() =>
  Boolean(
    slots.toolbar ||
    slots.title ||
    slots.actions ||
    slots['batch-actions'] ||
    props.title ||
    props.description ||
    props.showRefresh ||
    props.selectedCount,
  ),
)
const hasError = computed(() => Boolean(props.errorTitle || props.errorDescription || slots.error))
const paginationLayout = computed(() => (props.pageSizes.length > 1 ? 'sizes, prev, pager, next' : 'prev, pager, next'))

function handlePageSizeChange(value: number): void {
  localPageSize.value = value
  emit('update:pageSize', value)
  emit('update:page', 1)
}

watch(
  () => props.pageSize,
  (value) => {
    localPageSize.value = value
  },
)
</script>

<template>
  <section class="pro-table panel" :class="[`is-${density}`, { 'has-selection': selectedCount > 0 }]">
    <header v-if="hasToolbar" class="toolbar">
      <slot name="toolbar">
        <div class="toolbar-main">
          <slot name="title">
            <div v-if="title || description" class="toolbar-copy">
              <strong v-if="title">{{ title }}</strong>
              <span v-if="description">{{ description }}</span>
            </div>
          </slot>
          <ElTag v-if="selectedCount > 0" type="primary" effect="plain">
            {{ selectionLabel }} {{ selectedCount }} 项
          </ElTag>
        </div>
        <div
          v-if="$slots.actions || (selectedCount > 0 && $slots['batch-actions']) || showRefresh"
          class="toolbar-actions"
        >
          <slot v-if="selectedCount > 0" name="batch-actions" />
          <slot name="actions" />
          <ElButton
            v-if="showRefresh"
            :icon="Refresh"
            :loading="loading"
            :disabled="refreshDisabled"
            aria-label="刷新"
            @click="$emit('refresh')"
          />
        </div>
      </slot>
    </header>

    <div v-if="hasError" class="state-wrap">
      <slot name="error">
        <ElResult icon="error" :title="errorTitle || '加载失败'" :sub-title="errorDescription">
          <template v-if="showRefresh" #extra>
            <ElButton type="primary" :loading="loading" @click="$emit('refresh')">重新加载</ElButton>
          </template>
        </ElResult>
      </slot>
    </div>
    <div v-else v-loading="loading" class="table-wrap">
      <slot />
    </div>

    <footer v-if="pagination" class="footer">
      <slot name="footer-left">
        <span>共 {{ total }} 条记录</span>
      </slot>
      <ElPagination
        background
        :layout="paginationLayout"
        :total="total"
        :page-size="localPageSize"
        :page-sizes="pageSizes"
        :current-page="page"
        @update:current-page="$emit('update:page', $event)"
        @update:page-size="handlePageSizeChange"
      />
    </footer>
  </section>
</template>

<style scoped>
.pro-table {
  overflow: hidden;
}

.toolbar {
  display: flex;
  min-height: 58px;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-subtle);
  gap: 14px;
}

.toolbar-main {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
}

.toolbar-copy {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.toolbar-copy strong {
  overflow: hidden;
  color: var(--text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toolbar-copy span {
  overflow: hidden;
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toolbar-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: flex-end;
  white-space: nowrap;
  gap: 8px;
}

.table-wrap {
  overflow-x: auto;
}

.table-wrap :deep(.el-table) {
  --el-table-header-bg-color: var(--surface-soft);
  --el-table-header-text-color: var(--text-secondary);
}

.pro-table.is-compact :deep(.el-table__cell) {
  padding-top: 8px;
  padding-bottom: 8px;
}

.state-wrap {
  display: grid;
  min-height: 280px;
  place-items: center;
}

.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-tertiary);
  font-size: 12px;
  gap: 12px;
}

@media (width <= 720px) {
  .toolbar,
  .footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .toolbar-actions {
    flex-wrap: wrap;
    justify-content: flex-start;
    white-space: normal;
  }
}
</style>
