<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, Clock, DataAnalysis, Monitor, TrendCharts, Warning } from '@element-plus/icons-vue'
import PageContainer from '@/components/page/PageContainer.vue'
import InsightTrendChart from '@/components/insights/InsightTrendChart.vue'
import { connectedProducts } from '@/mocks/product-catalog'

type ProductMetric = {
  dau: number
  revenue: number
  conversion: number
  crashFree: number
  crashEvents: number
  anrRate: number
  anrEvents: number
  hangRate: number
  startup: number
  memory: number
}
type TrendKey = keyof Pick<
  ProductMetric,
  'dau' | 'revenue' | 'conversion' | 'crashFree' | 'anrRate' | 'hangRate' | 'startup' | 'memory'
>
type ProductRow = (typeof connectedProducts)[number] & ProductMetric

const router = useRouter()
const selectedProduct = ref('all')
const selectedPeriod = ref('近 7 天')
const selectedTrendKey = ref<TrendKey>('dau')

const productMetrics: Record<string, ProductMetric> = {
  'GAME-1001': {
    dau: 286400,
    revenue: 826000,
    conversion: 19.8,
    crashFree: 99.96,
    crashEvents: 128,
    anrRate: 0.04,
    anrEvents: 18,
    hangRate: 0.18,
    startup: 2.1,
    memory: 418,
  },
  'GAME-1002': {
    dau: 215300,
    revenue: 640000,
    conversion: 18.6,
    crashFree: 99.82,
    crashEvents: 238,
    anrRate: 0.16,
    anrEvents: 92,
    hangRate: 0.42,
    startup: 2.8,
    memory: 462,
  },
  'GAME-1003': {
    dau: 148200,
    revenue: 412000,
    conversion: 17.4,
    crashFree: 99.98,
    crashEvents: 62,
    anrRate: 0.02,
    anrEvents: 9,
    hangRate: 0.11,
    startup: 1.9,
    memory: 356,
  },
  'GAME-1004': {
    dau: 131600,
    revenue: 387000,
    conversion: 16.9,
    crashFree: 99.91,
    crashEvents: 96,
    anrRate: 0.07,
    anrEvents: 31,
    hangRate: 0.24,
    startup: 2.3,
    memory: 404,
  },
  'GAME-1005': {
    dau: 118400,
    revenue: 362000,
    conversion: 20.2,
    crashFree: 99.94,
    crashEvents: 76,
    anrRate: 0.05,
    anrEvents: 22,
    hangRate: 0.19,
    startup: 2.4,
    memory: 429,
  },
  'GAME-1006': {
    dau: 102800,
    revenue: 318000,
    conversion: 15.1,
    crashFree: 99.78,
    crashEvents: 194,
    anrRate: 0.19,
    anrEvents: 78,
    hangRate: 0.51,
    startup: 3,
    memory: 498,
  },
  'GAME-1007': {
    dau: 84700,
    revenue: 267000,
    conversion: 18.4,
    crashFree: 99.89,
    crashEvents: 118,
    anrRate: 0.08,
    anrEvents: 37,
    hangRate: 0.27,
    startup: 2.6,
    memory: 472,
  },
  'GAME-1008': {
    dau: 72400,
    revenue: 224000,
    conversion: 16.8,
    crashFree: 99.95,
    crashEvents: 70,
    anrRate: 0.05,
    anrEvents: 19,
    hangRate: 0.22,
    startup: 2.5,
    memory: 443,
  },
  'GAME-1009': {
    dau: 58300,
    revenue: 176000,
    conversion: 14.2,
    crashFree: 99.97,
    crashEvents: 54,
    anrRate: 0.03,
    anrEvents: 12,
    hangRate: 0.16,
    startup: 2,
    memory: 397,
  },
  'GAME-1010': {
    dau: 46700,
    revenue: 143000,
    conversion: 21.1,
    crashFree: 99.99,
    crashEvents: 32,
    anrRate: 0.01,
    anrEvents: 5,
    hangRate: 0.09,
    startup: 1.8,
    memory: 342,
  },
  'GAME-1011': {
    dau: 38600,
    revenue: 121000,
    conversion: 13.8,
    crashFree: 99.84,
    crashEvents: 88,
    anrRate: 0.11,
    anrEvents: 29,
    hangRate: 0.38,
    startup: 2.7,
    memory: 471,
  },
  'GAME-1012': {
    dau: 31600,
    revenue: 97000,
    conversion: 17.7,
    crashFree: 99.98,
    crashEvents: 28,
    anrRate: 0.02,
    anrEvents: 6,
    hangRate: 0.12,
    startup: 1.9,
    memory: 368,
  },
}

