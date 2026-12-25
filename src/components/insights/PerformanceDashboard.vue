<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ECharts, EChartsOption } from 'echarts'

type EChartsModule = typeof import('echarts')
type ChartContainer = Parameters<EChartsModule['init']>[0]

type Metric = {
  key: string
  label: string
  value: string
  unit: string
  average: number
  reports: string
  color: string
  values: number[]
  axis: number
  change: string
  direction: 'better' | 'worse' | 'neutral'
}

const activeTab = ref<'metrics' | 'duration'>('metrics')
const filtersExpanded = ref(true)
const selectedMetrics = ref<string[]>(['render', 'load'])
const selectedRange = ref('近 14 天')
const selectedGranularity = ref('按天')
const queryNotice = ref('')
const savedQuery = ref(false)
const chartElement = ref<ChartContainer | null>(null)
let chartModulePromise: Promise<EChartsModule> | undefined
let renderVersion = 0
let chart: ECharts | undefined

const dates = [
  '11/13',
  '11/14',
  '11/15',
  '11/16',
  '11/17',
  '11/18',
  '11/19',
  '11/20',
  '11/21',
  '11/22',
  '11/23',
  '11/24',
  '11/25',
  '11/26',
]
const metricSets: Record<'metrics' | 'duration', Metric[]> = {
  metrics: [
    {
      key: 'render',
      label: '页面渲染耗时',
      value: '842',
      unit: 'ms',
      average: 842,
      reports: '126.4 万',
      color: '#6258d7',
      values: [920, 885, 903, 860, 872, 846, 832, 850, 826, 839, 817, 835, 828, 842],
      axis: 0,
      change: '较前期降低 6.8%',
      direction: 'better',
    },
    {
      key: 'load',
      label: '页面加载耗时',
      value: '1.26',
      unit: 's',
      average: 1260,
      reports: '84.6 万',
      color: '#2f8fce',
      values: [1390, 1350, 1325, 1370, 1304, 1290, 1310, 1275, 1298, 1250, 1242, 1270, 1258, 1260],
      axis: 0,
      change: '较前期降低 4.2%',
      direction: 'better',
    },
    {
      key: 'quick',
      label: '秒开率',
      value: '78.6',
      unit: '%',
      average: 78.6,
      reports: '81.0 万',
      color: '#32a27a',
      values: [72, 74, 73, 75, 74, 76, 77, 75, 78, 79, 78, 80, 79, 78.6],
      axis: 1,
      change: '较前期提升 3.1%',
      direction: 'better',
    },
    {
      key: 'slow',
      label: '慢开率',
      value: '5.7',
      unit: '%',
      average: 5.7,
      reports: '7.0 万',
      color: '#e19b38',
      values: [7.6, 7.1, 7.4, 6.8, 7.0, 6.6, 6.5, 6.2, 6.4, 6.0, 5.9, 6.1, 5.8, 5.7],
      axis: 1,
      change: '较前期降低 1.4%',
      direction: 'better',
    },
    {
      key: 'bounce',
      label: '跳出率',
      value: '2.4',
      unit: '%',
      average: 2.4,
      reports: '2.9 万',
      color: '#d66c78',
      values: [2.8, 2.7, 2.9, 2.6, 2.8, 2.5, 2.6, 2.5, 2.4, 2.6, 2.3, 2.5, 2.4, 2.4],
      axis: 1,
      change: '较前期降低 0.3%',
      direction: 'better',
    },
  ],
  duration: [
    {
      key: 'render',
      label: '渲染耗时 P50',
      value: '842',
      unit: 'ms',
      average: 842,
      reports: '126.4 万',
      color: '#6258d7',
      values: [920, 885, 903, 860, 872, 846, 832, 850, 826, 839, 817, 835, 828, 842],
      axis: 0,
      change: '较前期降低 6.8%',
      direction: 'better',
    },
    {
      key: 'load',
      label: '页面加载 P50',
      value: '1.26',
      unit: 's',
      average: 1260,
      reports: '84.6 万',
      color: '#2f8fce',
      values: [1390, 1350, 1325, 1370, 1304, 1290, 1310, 1275, 1298, 1250, 1242, 1270, 1258, 1260],
      axis: 0,
      change: '较前期降低 4.2%',
      direction: 'better',
    },
    {
      key: 'quick',
      label: '页面加载 P90',
      value: '2.84',
      unit: 's',
      average: 2840,
      reports: '84.6 万',
      color: '#32a27a',
      values: [3190, 3050, 2990, 3110, 2980, 2920, 2870, 2910, 2820, 2790, 2860, 2740, 2810, 2840],
      axis: 0,
      change: '较前期降低 5.6%',
      direction: 'better',
    },
    {
      key: 'slow',
      label: '资源加载 P90',
      value: '618',
      unit: 'ms',
      average: 618,
      reports: '32.8 万',
      color: '#e19b38',
      values: [710, 685, 690, 664, 675, 650, 642, 655, 631, 620, 628, 615, 610, 618],
      axis: 0,
      change: '较前期降低 3.4%',
      direction: 'better',
    },
    {
      key: 'bounce',
      label: '接口等待 P90',
      value: '386',
      unit: 'ms',
      average: 386,
      reports: '56.2 万',
      color: '#d66c78',
      values: [420, 415, 409, 422, 401, 395, 403, 390, 394, 382, 378, 385, 380, 386],
      axis: 0,
      change: '较前期降低 2.1%',
      direction: 'better',
    },
  ],
}

