<script setup lang="ts">
import { computed, ref } from 'vue'
import { Download, EditPen, Refresh, Search, ArrowDown, ArrowUp } from '@element-plus/icons-vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PanelHeader from '@/components/page/PanelHeader.vue'
import InsightTrendChart from '@/components/insights/InsightTrendChart.vue'
import { connectedProducts } from '@/mocks/product-catalog'

type MetricTab = 'fps' | 'hangRate' | 'freezeRate'
type Platform = 'Android' | 'iOS'
type PercentileKey = 'avg' | 'p50' | 'p90' | 'p95' | 'p99'
type MetricDefinition = {
  title: string
  unit: 'f/s' | '%'
  color: string
  stats: Record<PercentileKey, number>
  series: Record<PercentileKey, number[]>
}

const metricTabs: { key: MetricTab; label: string }[] = [
  { key: 'fps', label: 'FPS' },
  { key: 'hangRate', label: '挂起率' },
  { key: 'freezeRate', label: '卡顿率' },
]
const platforms: Platform[] = ['Android', 'iOS']
const percentileOptions: { key: PercentileKey; label: string }[] = [
  { key: 'avg', label: '平均值' },
  { key: 'p50', label: 'P50' },
  { key: 'p90', label: 'P90' },
  { key: 'p95', label: 'P95' },
  { key: 'p99', label: 'P99' },
]
const chartLabels = [
  '00:00',
  '02:00',
  '04:00',
  '06:00',
  '08:00',
  '10:00',
  '12:00',
  '14:00',
  '16:00',
  '18:00',
  '20:00',
  '22:00',
]
const metricData: Record<MetricTab, MetricDefinition> = {
  fps: {
    title: 'FPS',
    unit: 'f/s',
    color: '#4383e5',
    stats: { avg: 59.15, p50: 59.8, p90: 59.96, p95: 60, p99: 60 },
    series: {
      avg: [58.8, 59.1, 59.2, 58.9, 59.4, 59.6, 59.2, 59.4, 59.1, 59.5, 59.3, 59.15],
      p50: [59.4, 59.8, 59.9, 59.6, 59.9, 60, 59.8, 59.9, 59.7, 60, 59.9, 59.8],
      p90: [59.8, 59.9, 60, 59.9, 60, 60, 59.9, 60, 59.9, 60, 60, 59.96],
      p95: [59.9, 60, 60, 59.9, 60, 60, 60, 60, 59.9, 60, 60, 60],
      p99: [59.9, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60],
    },
  },
  hangRate: {
    title: '挂起率',
    unit: '%',
    color: '#e49a45',
    stats: { avg: 0.36, p50: 0.18, p90: 0.94, p95: 1.52, p99: 4.8 },
    series: {
      avg: [0.32, 0.34, 0.31, 0.36, 0.39, 0.37, 0.4, 0.43, 0.38, 0.41, 0.39, 0.36],
      p50: [0.16, 0.17, 0.15, 0.18, 0.19, 0.18, 0.2, 0.21, 0.18, 0.2, 0.19, 0.18],
      p90: [0.82, 0.88, 0.79, 0.91, 1.04, 0.96, 1.08, 1.16, 1.02, 1.11, 1.02, 0.94],
      p95: [1.28, 1.4, 1.22, 1.48, 1.62, 1.55, 1.72, 1.83, 1.61, 1.74, 1.63, 1.52],
      p99: [4.1, 4.5, 3.9, 4.6, 5.1, 4.8, 5.3, 5.7, 5.2, 5.5, 5.1, 4.8],
    },
  },
  freezeRate: {
    title: '卡顿率',
    unit: '%',
    color: '#d96870',
    stats: { avg: 0.42, p50: 0.18, p90: 0.81, p95: 1.32, p99: 2.74 },
    series: {
      avg: [0.36, 0.38, 0.35, 0.4, 0.43, 0.42, 0.45, 0.47, 0.44, 0.46, 0.43, 0.42],
      p50: [0.15, 0.16, 0.14, 0.17, 0.19, 0.18, 0.2, 0.22, 0.19, 0.2, 0.19, 0.18],
      p90: [0.68, 0.72, 0.66, 0.76, 0.84, 0.82, 0.88, 0.94, 0.86, 0.91, 0.85, 0.81],
      p95: [1.1, 1.18, 1.06, 1.24, 1.38, 1.34, 1.44, 1.52, 1.4, 1.46, 1.37, 1.32],
      p99: [2.3, 2.48, 2.18, 2.54, 2.82, 2.76, 2.94, 3.12, 2.91, 3.02, 2.86, 2.74],
    },
  },
}