const productRows = computed<ProductRow[]>(() =>
  connectedProducts
    .filter((product) => selectedProduct.value === 'all' || product.code === selectedProduct.value)
    .map((product) => ({ ...product, ...productMetrics[product.code]! }))
    .sort((a, b) => b.dau - a.dau),
)

const summary = computed(() => {
  const rows = productRows.value
  const totalDau = rows.reduce((total, row) => total + row.dau, 0)
  const totalOf = (key: 'revenue' | 'crashEvents' | 'anrEvents') => rows.reduce((total, row) => total + row[key], 0)
  const weightedAverage = (key: 'conversion' | 'crashFree' | 'anrRate' | 'hangRate' | 'startup' | 'memory') =>
    rows.reduce((total, row) => total + row[key] * row.dau, 0) / (totalDau || 1)

  return {
    dau: totalDau,
    revenue: totalOf('revenue'),
    conversion: weightedAverage('conversion'),
    crashFree: weightedAverage('crashFree'),
    crashEvents: totalOf('crashEvents'),
    anrRate: weightedAverage('anrRate'),
    anrEvents: totalOf('anrEvents'),
    hangRate: weightedAverage('hangRate'),
    startup: weightedAverage('startup'),
    memory: weightedAverage('memory'),
  }
})

function formatInteger(value: number): string {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

function formatMoney(value: number): string {
  return `¥${(value / 10000).toFixed(1)} 万`
}

function formatPercent(value: number): string {
  return `${value.toFixed(2)}%`
}

const overviewCards = computed(() => [
  {
    label: '日活跃用户',
    value: formatInteger(summary.value.dau),
    delta: '+8.2%',
    note: '较上一周期',
    group: '运营',
    icon: TrendCharts,
    tone: 'violet',
  },
  {
    label: '周期流水',
    value: formatMoney(summary.value.revenue),
    delta: '+6.4%',
    note: '较上一周期',
    group: '运营',
    icon: DataAnalysis,
    tone: 'blue',
  },
  {
    label: '无崩溃用户率',
    value: formatPercent(summary.value.crashFree),
    delta: '+0.03%',
    note: '较上一周期',
    group: '稳定性',
    icon: Warning,
    tone: 'green',
  },
  {
    label: 'ANR 率',
    value: formatPercent(summary.value.anrRate),
    delta: '−0.02%',
    note: '较上一周期',
    group: '稳定性',
    icon: Clock,
    tone: 'amber',
  },
  {
    label: '卡顿率',
    value: formatPercent(summary.value.hangRate),
    delta: '−0.04%',
    note: '较上一周期',
    group: '性能',
    icon: Monitor,
    tone: 'cyan',
  },
  {
    label: 'P95 冷启动',
    value: `${summary.value.startup.toFixed(2)} s`,
    delta: '−0.18 s',
    note: '较上一周期',
    group: '性能',
    icon: Clock,
    tone: 'rose',
  },
])

const trendOptions: { key: TrendKey; label: string; color: string; direction: 1 | -1; delta: string }[] = [
  { key: 'dau', label: '日活跃用户', color: '#5b5ce2', direction: 1, delta: '+8.2%' },
  { key: 'revenue', label: '周期流水', color: '#3694cf', direction: 1, delta: '+6.4%' },
  { key: 'conversion', label: '付费转化率', color: '#299f78', direction: 1, delta: '+1.1%' },
  { key: 'crashFree', label: '无崩溃用户率', color: '#299f78', direction: 1, delta: '+0.03%' },
  { key: 'anrRate', label: 'ANR 率', color: '#e49b3f', direction: -1, delta: '−0.02%' },
  { key: 'hangRate', label: '卡顿率', color: '#d97864', direction: -1, delta: '−0.04%' },
  { key: 'startup', label: 'P95 冷启动', color: '#7582d8', direction: -1, delta: '−0.18 s' },
  { key: 'memory', label: '平均内存', color: '#53999a', direction: -1, delta: '−1.6%' },
]
const activeTrend = computed(
  () => trendOptions.find((option) => option.key === selectedTrendKey.value) ?? trendOptions[0]!,
)
const periodDays = computed(() =>
  selectedPeriod.value === '近 30 天' ? 30 : selectedPeriod.value === '近 14 天' ? 14 : 7,
)
const chartLabels = computed(() =>
  Array.from({ length: periodDays.value }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (periodDays.value - index - 1))
    return `${date.getMonth() + 1}/${date.getDate()}`
  }),
)
const chartSeries = computed(() => {
  const currentValue = summary.value[activeTrend.value.key]
  const values = Array.from({ length: periodDays.value }, (_, index) => {
    const progress = index / Math.max(periodDays.value - 1, 1)
    const directionalChange = (progress - 0.5) * 0.12 * activeTrend.value.direction
    const dailyVariation = Math.sin(index * 0.82 + 0.4) * 0.018
    return Number((currentValue * (1 + directionalChange + dailyVariation)).toFixed(2))
  })
  return [{ name: activeTrend.value.label, color: activeTrend.value.color, values }]
})
const trendCurrentValue = computed(() => {
  const value = summary.value[activeTrend.value.key]
  if (activeTrend.value.key === 'dau') return formatInteger(value)
  if (activeTrend.value.key === 'revenue') return formatMoney(value)
  if (['conversion', 'crashFree', 'anrRate', 'hangRate'].includes(activeTrend.value.key)) return formatPercent(value)
  if (activeTrend.value.key === 'startup') return `${value.toFixed(2)} s`
  return `${Math.round(value)} MB`
})