const metrics = computed(() => metricSets[activeTab.value])
const selectedMetricData = computed(() => metrics.value.filter((metric) => selectedMetrics.value.includes(metric.key)))

function toggleMetric(key: string): void {
  if (selectedMetrics.value.includes(key)) {
    if (selectedMetrics.value.length > 1) selectedMetrics.value = selectedMetrics.value.filter((item) => item !== key)
    return
  }
  selectedMetrics.value = [...selectedMetrics.value, key]
}

function selectTab(tab: 'metrics' | 'duration'): void {
  activeTab.value = tab
  selectedMetrics.value = tab === 'metrics' ? ['render', 'load'] : ['render', 'quick']
}

async function renderChart(): Promise<void> {
  const target = chartElement.value
  if (!target || typeof target === 'string') return
  const currentRenderVersion = ++renderVersion
  const echarts = await (chartModulePromise ??= import('echarts'))
  if (currentRenderVersion !== renderVersion || target !== chartElement.value || !target.isConnected) return
  chart ??= echarts.init(target)
  const duration = activeTab.value === 'duration'
  const series: EChartsOption['series'] = selectedMetricData.value.map((metric) => ({
    name: metric.label,
    type: 'line',
    yAxisIndex: duration ? 0 : metric.axis,
    data: metric.values,
    smooth: 0.28,
    showSymbol: false,
    lineStyle: { width: 2.5, color: metric.color },
    itemStyle: { color: metric.color },
    emphasis: { focus: 'series' },
  }))

  chart.setOption(
    {
      animationDuration: 300,
      color: selectedMetricData.value.map((metric) => metric.color),
      grid: { left: 54, right: duration ? 20 : 54, top: 22, bottom: 30 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#182230',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 },
        formatter: (items: unknown) => {
          const points = (Array.isArray(items) ? items : [items]) as Array<{
            axisValueLabel?: string
            marker?: string
            seriesName?: string
            value?: number | string
          }>
          const title = points[0]?.axisValueLabel ?? ''
          return [
            title,
            ...points.map((item) => {
              const seriesName = item.seriesName ?? ''
              const unit = duration || seriesName.includes('耗时') ? ' ms' : '%'
              return `${item.marker}${seriesName}：${item.value}${unit}`
            }),
          ].join('<br/>')
        },
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: dates,
        axisLine: { lineStyle: { color: '#e8edf3' } },
        axisTick: { show: false },
        axisLabel: { color: '#8a96a8', fontSize: 11, interval: 1 },
      },
      yAxis: duration
        ? [
            {
              type: 'value',
              name: '耗时（ms）',
              nameTextStyle: { color: '#8994a5', fontSize: 11 },
              axisLabel: { color: '#8994a5', fontSize: 11 },
              splitLine: { lineStyle: { color: '#edf0f5', type: 'dashed' } },
            },
          ]
        : [
            {
              type: 'value',
              name: '耗时',
              nameTextStyle: { color: '#8994a5', fontSize: 11 },
              axisLabel: { color: '#8994a5', fontSize: 11 },
              splitLine: { lineStyle: { color: '#edf0f5', type: 'dashed' } },
            },
            {
              type: 'value',
              name: '占比（%）',
              min: 0,
              max: 100,
              nameTextStyle: { color: '#8994a5', fontSize: 11 },
              axisLabel: { color: '#8994a5', fontSize: 11, formatter: '{value}%' },
              splitLine: { show: false },
            },
          ],
      series,
    },
    true,
  )
}