const selectedProduct = ref('GAME-1001')
const selectedPlatform = ref<Platform>('Android')
const selectedTab = ref<MetricTab>('fps')
const selectedPercentile = ref<PercentileKey>('avg')
const selectedAggregation = ref('小时聚合')
const selectedTimeField = ref('上报时间')
const dateRange = ref<[string, string]>(['2026-11-27 00:00:00', '2026-11-27 23:59:00'])
const filtersCollapsed = ref(false)
const advancedFieldsVisible = ref(true)
const appliedFilterSummary = ref('尚未查询，当前展示演示数据')
const comparisonEnabled = ref(false)
const filters = ref({
  appVersion: '1.8.2',
  bundleId: 'com.starsea.game',
  buildNumber: '2026112701',
  buildType: '正式版',
  channel: 'Google Play',
  scene: '全部场景',
  systemVersion: '全部系统版本',
  business: '全部业务',
  sdkVersion: '全部 SDK 版本',
  process: '主进程',
})

const activeProduct = computed(
  () => connectedProducts.find((product) => product.code === selectedProduct.value) ?? connectedProducts[0]!,
)
const productOptions = computed(() => connectedProducts)
const activeMetric = computed(() => metricData[selectedTab.value])
const systemVersionOptions = computed(() =>
  selectedPlatform.value === 'Android'
    ? ['全部系统版本', 'Android 16', 'Android 15', 'Android 14', 'Android 13']
    : ['全部系统版本', 'iOS 19', 'iOS 18', 'iOS 17', 'iOS 16'],
)
const channelOptions = computed(() =>
  activeProduct.value.channels
    .filter((channel) => channel.startsWith(`${selectedPlatform.value} · `))
    .map((channel) => channel.replace(`${selectedPlatform.value} · `, '')),
)
const percentileCards = computed(() =>
  percentileOptions.map((option) => ({
    ...option,
    value: activeMetric.value.stats[option.key],
    formatted: `${activeMetric.value.stats[option.key].toFixed(2)} ${activeMetric.value.unit}`,
  })),
)
const chartSeries = computed(() => {
  const series = [
    {
      name: percentileOptions.find((item) => item.key === selectedPercentile.value)!.label,
      values: activeMetric.value.series[selectedPercentile.value],
      color: activeMetric.value.color,
    },
  ]
  if (comparisonEnabled.value) {
    series.push({
      name: '上一周期',
      values: activeMetric.value.series.avg.map((value, index) =>
        Number((value * (selectedTab.value === 'fps' ? 0.995 : 1.12) + (index % 3) * 0.01).toFixed(2)),
      ),
      color: '#9aa8ba',
    })
  }
  return series
})

function formatDateRange(): string {
  const start = dateRange.value[0]?.slice(5, 16).replace('-', '/') ?? ''
  const end = dateRange.value[1]?.slice(5, 16).replace('-', '/') ?? ''
  return `${start} 至 ${end}`
}

function runQuery(): void {
  appliedFilterSummary.value = `${activeProduct.value.name} · ${selectedPlatform.value} · ${formatDateRange()} · ${filters.value.appVersion}`
}