const alerts = [
  { title: 'ANR 率高于关注阈值', detail: '霓虹战线 · 0.16%', count: '查看 ANR', level: 'danger', path: '/anr' },
  {
    title: '卡顿问题仍在处理中',
    detail: '荣耀边境 · 4 个高频问题',
    count: '查看卡顿',
    level: 'warning',
    path: '/hangs/issues',
  },
  { title: '待跟进崩溃问题', detail: '涉及 3 款产品', count: '查看问题', level: 'primary', path: '/crashes/issues' },
]

const events = [
  {
    productCode: 'GAME-1001',
    product: '星海远征',
    kind: '运营事件',
    title: '夏日庆典活动上线',
    detail: '活动开启后，日活跃用户较前一周期提升 12.4%。',
    time: '今天 10:20',
    tone: 'violet',
  },
  {
    productCode: 'GAME-1002',
    product: '霓虹战线',
    kind: 'ANR 变化',
    title: 'Android ANR 率连续两日上升',
    detail: '当前 ANR 率 0.16%，集中在 3.8.1 版本。',
    time: '今天 09:45',
    tone: 'amber',
  },
  {
    productCode: 'GAME-1003',
    product: '萌宠物语',
    kind: '性能变化',
    title: '冷启动耗时改善',
    detail: '新版本 P95 冷启动下降 0.3 秒。',
    time: '昨天 18:30',
    tone: 'green',
  },
]
const visibleEvents = computed(() =>
  selectedProduct.value === 'all' ? events : events.filter((event) => event.productCode === selectedProduct.value),
)
const aiSummary = computed(
  () =>
    `当前汇总 ${productRows.value.length} 款产品：日活跃用户 ${formatInteger(summary.value.dau)}，无崩溃用户率 ${formatPercent(summary.value.crashFree)}。稳定性风险主要集中在霓虹战线和荣耀边境，建议优先跟进 ANR 与卡顿问题。`,
)

function openPath(path: string): void {
  void router.push(path)
}

function openProduct(productCode: string): void {
  void router.push({ path: '/attribution', query: { product: productCode } })
}
</script>