function runQuery(): void {
  queryNotice.value = '筛选条件已应用'
  globalThis.setTimeout(() => (queryNotice.value = ''), 2200)
  void nextTick(renderChart)
}

function saveQuery(): void {
  savedQuery.value = true
  queryNotice.value = '已保存当前筛选条件'
  globalThis.setTimeout(() => (queryNotice.value = ''), 2200)
}

onMounted(() => {
  globalThis.setTimeout(() => void nextTick(renderChart), 120)
  globalThis.addEventListener('resize', resizeChart)
})

function resizeChart(): void {
  chart?.resize()
}

watch([selectedMetricData, activeTab], () => void nextTick(renderChart), { deep: true })

onBeforeUnmount(() => {
  renderVersion += 1
  globalThis.removeEventListener('resize', resizeChart)
  chart?.dispose()
  chart = undefined
})
</script>

<template>
  <section class="performance-dashboard">
    <nav class="performance-tabs" aria-label="性能分析类型">
      <button type="button" :class="{ 'is-active': activeTab === 'metrics' }" @click="selectTab('metrics')">
        指标分析
      </button>
      <button type="button" :class="{ 'is-active': activeTab === 'duration' }" @click="selectTab('duration')">
        耗时分析
      </button>
      <span class="tab-note">数据按所选版本、渠道与设备维度聚合</span>
    </nav>

    <section class="performance-filter-card">
      <button
        class="filter-card-heading"
        type="button"
        :aria-expanded="filtersExpanded"
        @click="filtersExpanded = !filtersExpanded"
      >
        <span class="filter-heading-icon">⌕</span>
        <span><strong>筛选条件</strong><small>按产品版本、设备和业务场景下钻分析</small></span>
        <span class="filter-heading-toggle"
          >{{ filtersExpanded ? '收起' : '展开' }} <i :class="{ 'is-open': filtersExpanded }"
        /></span>
      </button>
      <div v-if="filtersExpanded" class="performance-filter-grid">
        <label class="filter-field filter-field--range">
          <span>时间范围</span>
          <span class="date-pair"
            ><input type="date" value="2026-11-13" aria-label="开始日期" /><i>至</i
            ><input type="date" value="2026-11-26" aria-label="结束日期"
          /></span>
        </label>
        <label class="filter-field"
          ><span>时间粒度</span
          ><select v-model="selectedGranularity">
            <option>按小时</option>
            <option>按天</option>
          </select></label
        >
        <label class="filter-field"
          ><span>App 版本</span
          ><select>
            <option>全部版本</option>
            <option>1.8.2</option>
            <option>1.8.1</option>
          </select></label
        >
        <label class="filter-field"
          ><span>构建类型</span
          ><select>
            <option>全部</option>
            <option>正式版</option>
            <option>测试版</option>
          </select></label
        >
        <label class="filter-field"
          ><span>系统版本</span
          ><select>
            <option>全部系统</option>
            <option>Android 14</option>
            <option>Android 13</option>
            <option>iOS 18</option>
          </select></label
        >
        <label class="filter-field"
          ><span>Bundle ID</span
          ><select>
            <option>全部 Bundle ID</option>
            <option>com.stargame.mobile</option>
          </select></label
        >
        <label class="filter-field"
          ><span>SDK 版本</span
          ><select>
            <option>全部 SDK</option>
            <option>Bugly SDK 4.2.1</option>
            <option>Bugly SDK 4.1.8</option>
          </select></label
        >
        <label class="filter-field"
          ><span>构建号</span
          ><select>
            <option>全部构建号</option>
            <option>182014</option>
            <option>182009</option>
          </select></label
        >
        <label class="filter-field"
          ><span>渠道</span
          ><select>
            <option>全部渠道</option>
            <option>TapTap</option>
            <option>App Store</option>
            <option>Google Play</option>
            <option>官方渠道</option>
          </select></label
        >
        <label class="filter-field"
          ><span>机型</span
          ><select>
            <option>全部机型</option>
            <option>Redmi Note 12</option>
            <option>iPhone 15</option>
            <option>HUAWEI nova 11</option>
          </select></label
        >
        <label class="filter-field"
          ><span>业务下钻</span
          ><select>
            <option>全部业务</option>
            <option>登录与大厅</option>
            <option>战斗场景</option>
            <option>商城与活动</option>
          </select></label
        >
        <label class="filter-field"
          ><span>页面名称</span
          ><select>
            <option>全部页面</option>
            <option>登录页</option>
            <option>主城首页</option>
            <option>战斗结算页</option>
          </select></label
        >
      </div>
      <div v-if="filtersExpanded" class="filter-card-footer">
        <span class="filter-summary">当前产品：<b>星海远征</b><i />{{ selectedRange }}<i />全部渠道</span>
        <div class="filter-actions">
          <span v-if="queryNotice" class="query-notice">{{ queryNotice }}</span>
          <button type="button" class="save-query-button" @click="saveQuery">
            {{ savedQuery ? '已保存' : '保存记录' }}
          </button>
          <button type="button" class="query-button" @click="runQuery">查询</button>
        </div>
      </div>
    </section>

    <section class="performance-report">
      <header class="report-heading">
        <div>
          <span class="report-eyebrow">PERFORMANCE REPORT</span>
          <h2>{{ activeTab === 'metrics' ? '性能指标概览' : '页面耗时概览' }}</h2>
          <p>点击指标卡片，可在下方趋势图中组合对比</p>
        </div>
        <div class="report-range" aria-label="趋势日期范围">
          <button
            v-for="range in ['近 7 天', '近 14 天', '近 30 天']"
            :key="range"
            type="button"
            :class="{ 'is-active': selectedRange === range }"
            @click="selectedRange = range"
          >
            {{ range }}
          </button>
        </div>
      </header>

      <div class="performance-metric-grid">
        <button
          v-for="metric in metrics"
          :key="metric.key"
          type="button"
          class="performance-metric-card"
          :class="{ 'is-selected': selectedMetrics.includes(metric.key) }"
          @click="toggleMetric(metric.key)"
        >
          <span class="metric-card-top"
            ><span>{{ metric.label }}</span
            ><i :style="{ backgroundColor: metric.color }"
          /></span>
          <strong
            >{{ metric.value }}<small>{{ metric.unit }}</small></strong
          >
          <span class="metric-card-footer"
            ><span>{{ metric.change }}</span
            ><small>上报 {{ metric.reports }}</small></span
          >
        </button>
      </div>

      <article class="performance-trend-card">
        <header class="trend-card-header">
          <div>
            <h3>趋势分析</h3>
            <p>支持多指标组合，悬停查看每日数据</p>
          </div>
          <div class="trend-legend">
            <span v-for="metric in selectedMetricData" :key="metric.key"
              ><i :style="{ backgroundColor: metric.color }" />{{ metric.label }}</span
            >
          </div>
        </header>
        <div ref="chartElement" class="performance-echart" role="img" aria-label="性能指标趋势图" />
        <footer class="trend-card-footer">
          <span>统计周期：2026/11/13 – 2026/11/26</span><span>时间粒度：{{ selectedGranularity }}</span>
        </footer>
      </article>

      <section class="performance-issue-table">
        <header>
          <div>
            <h3>{{ activeTab === 'metrics' ? '性能异常分布' : '页面耗时排行' }}</h3>
            <p>优先关注高耗时、高影响页面，可继续按版本与机型定位</p>
          </div>
          <button type="button">查看全部 <span>›</span></button>
        </header>
        <div class="issue-table-scroll">
          <table>
            <thead>
              <tr>
                <th>页面 / 场景</th>
                <th>平均耗时</th>
                <th>P90 耗时</th>
                <th>影响用户</th>
                <th>主要机型</th>
                <th>负责人</th>
                <th>跟进状态</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><b>战斗结算页</b><small>页面渲染 · 特效资源加载偏慢</small></td>
                <td>1,482 ms</td>
                <td><em>3,126 ms</em></td>
                <td>8,412</td>
                <td>Redmi Note 12</td>
                <td><span class="assignee-avatar">陈</span>陈一帆</td>
                <td><span class="issue-status issue-status--progress">处理中</span></td>
              </tr>
              <tr>
                <td><b>主城首页</b><small>页面加载 · 首屏资源等待</small></td>
                <td>1,264 ms</td>
                <td><em>2,846 ms</em></td>
                <td>6,208</td>
                <td>HUAWEI nova 11</td>
                <td><span class="assignee-avatar assignee-avatar--blue">林</span>林可</td>
                <td><span class="issue-status">待跟进</span></td>
              </tr>
              <tr>
                <td><b>登录页</b><small>接口等待 · 登录初始化</small></td>
                <td>986 ms</td>
                <td><em>2,106 ms</em></td>
                <td>3,126</td>
                <td>iPhone 12</td>
                <td><span class="assignee-avatar assignee-avatar--green">周</span>周子涵</td>
                <td><span class="issue-status issue-status--done">已优化</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </section>
  </section>