function resetFilters(): void {
  filters.value = {
    appVersion: '全部版本',
    bundleId: '全部 Bundle ID',
    buildNumber: '全部构建号',
    buildType: '全部类型',
    channel: '全部渠道',
    scene: '全部场景',
    systemVersion: '全部系统版本',
    business: '全部业务',
    sdkVersion: '全部 SDK 版本',
    process: '全部进程',
  }
  appliedFilterSummary.value = '已重置筛选条件'
}

function changePlatform(platform: Platform): void {
  selectedPlatform.value = platform
  filters.value.channel = '全部渠道'
  filters.value.systemVersion = '全部系统版本'
}
</script>

<template>
  <PageContainer
    title="卡顿指标分析"
    eyebrow="STABILITY · HANG METRICS"
    description="按产品、版本、渠道与场景筛选 FPS、挂起率和卡顿率，查看分位数表现与时间趋势。"
  >
    <template #actions>
      <ElSelect v-model="selectedProduct" class="product-select" aria-label="选择产品">
        <ElOption v-for="product in productOptions" :key="product.code" :label="product.name" :value="product.code" />
      </ElSelect>
      <div class="platform-toggle" role="group" aria-label="选择平台">
        <button
          v-for="platform in platforms"
          :key="platform"
          type="button"
          :class="{ 'is-active': selectedPlatform === platform }"
          @click="changePlatform(platform)"
        >
          {{ platform }}
        </button>
      </div>
      <ElTag effect="plain" round>演示数据</ElTag>
      <ElButton :icon="Refresh" circle aria-label="刷新数据" @click="runQuery" />
    </template>

    <div class="metric-tabs" role="tablist" aria-label="卡顿指标类型">
      <button
        v-for="tab in metricTabs"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="selectedTab === tab.key"
        :class="{ 'is-active': selectedTab === tab.key }"
        @click="selectedTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <section class="filter-panel panel">
      <header class="filter-panel-header">
        <div>
          <h2>查询条件</h2>
          <span>{{ appliedFilterSummary }}</span>
        </div>
        <ElButton text @click="filtersCollapsed = !filtersCollapsed">
          {{ filtersCollapsed ? '展开条件' : '收起条件' }}
          <ElIcon><ArrowUp v-if="!filtersCollapsed" /><ArrowDown v-else /></ElIcon>
        </ElButton>
      </header>

      <template v-if="!filtersCollapsed">
        <div class="filter-grid">
          <label class="filter-field filter-field--time">
            <span>时间范围</span>
            <div class="time-controls">
              <ElSelect v-model="selectedAggregation" aria-label="时间聚合">
                <ElOption v-for="item in ['分钟聚合', '小时聚合', '日聚合']" :key="item" :label="item" :value="item" />
              </ElSelect>
              <ElDatePicker
                v-model="dateRange"
                type="datetimerange"
                range-separator="至"
                start-placeholder="开始时间"
                end-placeholder="结束时间"
                value-format="YYYY-MM-DD HH:mm:ss"
                format="MM/DD HH:mm"
              />
              <ElSelect v-model="selectedTimeField" aria-label="时间字段">
                <ElOption v-for="item in ['上报时间', '发生时间']" :key="item" :label="item" :value="item" />
              </ElSelect>
            </div>
          </label>

          <label class="filter-field filter-field--version">
            <span>App 版本</span>
            <ElSelect v-model="filters.appVersion" filterable>
              <ElOption
                v-for="item in ['全部版本', '1.8.2', '1.8.1', '1.7.9', '1.7.8']"
                :key="item"
                :label="item"
                :value="item"
              />
            </ElSelect>
          </label>

          <label class="filter-field">
            <span>Bundle ID</span>
            <ElSelect v-model="filters.bundleId" filterable>
              <ElOption
                v-for="item in ['全部 Bundle ID', 'com.starsea.game', 'com.starsea.game.beta']"
                :key="item"
                :label="item"
                :value="item"
              />
            </ElSelect>
          </label>

          <label class="filter-field">
            <span>构建号</span>
            <ElSelect v-model="filters.buildNumber" filterable>
              <ElOption
                v-for="item in ['全部构建号', '2026112701', '2026112603', '2026112502']"
                :key="item"
                :label="item"
                :value="item"
              />
            </ElSelect>
          </label>

          <label class="filter-field">
            <span>构建类型</span>
            <ElSelect v-model="filters.buildType">
              <ElOption
                v-for="item in ['全部类型', '正式版', '体验服', '内测版']"
                :key="item"
                :label="item"
                :value="item"
              />
            </ElSelect>
          </label>

          <label class="filter-field">
            <span>渠道</span>
            <ElSelect v-model="filters.channel">
              <ElOption label="全部渠道" value="全部渠道" />
              <ElOption v-for="item in channelOptions" :key="item" :label="item" :value="item" />
            </ElSelect>
          </label>

          <label class="filter-field">
            <span>场景</span>
            <ElSelect v-model="filters.scene">
              <ElOption
                v-for="item in ['全部场景', '战斗场景', '大厅', '活动页面', '角色养成']"
                :key="item"
                :label="item"
                :value="item"
              />
            </ElSelect>
          </label>

          <template v-if="advancedFieldsVisible">
            <label class="filter-field">
              <span>系统版本</span>
              <ElSelect v-model="filters.systemVersion">
                <ElOption v-for="item in systemVersionOptions" :key="item" :label="item" :value="item" />
              </ElSelect>
            </label>
            <label class="filter-field">
              <span>业务下钻</span>
              <ElSelect v-model="filters.business">
                <ElOption
                  v-for="item in ['全部业务', '战斗', '大厅', '活动中心', '角色养成']"
                  :key="item"
                  :label="item"
                  :value="item"
                />
              </ElSelect>
            </label>
            <label class="filter-field">
              <span>SDK 版本</span>
              <ElSelect v-model="filters.sdkVersion">
                <ElOption
                  v-for="item in ['全部 SDK 版本', '4.3.2', '4.3.1', '4.2.8']"
                  :key="item"
                  :label="item"
                  :value="item"
                />
              </ElSelect>
            </label>
            <label class="filter-field">
              <span>进程</span>
              <ElSelect v-model="filters.process">
                <ElOption
                  v-for="item in ['全部进程', '主进程', 'UnityMain', '游戏子进程']"
                  :key="item"
                  :label="item"
                  :value="item"
                />
              </ElSelect>
            </label>
          </template>
        </div>

        <footer class="filter-panel-footer">
          <div class="filter-footer-left">
            <ElButton plain :icon="EditPen" @click="advancedFieldsVisible = !advancedFieldsVisible">
              {{ advancedFieldsVisible ? '收起高级字段' : '编辑字段' }}
            </ElButton>
            <ElButton text @click="resetFilters">重置</ElButton>
          </div>
          <div class="filter-footer-right">
            <span>更新时间 09:42</span>
            <ElButton type="primary" :icon="Search" @click="runQuery">查询</ElButton>
          </div>
        </footer>
      </template>
    </section>

    <section class="percentile-panel panel">
      <PanelHeader title="指标概览" description="按当前筛选条件统计 FPS、挂起与卡顿分布。" padding="16px 18px 8px" />
      <div class="percentile-grid">
        <button
          v-for="card in percentileCards"
          :key="card.key"
          type="button"
          class="percentile-card"
          :class="{ 'is-active': selectedPercentile === card.key }"
          @click="selectedPercentile = card.key"
        >
          <span>{{ card.label }}</span>
          <strong>{{ card.formatted }}</strong>
        </button>
      </div>
    </section>

    <section class="trend-panel panel">
      <PanelHeader title="趋势分析" description="选择分位数查看指标变化，可加入对比序列。" padding="16px 18px 8px">
        <template #actions>
          <ElButton
            :type="comparisonEnabled ? 'primary' : 'default'"
            :plain="!comparisonEnabled"
            @click="comparisonEnabled = !comparisonEnabled"
          >
            {{ comparisonEnabled ? '已加入对比' : '加入对比列表' }}
          </ElButton>
          <ElButton :icon="Download" plain>导出</ElButton>
        </template>
      </PanelHeader>
      <div class="trend-toolbar">
        <div class="percentile-switch" role="tablist" aria-label="选择分位数">
          <button
            v-for="item in percentileOptions"
            :key="item.key"
            type="button"
            :class="{ 'is-active': selectedPercentile === item.key }"
            @click="selectedPercentile = item.key"
          >
            {{ item.label }}
          </button>
        </div>
        <div class="trend-legend">
          <span
            ><i :style="{ background: activeMetric.color }" />{{
              percentileOptions.find((item) => item.key === selectedPercentile)?.label
            }}</span
          >
          <span v-if="comparisonEnabled"><i class="is-previous" />上一周期</span>
        </div>
      </div>
      <div class="chart-container">
        <InsightTrendChart :series="chartSeries" :labels="chartLabels" :height="260" dense-labels show-single-legend />
      </div>
      <div class="chart-caption">
        <span>{{ activeProduct.name }} · {{ selectedPlatform }} · {{ selectedAggregation }}</span>
        <span>{{ appliedFilterSummary }}</span>
      </div>
    </section>

    <section class="dimension-grid" aria-label="卡顿维度分布">
      <article class="dimension-card panel">
        <PanelHeader title="高发场景" description="按卡顿上报量排序" padding="14px 16px 8px" />
        <div
          v-for="(item, index) in [
            { name: '战斗场景', value: '4,120', share: '33.0%' },
            { name: '大厅加载', value: '2,830', share: '22.7%' },
            { name: '活动页面', value: '1,960', share: '15.7%' },
          ]"
          :key="item.name"
          class="dimension-row"
        >
          <b :class="{ 'is-top': index < 2 }">{{ index + 1 }}</b
          ><span>{{ item.name }}</span
          ><strong>{{ item.value }}</strong
          ><small>{{ item.share }}</small>
        </div>
      </article>
      <article class="dimension-card panel">
        <PanelHeader title="App 版本" description="卡顿影响用户分布" padding="14px 16px 8px" />
        <div
          v-for="(item, index) in [
            { name: '1.8.2', value: '5,240', share: '42.0%' },
            { name: '1.8.1', value: '3,180', share: '25.5%' },
            { name: '1.7.9', value: '2,010', share: '16.1%' },
          ]"
          :key="item.name"
          class="dimension-row"
        >
          <b :class="{ 'is-top': index < 2 }">{{ index + 1 }}</b
          ><span>{{ item.name }}</span
          ><strong>{{ item.value }}</strong
          ><small>{{ item.share }}</small>
        </div>
      </article>
      <article class="dimension-card panel">
        <PanelHeader title="高发机型" description="卡顿设备数 Top 3" padding="14px 16px 8px" />
        <div
          v-for="(item, index) in [
            { name: 'Redmi K70', value: '1,180', share: '9.4%' },
            { name: 'Xiaomi 14', value: '942', share: '7.5%' },
            { name: 'vivo X100', value: '806', share: '6.5%' },
          ]"
          :key="item.name"
          class="dimension-row"
        >
          <b :class="{ 'is-top': index < 2 }">{{ index + 1 }}</b
          ><span>{{ item.name }}</span
          ><strong>{{ item.value }}</strong
          ><small>{{ item.share }}</small>
        </div>
      </article>
    </section>
  </PageContainer>