<template>
  <PageContainer
    eyebrow="DATA OVERVIEW"
    title="数据总览"
    description="汇总已接入产品的运营表现、崩溃与 ANR、卡顿和性能数据，帮助快速发现变化与风险。"
  >
    <template #actions>
      <div class="overview-filters">
        <ElSelect v-model="selectedProduct" aria-label="选择产品" size="default">
          <ElOption label="全部产品" value="all" />
          <ElOption
            v-for="product in connectedProducts"
            :key="product.code"
            :label="product.name"
            :value="product.code"
          />
        </ElSelect>
        <ElSelect v-model="selectedPeriod" aria-label="选择统计周期" size="default">
          <ElOption
            v-for="period in ['近 7 天', '近 14 天', '近 30 天']"
            :key="period"
            :label="period"
            :value="period"
          />
        </ElSelect>
      </div>
    </template>

    <div class="scope-bar panel">
      <div class="scope-main">
        <span class="scope-indicator" />
        <strong>{{
          selectedProduct === 'all'
            ? '全部已接入产品'
            : connectedProducts.find((product) => product.code === selectedProduct)?.name
        }}</strong>
        <span>共 {{ productRows.length }} 款产品</span>
      </div>
      <div class="scope-note">
        崩溃 {{ formatInteger(summary.crashEvents) }} 次 · ANR {{ formatInteger(summary.anrEvents) }} 次 ·
        {{ selectedPeriod }} · 原型演示数据
      </div>
    </div>

    <section class="overview-metrics" aria-label="核心指标">
      <article
        v-for="metric in overviewCards"
        :key="metric.label"
        class="metric-card panel"
        :class="`is-${metric.tone}`"
      >
        <div class="metric-header">
          <span>{{ metric.label }}</span>
          <span class="metric-group">{{ metric.group }}</span>
        </div>
        <strong class="metric-value">{{ metric.value }}</strong>
        <div class="metric-foot">
          <b>{{ metric.delta }}</b>
          <span>{{ metric.note }}</span>
        </div>
        <span class="metric-decoration" />
      </article>
    </section>

    <div class="overview-main-grid">
      <section class="trend-panel panel">
        <header class="section-header">
          <div>
            <p class="section-eyebrow">CROSS PRODUCT TREND</p>
            <h2>核心指标趋势</h2>
          </div>
          <ElSelect v-model="selectedTrendKey" aria-label="选择趋势指标" size="small">
            <ElOption v-for="option in trendOptions" :key="option.key" :label="option.label" :value="option.key" />
          </ElSelect>
        </header>
        <div class="trend-summary">
          <div>
            <strong>{{ trendCurrentValue }}</strong>
            <span>当前汇总值</span>
          </div>
          <p>
            <b>{{ activeTrend.delta }}</b> 较上一周期
          </p>
        </div>
        <InsightTrendChart :series="chartSeries" :labels="chartLabels" :height="220" show-single-legend dense-labels />
      </section>

      <aside class="attention-panel panel">
        <header class="section-header">
          <div>
            <p class="section-eyebrow">AI INSIGHT</p>
            <h2>全局分析与关注</h2>
          </div>
          <ElTag type="primary" effect="plain" round>AI 分析</ElTag>
        </header>
        <p class="ai-summary">{{ aiSummary }}</p>
        <div class="attention-heading"><span>需要关注</span><span>按影响程度排序</span></div>
        <button v-for="alert in alerts" :key="alert.title" class="alert-row" @click="openPath(alert.path)">
          <i :class="`is-${alert.level}`" />
          <span class="alert-copy">
            <strong>{{ alert.title }}</strong>
            <small>{{ alert.detail }}</small>
          </span>
          <span class="alert-link"
            >{{ alert.count }} <ElIcon><ArrowRight /></ElIcon
          ></span>
        </button>
      </aside>
    </div>

    <section class="event-panel panel">
      <header class="section-header">
        <div>
          <p class="section-eyebrow">OPERATIONS & STABILITY</p>
          <h2>运营与稳定性关键事件</h2>
        </div>
        <ElButton text type="primary" @click="openPath('/attribution')"
          >查看运营归因 <ElIcon><ArrowRight /></ElIcon
        ></ElButton>
      </header>
      <div v-if="visibleEvents.length" class="event-list">
        <button
          v-for="event in visibleEvents"
          :key="event.title"
          class="event-item"
          @click="openProduct(event.productCode)"
        >
          <span class="event-kind" :class="`is-${event.tone}`">{{ event.kind }}</span>
          <strong>{{ event.title }}</strong>
          <span class="event-product">{{ event.product }}</span>
          <p>{{ event.detail }}</p>
          <time>{{ event.time }}</time>
        </button>
      </div>
      <div v-else class="event-empty">该产品在所选周期内暂无关键事件</div>
    </section>

    <section class="product-panel panel">
      <header class="section-header product-table-header">
        <div>
          <p class="section-eyebrow">PRODUCT BREAKDOWN</p>
          <h2>产品数据表现</h2>
          <span class="table-caption">运营、稳定性和性能指标按产品汇总，可点击产品查看详细分析</span>
        </div>
        <ElButton text type="primary" @click="openPath('/product-space')"
          >产品空间 <ElIcon><ArrowRight /></ElIcon
        ></ElButton>
      </header>
      <div class="product-table-scroll">
        <ElTable
          :data="productRows"
          row-key="code"
          size="small"
          @row-click="(row: ProductRow) => openProduct(row.code)"
        >
          <ElTableColumn label="产品" min-width="190" fixed>
            <template #default="{ row }">
              <div class="table-product">
                <span class="table-product-icon">{{ row.icon }}</span>
                <span
                  ><strong>{{ row.name }}</strong
                  ><small>{{ row.code }}</small></span
                >
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn label="日活用户" min-width="105" align="right">
            <template #default="{ row }">{{ formatInteger(row.dau) }}</template>
          </ElTableColumn>
          <ElTableColumn label="周期流水" min-width="112" align="right">
            <template #default="{ row }">{{ formatMoney(row.revenue) }}</template>
          </ElTableColumn>
          <ElTableColumn label="付费转化率" min-width="105" align="right">
            <template #default="{ row }">{{ formatPercent(row.conversion) }}</template>
          </ElTableColumn>
          <ElTableColumn label="无崩溃用户率" min-width="125" align="right">
            <template #default="{ row }">
              <span :class="{ 'value-warning': row.crashFree < 99.85 }">{{ formatPercent(row.crashFree) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="崩溃次数" min-width="90" align="right">
            <template #default="{ row }">{{ formatInteger(row.crashEvents) }}</template>
          </ElTableColumn>
          <ElTableColumn label="ANR 率" min-width="90" align="right">
            <template #default="{ row }">
              <span :class="{ 'value-warning': row.anrRate >= 0.1 }">{{ formatPercent(row.anrRate) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="ANR 次数" min-width="90" align="right">
            <template #default="{ row }">{{ formatInteger(row.anrEvents) }}</template>
          </ElTableColumn>
          <ElTableColumn label="卡顿率" min-width="90" align="right">
            <template #default="{ row }">
              <span :class="{ 'value-warning': row.hangRate >= 0.4 }">{{ formatPercent(row.hangRate) }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="P95 启动" min-width="105" align="right">
            <template #default="{ row }">{{ row.startup.toFixed(2) }} s</template>
          </ElTableColumn>
          <ElTableColumn label="平均内存" min-width="105" align="right">
            <template #default="{ row }">{{ row.memory }} MB</template>
          </ElTableColumn>
          <ElTableColumn label="产品负责人" min-width="120">
            <template #default="{ row }">
              <span class="table-owner"
                ><i>{{ row.owner.slice(0, 1) }}</i
                >{{ row.owner }}</span
              >
            </template>
          </ElTableColumn>
        </ElTable>
      </div>
    </section>
  </PageContainer>
</template>

<style scoped lang="scss">
.overview-filters {
  display: flex;
  gap: 8px;
}

.overview-filters :deep(.el-select:first-child) {
  width: 180px;
}

.overview-filters :deep(.el-select:last-child) {
  width: 130px;
}

.scope-bar,
.metric-card,
.trend-panel,
.attention-panel,
.event-panel,
.product-panel {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--surface-panel);
  box-shadow: var(--shadow-panel);
}

.scope-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  padding: 0 16px;
  margin-bottom: 14px;
  gap: 12px;
}

.scope-main,
.scope-note {
  display: flex;
  align-items: center;
  color: var(--text-tertiary);
  font-size: 11px;
  gap: 8px;
}

.scope-main strong {
  color: var(--text-secondary);
  font-size: 12px;
}

.scope-indicator {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #2dac79;
  box-shadow: 0 0 0 4px rgb(45 172 121 / 12%);
}

.overview-metrics {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  position: relative;
  overflow: hidden;
  min-width: 0;
  padding: 16px 17px 15px;
}

.metric-header,
.metric-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.metric-header > span:first-child {
  color: var(--text-secondary);
  font-size: 11px;
}

.metric-group {
  padding: 3px 6px;
  border-radius: 5px;
  color: var(--text-tertiary);
  font-size: 9px;
  background: var(--surface-soft);
}

.metric-value {
  display: block;
  overflow: hidden;
  margin-top: 17px;
  color: var(--text-primary);
  font-size: clamp(20px, 1.65vw, 27px);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metric-foot {
  justify-content: flex-start;
  margin-top: 7px;
  color: var(--text-tertiary);
  font-size: 10px;
  gap: 6px;
}

.metric-foot b {
  color: #16845f;
  font-weight: 650;
}

.metric-decoration {
  position: absolute;
  right: -28px;
  bottom: -47px;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: var(--metric-tone, #5b5ce2);
  filter: blur(4px);
  opacity: 0.11;
}

.is-violet {
  --metric-tone: #5b5ce2;
}

.is-blue {
  --metric-tone: #3694cf;
}

.is-green {
  --metric-tone: #299f78;
}

.is-amber {
  --metric-tone: #e49b3f;
}

.is-cyan {
  --metric-tone: #26a6a1;
}

.is-rose {
  --metric-tone: #cf6f85;
}

.overview-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(330px, 0.9fr);
  margin-top: 14px;
  gap: 14px;
}

.trend-panel,
.attention-panel,
.event-panel,
.product-panel {
  min-width: 0;
  padding: 18px 20px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.section-header h2 {
  margin: 4px 0 0;
  color: var(--text-primary);
  font-size: 15px;
  font-weight: 680;
}

.section-eyebrow {
  margin: 0;
  color: var(--text-tertiary);
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 0.06em;
}

.trend-panel .section-header :deep(.el-select) {
  width: 148px;
}

.trend-summary {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin: 19px 0 8px;
  gap: 12px;
}

.trend-summary > div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.trend-summary strong {
  color: var(--text-primary);
  font-size: 23px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
}

.trend-summary span,
.trend-summary p {
  color: var(--text-tertiary);
  font-size: 10px;
}

.trend-summary p {
  margin: 0 0 3px;
}

.trend-summary p b {
  color: #16845f;
  font-weight: 650;
}

.trend-panel :deep(.chart-legend) {
  display: none;
}

.attention-panel {
  background:
    radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--brand-primary) 9%, transparent), transparent 42%),
    var(--surface-panel);
}

.ai-summary {
  padding: 12px 13px;
  margin: 15px 0 16px;
  border: 1px solid color-mix(in srgb, var(--brand-primary) 12%, transparent);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.7;
  background: color-mix(in srgb, var(--brand-primary) 5%, var(--surface-panel));
}

.attention-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 5px;
  color: var(--text-secondary);
  font-size: 10px;
}

.attention-heading span:last-child {
  color: var(--text-tertiary);
  font-size: 9px;
}

.alert-row {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 10px 0;
  border: 0;
  border-bottom: 1px solid var(--border-subtle);
  text-align: left;
  background: transparent;
  cursor: pointer;
  gap: 9px;
}

.alert-row:last-child {
  border-bottom: 0;
}

.alert-row > i {
  width: 7px;
  height: 7px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--brand-primary);
}