</template>

<style scoped>
.performance-dashboard {
  min-width: 0;
  color: var(--text-primary);
}

.performance-tabs {
  display: flex;
  align-items: center;
  min-height: 46px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--border-subtle);
  gap: 28px;
}

.performance-tabs button {
  position: relative;
  align-self: stretch;
  padding: 0 3px;
  border: 0;
  color: var(--text-secondary);
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 14px;
}

.performance-tabs button.is-active {
  color: var(--brand-primary);
  font-weight: 700;
}

.performance-tabs button.is-active::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  background: var(--brand-primary);
  content: '';
}

.tab-note {
  margin-left: auto;
  color: var(--text-tertiary);
  font-size: 12px;
}

.performance-filter-card,
.performance-report {
  margin-bottom: 16px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--surface-panel);
  box-shadow: var(--shadow-panel);
}

.filter-card-heading {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 15px 18px;
  border: 0;
  text-align: left;
  background: transparent;
  cursor: pointer;
  gap: 11px;
}

.filter-heading-icon {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 9px;
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 9%, white);
  font-size: 24px;
  line-height: 1;
}

.filter-card-heading strong,
.filter-card-heading small {
  display: block;
}

.filter-card-heading strong {
  font-size: 13px;
}

.filter-card-heading small {
  margin-top: 3px;
  color: var(--text-tertiary);
  font-size: 11px;
}