</template>

<style scoped lang="scss">
.product-select {
  width: 190px;
}

.platform-toggle,
.metric-tabs,
.percentile-switch {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  gap: 2px;
}

.platform-toggle button,
.metric-tabs button,
.percentile-switch button {
  border: 0;
  border-radius: 8px;
  color: var(--text-secondary);
  background: transparent;
  cursor: pointer;
}

.platform-toggle button {
  padding: 6px 10px;
  font-size: 11px;
}

.platform-toggle button.is-active,
.metric-tabs button.is-active,
.percentile-switch button.is-active {
  color: var(--brand-primary);
  background: var(--surface-panel);
  box-shadow: 0 1px 4px rgb(18 20 28 / 10%);
}

.metric-tabs {
  margin: 0 0 12px;
  border-radius: var(--radius-md);
  background: var(--surface-panel);
}

.metric-tabs button {
  min-width: 98px;
  padding: 9px 16px;
  font-size: 12px;
}

.filter-panel,
.percentile-panel,
.trend-panel,
.dimension-card {
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--surface-panel);
  box-shadow: var(--shadow-panel);
}

.filter-panel {
  padding: 0 17px 14px;
  margin-bottom: 12px;
}

.filter-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 46px;
  border-bottom: 1px solid var(--border-subtle);
  gap: 12px;
}