.alert-row > i.is-danger {
  background: #df626a;
}

.alert-row > i.is-warning {
  background: #e49b3f;
}

.alert-copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 3px;
}

.alert-copy strong {
  overflow: hidden;
  color: var(--text-primary);
  font-size: 10px;
  font-weight: 620;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.alert-copy small {
  color: var(--text-tertiary);
  font-size: 9px;
}

.alert-link {
  display: inline-flex;
  align-items: center;
  color: var(--brand-primary);
  font-size: 9px;
  white-space: nowrap;
  gap: 3px;
}

.event-panel,
.product-panel {
  margin-top: 14px;
}

.event-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 14px;
  gap: 10px;
}

.event-item {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  padding: 13px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  text-align: left;
  background: var(--surface-soft);
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    transform var(--duration-fast) var(--ease-standard);
}

.event-item:hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--brand-primary) 30%, var(--border-subtle));
}

.event-kind {
  padding: 3px 6px;
  border-radius: 5px;
  color: var(--brand-primary);
  font-size: 9px;
  background: color-mix(in srgb, var(--brand-primary) 9%, transparent);
}

.event-kind.is-amber {
  color: #a56b1f;
  background: rgb(228 155 63 / 12%);
}

.event-kind.is-green {
  color: #16845f;
  background: rgb(41 159 120 / 11%);
}