.filter-heading-toggle {
  display: flex;
  align-items: center;
  margin-left: auto;
  color: var(--text-secondary);
  font-size: 12px;
  gap: 8px;
}

.filter-heading-toggle i {
  width: 8px;
  height: 8px;
  transform: rotate(45deg);
  border-right: 1.5px solid currentcolor;
  border-bottom: 1.5px solid currentcolor;
  transition: transform 0.2s ease;
}

.filter-heading-toggle i.is-open {
  transform: translateY(3px) rotate(225deg);
}

.performance-filter-grid {
  display: grid;
  padding: 2px 18px 16px;
  border-top: 1px solid var(--border-subtle);
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 13px 16px;
}

.filter-field {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding-top: 13px;
  color: var(--text-secondary);
  font-size: 11px;
  gap: 6px;
}

.filter-field select,
.date-pair {
  width: 100%;
  height: 33px;
  min-width: 0;
  padding: 0 9px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  background: var(--surface-panel);
  font: inherit;
  font-size: 11px;
}

.filter-field select {
  cursor: pointer;
}

.filter-field--range {
  grid-column: span 2;
}

.date-pair {
  display: flex;
  align-items: center;
  padding: 0 7px;
  gap: 7px;
}

.date-pair input {
  width: min(43%, 142px);
  min-width: 0;
  border: 0;
  color: var(--text-primary);
  background: transparent;
  font: inherit;
  font-size: 11px;
}