.filter-panel-header > div {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 10px;
}

.filter-panel-header h2 {
  margin: 0;
  color: var(--text-primary);
  font-size: 13px;
}

.filter-panel-header span {
  color: var(--text-tertiary);
  font-size: 10px;
}

.filter-grid {
  display: grid;
  padding: 14px 0 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 13px 16px;
}

.filter-field {
  display: grid;
  min-width: 0;
  align-content: start;
  gap: 6px;
}

.filter-field > span {
  color: var(--text-secondary);
  font-size: 10px;
  font-weight: 600;
}

.filter-field :deep(.el-select__wrapper),
.filter-field :deep(.el-input__wrapper),
.filter-field :deep(.el-range-editor.el-input__wrapper) {
  min-height: 34px;
  box-shadow: none;
  background: var(--surface-soft);
}

.filter-field--time {
  grid-column: span 3;
}

.filter-field--version {
  grid-column: span 1;
}

.time-controls {
  display: grid;
  min-width: 0;
  grid-template-columns: 150px minmax(250px, 1fr) 140px;
  gap: 8px;
}

.time-controls :deep(.el-date-editor) {
  width: 100%;
}

.filter-panel-footer,
.filter-footer-left,
.filter-footer-right {
  display: flex;
  align-items: center;
}

.filter-panel-footer {
  justify-content: space-between;
  gap: 12px;
}