.event-item > strong {
  overflow: hidden;
  width: 100%;
  margin-top: 9px;
  color: var(--text-primary);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.event-product {
  margin-top: 4px;
  color: var(--text-secondary);
  font-size: 9px;
}

.event-item p {
  min-height: 32px;
  margin: 8px 0 10px;
  color: var(--text-tertiary);
  font-size: 9px;
  line-height: 1.6;
}

.event-item time {
  color: var(--text-tertiary);
  font-size: 9px;
}

.event-empty {
  display: grid;
  min-height: 88px;
  place-items: center;
  color: var(--text-tertiary);
  font-size: 11px;
}

.table-caption {
  display: block;
  margin-top: 5px;
  color: var(--text-tertiary);
  font-size: 10px;
}

.product-table-scroll {
  margin-top: 14px;
  overflow-x: auto;
}

.product-table-scroll :deep(.el-table) {
  --el-table-border-color: var(--border-subtle);
  --el-table-header-bg-color: var(--surface-soft);
  --el-table-row-hover-bg-color: color-mix(in srgb, var(--brand-primary) 5%, var(--surface-panel));

  min-width: 1120px;
  color: var(--text-secondary);
  background: transparent;
}

.product-table-scroll :deep(.el-table th.el-table__cell) {
  color: var(--text-tertiary);
  font-size: 10px;
  font-weight: 600;
}

.product-table-scroll :deep(.el-table td.el-table__cell) {
  height: 48px;
  font-size: 10px;
}

.product-table-scroll :deep(.el-table__inner-wrapper::before) {
  display: none;
}

.product-table-scroll :deep(.el-table__row) {
  cursor: pointer;
}

.table-product,
.table-owner {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.table-product-icon {
  display: grid;
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  background: linear-gradient(145deg, #7778e9, #5051c8);
}

.table-product > span:last-child {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}

.table-product strong {
  color: var(--text-primary);
  font-size: 10px;
  font-weight: 620;
}

.table-product small {
  color: var(--text-tertiary);
  font-family: ui-monospace, Consolas, monospace;
  font-size: 8px;
}

.table-owner {
  color: var(--text-secondary);
  white-space: nowrap;
}

.table-owner i {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border-radius: 50%;
  color: #5872a2;
  font-size: 9px;
  font-style: normal;
  background: #edf2fa;
}

.value-warning {
  color: #c76850;
  font-weight: 650;
}

@media (width <= 1250px) {
  .overview-metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .overview-main-grid {
    grid-template-columns: minmax(0, 1.25fr) minmax(300px, 0.9fr);
  }
}

@media (width <= 920px) {
  .overview-main-grid {
    grid-template-columns: 1fr;
  }
}

@media (width <= 680px) {
  .overview-filters {
    width: 100%;
  }

  .overview-filters :deep(.el-select:first-child),
  .overview-filters :deep(.el-select:last-child) {
    width: calc(50% - 4px);
  }

  .scope-bar {
    align-items: flex-start;
    flex-direction: column;
    padding: 10px 12px;
    gap: 5px;
  }

  .overview-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .metric-card {
    padding: 13px;
  }

  .metric-value {
    margin-top: 13px;
    font-size: 21px;
  }

  .trend-panel,
  .attention-panel,
  .event-panel,
  .product-panel {
    padding: 15px 13px;
  }

  .section-header {
    align-items: flex-start;
  }

  .section-header :deep(.el-button) {
    padding-right: 0;
    padding-left: 0;
  }

  .trend-panel .section-header :deep(.el-select) {
    width: 125px;
  }

  .event-list {
    grid-template-columns: 1fr;
  }

  .event-item p {
    min-height: auto;
  }

  .trend-summary strong {
    font-size: 19px;
  }
}
</style>