.date-pair i {
  color: var(--text-tertiary);
  font-style: normal;
}

.filter-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 53px;
  padding: 8px 18px;
  border-top: 1px solid var(--border-subtle);
  gap: 12px;
}

.filter-summary {
  display: flex;
  align-items: center;
  color: var(--text-tertiary);
  font-size: 11px;
  gap: 9px;
}

.filter-summary b {
  color: var(--text-secondary);
}

.filter-summary i {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #aab3c0;
}

.filter-actions {
  display: flex;
  align-items: center;
  gap: 9px;
}

.query-notice {
  color: #328863;
  font-size: 11px;
}

.save-query-button,
.query-button {
  min-height: 31px;
  padding: 0 13px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  background: var(--surface-panel);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
}

.query-button {
  border-color: var(--brand-primary);
  color: #fff;
  background: var(--brand-primary);
  font-weight: 600;
}

.performance-report {
  padding: 18px;
}

.report-heading,
.trend-card-header,
.performance-issue-table > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.report-eyebrow {
  color: var(--brand-primary);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.report-heading h2,
.trend-card-header h3,
.performance-issue-table h3 {
  margin: 4px 0 0;
  color: var(--text-primary);
  font-size: 15px;
}

.report-heading p,
.trend-card-header p,
.performance-issue-table header p {
  margin: 4px 0 0;
  color: var(--text-tertiary);
  font-size: 11px;
}

.report-range {
  display: flex;
  padding: 3px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  gap: 2px;
}

.report-range button {
  padding: 6px 9px;
  border: 0;
  border-radius: 5px;
  color: var(--text-secondary);
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 10px;
}

.report-range button.is-active {
  color: var(--brand-primary);
  background: var(--surface-panel);
  box-shadow: 0 1px 3px rgb(20 35 60 / 12%);
}

.performance-metric-grid {
  display: grid;
  margin: 17px 0;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

.performance-metric-card {
  min-width: 0;
  padding: 13px 14px 12px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  text-align: left;
  background: var(--surface-panel);
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    background 0.16s ease;
}

.performance-metric-card:hover,
.performance-metric-card.is-selected {
  border-color: color-mix(in srgb, var(--brand-primary) 48%, var(--border-subtle));
  background: color-mix(in srgb, var(--brand-primary) 3%, white);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--brand-primary) 7%, transparent);
}

.metric-card-top,
.metric-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 7px;
}

.metric-card-top {
  color: var(--text-secondary);
  font-size: 11px;
}