.filter-footer-left,
.filter-footer-right {
  gap: 8px;
}

.filter-footer-right > span {
  margin-right: 3px;
  color: var(--text-tertiary);
  font-size: 10px;
}

.percentile-panel {
  margin-bottom: 12px;
}

.percentile-grid {
  display: flex;
  padding: 2px 18px 18px;
}

.percentile-card {
  display: grid;
  min-width: 0;
  flex: 1;
  padding: 10px 14px 7px;
  border: 0;
  border-right: 1px solid var(--border-subtle);
  text-align: left;
  background: transparent;
  cursor: pointer;
  gap: 7px;
}

.percentile-card:last-child {
  border-right: 0;
}

.percentile-card:hover > span,
.percentile-card.is-active > span {
  color: var(--brand-primary);
}

.percentile-card > span {
  color: var(--text-tertiary);
  font-size: 10px;
}

.percentile-card strong {
  color: var(--brand-primary);
  font-size: 19px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.trend-panel {
  margin-bottom: 12px;
}

.trend-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 18px 2px;
  gap: 12px;
}

.percentile-switch button {
  min-width: 52px;
  padding: 6px 9px;
  font-size: 10px;
}

.trend-legend {
  display: flex;
  align-items: center;
  color: var(--text-secondary);
  font-size: 10px;
  gap: 14px;
}

.trend-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.trend-legend i {
  width: 14px;
  height: 3px;
  border-radius: 4px;
  background: #4383e5;
}

.trend-legend i.is-previous {
  background: #9aa8ba;
}

.chart-container {
  padding: 9px 22px 4px;
}

.chart-container :deep(.chart-legend) {
  display: none;
}

.chart-container :deep(.chart-gridline) {
  stroke: var(--border-subtle);
}

.chart-caption {
  display: flex;
  justify-content: space-between;
  padding: 0 22px 14px;
  color: var(--text-tertiary);
  font-size: 9px;
  gap: 10px;
}

.dimension-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.dimension-card {
  min-width: 0;
}

.dimension-row {
  display: grid;
  min-height: 37px;
  align-items: center;
  padding: 0 16px;
  border-top: 1px solid var(--border-subtle);
  grid-template-columns: 20px minmax(0, 1fr) 60px 45px;
  gap: 8px;
}

.dimension-row b {
  display: grid;
  width: 17px;
  height: 17px;
  place-items: center;
  border-radius: 5px;
  color: var(--text-tertiary);
  font-size: 9px;
  background: var(--surface-soft);
}

.dimension-row b.is-top {
  color: #fff;
  background: var(--brand-primary);
}

.dimension-row span {
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dimension-row strong {
  color: var(--text-primary);
  font-size: 10px;
  font-weight: 600;
  text-align: right;
}

.dimension-row small {
  color: var(--text-tertiary);
  font-size: 9px;
  text-align: right;
}

@media (width <= 1100px) {
  .filter-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .filter-field--time {
    grid-column: span 2;
  }

  .filter-field--version {
    grid-column: span 1;
  }

  .time-controls {
    grid-template-columns: 130px minmax(200px, 1fr) 120px;
  }
}

@media (width <= 760px) {
  .product-select {
    width: min(100%, 210px);
  }

  .filter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 11px;
  }

  .filter-field--time {
    grid-column: 1 / -1;
  }

  .filter-field--version {
    grid-column: auto;
  }

  .time-controls {
    grid-template-columns: 1fr 1fr;
  }

  .time-controls :deep(.el-date-editor) {
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .percentile-grid {
    padding-right: 10px;
    padding-left: 10px;
  }

  .percentile-card {
    padding: 10px 8px 7px;
  }

  .percentile-card strong {
    font-size: 14px;
  }

  .dimension-grid {
    grid-template-columns: 1fr;
  }
}

@media (width <= 520px) {
  .metric-tabs {
    display: grid;
    width: 100%;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .metric-tabs button {
    min-width: 0;
    padding: 8px 6px;
  }

  .filter-panel {
    padding-right: 12px;
    padding-left: 12px;
  }

  .filter-grid {
    grid-template-columns: 1fr;
  }

  .filter-field--time,
  .filter-field--version {
    grid-column: auto;
  }

  .time-controls {
    grid-template-columns: 1fr;
  }

  .time-controls :deep(.el-date-editor) {
    grid-column: auto;
    grid-row: auto;
  }

  .filter-panel-footer {
    align-items: flex-end;
    flex-direction: column;
  }

  .filter-footer-left,
  .filter-footer-right {
    width: 100%;
    justify-content: space-between;
  }

  .percentile-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .percentile-card {
    border-right: 0;
    border-bottom: 1px solid var(--border-subtle);
  }

  .percentile-card:nth-last-child(-n + 2) {
    border-bottom: 0;
  }

  .trend-toolbar,
  .chart-caption {
    align-items: flex-start;
    flex-direction: column;
  }

  .percentile-switch {
    width: 100%;
    justify-content: space-between;
  }

  .percentile-switch button {
    min-width: 0;
    flex: 1;
    padding-right: 5px;
    padding-left: 5px;
  }

  .chart-container {
    padding-right: 12px;
    padding-left: 12px;
  }
}
</style>