.metric-card-top i {
  width: 7px;
  height: 7px;
  flex: 0 0 auto;
  border-radius: 50%;
  opacity: 0.32;
}

.is-selected .metric-card-top i {
  opacity: 1;
}

.performance-metric-card > strong {
  display: block;
  margin-top: 10px;
  color: var(--text-primary);
  font-size: 23px;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}

.performance-metric-card > strong small {
  margin-left: 4px;
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
}

.metric-card-footer {
  align-items: flex-start;
  flex-direction: column;
  margin-top: 9px;
  color: #348b67;
  font-size: 10px;
  gap: 4px;
}

.metric-card-footer small {
  color: var(--text-tertiary);
  font-size: 10px;
}

.performance-trend-card {
  padding: 14px 15px 8px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
}

.trend-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 13px;
}

.trend-legend span {
  display: flex;
  align-items: center;
  color: var(--text-secondary);
  font-size: 10px;
  gap: 6px;
}

.trend-legend i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.performance-echart {
  width: 100%;
  height: 270px;
  margin-top: 12px;
}

.trend-card-footer {
  display: flex;
  justify-content: space-between;
  padding: 7px 0 2px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-tertiary);
  font-size: 10px;
}

.performance-issue-table {
  margin-top: 17px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.performance-issue-table > header {
  padding: 13px 15px;
  border-bottom: 1px solid var(--border-subtle);
}

.performance-issue-table > header button {
  border: 0;
  color: var(--brand-primary);
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 11px;
}

.performance-issue-table > header button span {
  margin-left: 4px;
  font-size: 16px;
}

.issue-table-scroll {
  overflow-x: auto;
}

.performance-issue-table table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
  white-space: nowrap;
}

.performance-issue-table th {
  padding: 10px 13px;
  color: var(--text-tertiary);
  background: var(--surface-subtle);
  font-size: 10px;
  font-weight: 500;
  text-align: left;
}

.performance-issue-table td {
  padding: 10px 13px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
}

.performance-issue-table td:first-child b,
.performance-issue-table td:first-child small {
  display: block;
}

.performance-issue-table td:first-child b {
  color: var(--text-primary);
  font-size: 11px;
}

.performance-issue-table td:first-child small {
  margin-top: 4px;
  color: var(--text-tertiary);
  font-size: 10px;
}

.performance-issue-table td em {
  color: #c6792f;
  font-style: normal;
  font-weight: 600;
}

.assignee-avatar {
  display: inline-grid;
  width: 20px;
  height: 20px;
  margin-right: 5px;
  place-items: center;
  border-radius: 50%;
  color: #604cbb;
  background: #eeeafe;
  font-size: 10px;
}

.assignee-avatar--blue {
  color: #2876a6;
  background: #e3f3fb;
}

.assignee-avatar--green {
  color: #32815f;
  background: #e3f4eb;
}

.issue-status {
  padding: 4px 7px;
  border-radius: 10px;
  color: #ae7427;
  background: #fff4e1;
  font-size: 10px;
}

.issue-status--progress {
  color: #446bb8;
  background: #edf3ff;
}

.issue-status--done {
  color: #32815f;
  background: #eaf6ef;
}

@media (width <= 1080px) {
  .performance-filter-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .performance-metric-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (width <= 700px) {
  .performance-tabs {
    gap: 20px;
  }

  .tab-note {
    display: none;
  }

  .performance-filter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px 12px;
  }

  .filter-card-footer,
  .report-heading,
  .trend-card-header,
  .performance-issue-table > header {
    align-items: flex-start;
    flex-direction: column;
  }

  .filter-summary {
    flex-wrap: wrap;
  }

  .filter-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .performance-metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .trend-legend {
    justify-content: flex-start;
  }

  .performance-echart {
    height: 230px;
  }

  .trend-card-footer {
    flex-direction: column;
    gap: 4px;
  }
}
</style>
