<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ECharts, EChartsOption } from 'echarts'
import { Download, Refresh } from '@element-plus/icons-vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PanelHeader from '@/components/page/PanelHeader.vue'
import InsightTrendChart from '@/components/insights/InsightTrendChart.vue'

type StabilityKind = 'hangs' | 'memory' | 'startup'
type Metric = { label: string; value: string; change: string; tone: 'good' | 'bad' | 'neutral' }
type Rank = { title: string; rows: { name: string; value: string; share: string; width: number }[] }
type Problem = {
  title: string
  detail: string
  version: string
  devices: number
  reports: number
  severity: string
  owner: string
}

const route = useRoute()
const router = useRouter()
const kind = computed<StabilityKind>(() => {
  if (route.path.startsWith('/memory')) return 'memory'
  if (route.path.startsWith('/startup')) return 'startup'
  return 'hangs'
})
const configs: Record<
  StabilityKind,
  {
    title: string
    eyebrow: string
    description: string
    metrics: Metric[]
    series: { name: string; values: number[]; color: string }[]
    unit: string
    ranks: Rank[]
    problems: Problem[]
    chartLabels: string[]
  }
> = {
  hangs: {
    title: '卡顿分析',
    eyebrow: 'STABILITY · FROZEN FRAMES',
    description: '按版本、渠道与设备查看卡顿影响，定位高频发生场景和主线程瓶颈。',
    metrics: [
      { label: '卡顿影响用户率', value: '0.42%', change: '↑ 0.06%', tone: 'bad' },
      { label: '卡顿发生次数', value: '12,480', change: '↑ 8.4%', tone: 'bad' },
      { label: '严重卡顿率', value: '0.08%', change: '↓ 0.02%', tone: 'good' },
      { label: '影响设备数', value: '2,184', change: '↑ 5.1%', tone: 'bad' },
    ],
    series: [
      {
        name: '卡顿影响用户率',
        values: [0.26, 0.28, 0.25, 0.31, 0.29, 0.35, 0.33, 0.39, 0.37, 0.44, 0.41, 0.47, 0.42, 0.42],
        color: '#4383e5',
      },
      {
        name: '严重卡顿率',
        values: [0.07, 0.06, 0.07, 0.08, 0.07, 0.09, 0.08, 0.1, 0.09, 0.11, 0.1, 0.09, 0.08, 0.08],
        color: '#e49a45',
      },
    ],
    unit: '%',
    chartLabels: [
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
      '11/27',
    ],
    ranks: [
      {
        title: '卡顿场景 Top5',
        rows: [
          { name: '战斗场景', value: '4,120', share: '33.0%', width: 100 },
          { name: '大厅加载', value: '2,830', share: '22.7%', width: 69 },
          { name: '活动页面', value: '1,960', share: '15.7%', width: 48 },
          { name: '角色养成', value: '1,420', share: '11.4%', width: 35 },
        ],
      },
      {
        title: 'App 版本 Top5',
        rows: [
          { name: '1.8.2', value: '5,240', share: '42.0%', width: 100 },
          { name: '1.8.1', value: '3,180', share: '25.5%', width: 61 },
          { name: '1.7.9', value: '2,010', share: '16.1%', width: 38 },
          { name: '1.7.8', value: '1,120', share: '9.0%', width: 21 },
        ],
      },
      {
        title: '高发机型 Top5',
        rows: [
          { name: 'Redmi K70', value: '1,180', share: '9.4%', width: 100 },
          { name: 'Xiaomi 14', value: '942', share: '7.5%', width: 80 },
          { name: 'vivo X100', value: '806', share: '6.5%', width: 68 },
          { name: 'OPPO Reno 11', value: '612', share: '4.9%', width: 52 },
        ],
      },
    ],
    problems: [
      {
        title: '战斗结算界面主线程等待资源加载',
        detail: 'com.starsea.battle.ResultPanel.bind · 平均卡顿 486 ms',
        version: '1.8.2',
        devices: 186,
        reports: 1240,
        severity: '高',
        owner: '陈宇',
      },
      {
        title: '大厅列表滚动掉帧',
        detail: 'LobbyRecyclerView.onBindViewHolder · 严重卡顿 12.8%',
        version: '1.8.2',
        devices: 142,
        reports: 986,
        severity: '高',
        owner: '未分配',
      },
      {
        title: '活动页面图片解码阻塞主线程',
        detail: 'EventBanner.decodeBitmap · 平均卡顿 312 ms',
        version: '1.8.1',
        devices: 96,
        reports: 540,
        severity: '中',
        owner: '林溪',
      },
    ],
  },
  memory: {
    title: '内存分析',
    eyebrow: 'STABILITY · MEMORY',
    description: '监测内存占用、峰值与 OOM 风险，结合设备和场景分布定位内存异常。',
    metrics: [
      { label: 'OOM 影响用户率', value: '0.16%', change: '↓ 0.03%', tone: 'good' },
      { label: '平均 PSS', value: '428 MB', change: '↑ 12 MB', tone: 'bad' },
      { label: '内存峰值 P95', value: '612 MB', change: '↓ 18 MB', tone: 'good' },
      { label: 'OOM 发生次数', value: '186', change: '↓ 11.4%', tone: 'good' },
    ],
    series: [
      {
        name: '平均 PSS',
        values: [392, 401, 397, 408, 414, 420, 416, 432, 439, 446, 438, 431, 428, 428],
        color: '#4383e5',
      },
      {
        name: '峰值 P95',
        values: [588, 594, 602, 608, 615, 620, 632, 641, 638, 629, 622, 618, 612, 612],
        color: '#e49a45',
      },
    ],
    unit: 'MB',
    chartLabels: [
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
      '11/27',
    ],
    ranks: [
      {
        title: '内存场景 Top5',
        rows: [
          { name: '战斗中', value: '526 MB', share: '35.2%', width: 100 },
          { name: '资源加载', value: '488 MB', share: '26.4%', width: 75 },
          { name: '大厅空闲', value: '362 MB', share: '18.1%', width: 51 },
          { name: '活动页面', value: '344 MB', share: '12.7%', width: 36 },
        ],
      },
      {
        title: 'App 版本 Top5',
        rows: [
          { name: '1.8.2', value: '462 MB', share: '42.0%', width: 100 },
          { name: '1.8.1', value: '438 MB', share: '25.5%', width: 61 },
          { name: '1.7.9', value: '421 MB', share: '16.1%', width: 38 },
          { name: '1.7.8', value: '396 MB', share: '9.0%', width: 21 },
        ],
      },
      {
        title: '高发机型 Top5',
        rows: [
          { name: 'Redmi Note 12', value: '812', share: '9.4%', width: 100 },
          { name: 'OPPO A58', value: '716', share: '7.5%', width: 80 },
          { name: 'vivo Y36', value: '642', share: '6.5%', width: 68 },
          { name: 'Redmi 12C', value: '598', share: '4.9%', width: 52 },
        ],
      },
    ],
    problems: [
      {
        title: '战斗切换至大厅后纹理资源未释放',
        detail: 'TextureCache retained · PSS 增长 146 MB',
        version: '1.8.2',
        devices: 122,
        reports: 486,
        severity: '高',
        owner: '陈宇',
      },
      {
        title: '低内存设备加载高清资源包触发 OOM',
        detail: 'AssetBundle.load · OOM 发生 38 次',
        version: '1.8.1',
        devices: 64,
        reports: 219,
        severity: '高',
        owner: '未分配',
      },
      {
        title: '活动页长列表图片缓存持续增长',
        detail: 'EventGallery · PSS 峰值 624 MB',
        version: '1.8.2',
        devices: 51,
        reports: 174,
        severity: '中',
        owner: '赵可',
      },
    ],
  },
  startup: {
    title: '启动分析',
    eyebrow: 'STABILITY · APP STARTUP',
    description: '分析冷启动与热启动耗时、启动成功率及首屏表现，关注版本和设备差异。',
    metrics: [
      { label: '冷启动中位数', value: '1.82 s', change: '↓ 0.14 s', tone: 'good' },
      { label: '冷启动 P90', value: '3.24 s', change: '↑ 0.18 s', tone: 'bad' },
      { label: '首屏成功率', value: '98.7%', change: '↑ 0.4%', tone: 'good' },
      { label: '启动超时次数', value: '3,612', change: '↓ 6.8%', tone: 'good' },
    ],
    series: [
      {
        name: '冷启动中位数',
        values: [2.12, 2.08, 2.02, 1.98, 2.01, 1.94, 1.91, 1.88, 1.93, 1.86, 1.9, 1.84, 1.82, 1.82],
        color: '#4383e5',
      },
      {
        name: '冷启动 P90',
        values: [3.62, 3.58, 3.52, 3.46, 3.51, 3.42, 3.38, 3.34, 3.41, 3.29, 3.36, 3.28, 3.24, 3.24],
        color: '#e49a45',
      },
    ],
    unit: 's',
    chartLabels: [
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
      '11/27',
    ],
    ranks: [
      {
        title: '启动阶段耗时',
        rows: [
          { name: 'Application 初始化', value: '620 ms', share: '32.0%', width: 100 },
          { name: 'SDK 初始化', value: '486 ms', share: '25.1%', width: 78 },
          { name: '主界面创建', value: '412 ms', share: '21.3%', width: 66 },
          { name: '首屏资源加载', value: '286 ms', share: '14.8%', width: 46 },
        ],
      },
      {
        title: 'App 版本 Top5',
        rows: [
          { name: '1.8.2', value: '1.82 s', share: '42.0%', width: 100 },
          { name: '1.8.1', value: '1.96 s', share: '25.5%', width: 61 },
          { name: '1.7.9', value: '2.04 s', share: '16.1%', width: 38 },
          { name: '1.7.8', value: '2.11 s', share: '9.0%', width: 21 },
        ],
      },
      {
        title: '启动较慢机型',
        rows: [
          { name: 'Redmi Note 12', value: '2.94 s', share: '9.4%', width: 100 },
          { name: 'OPPO A58', value: '2.82 s', share: '7.5%', width: 80 },
          { name: 'vivo Y36', value: '2.66 s', share: '6.5%', width: 68 },
          { name: 'Redmi 12C', value: '2.58 s', share: '4.9%', width: 52 },
        ],
      },
    ],
    problems: [
      {
        title: '广告 SDK 初始化阻塞首屏展示',
        detail: 'MediationSdk.init · 阶段耗时 684 ms',
        version: '1.8.2',
        devices: 186,
        reports: 1240,
        severity: '高',
        owner: '周洋',
      },
      {
        title: '低端设备首次启动资源解压较慢',
        detail: 'AssetBootstrap.unpack · 冷启动 P90 4.2 s',
        version: '1.8.2',
        devices: 142,
        reports: 986,
        severity: '高',
        owner: '未分配',
      },
      {
        title: '主线程等待配置中心返回',
        detail: 'RemoteConfig.fetch · 平均等待 326 ms',
        version: '1.8.1',
        devices: 96,
        reports: 540,
        severity: '中',
        owner: '林溪',
      },
    ],
  },
}

const config = computed(() => configs[kind.value])
const period = ref('近 14 天')
const channel = ref('全部渠道')
const platform = ref('全部平台')
const version = ref('全部版本')
const selectedMetric = ref('')
const memoryView = ref<'foreground' | 'background'>('foreground')
const startupView = ref('默认冷启动')
const selectedMemoryPercentile = ref('P50')
const selectedStartupPercentile = ref('平均值')
const memoryOverviewExpanded = ref(true)
const memoryExtraFieldVisible = ref(false)
const startupFiltersExpanded = ref(true)
const stabilityDateRange = ref<[string, string]>(['2026-12-01 00:00:00', '2026-12-01 23:59:00'])
const analysisAggregation = ref('小时聚合')
const analysisTimeField = ref('上报时间')
const memoryExtraSystemVersion = ref('全部系统版本')
const startupFilters = ref<Record<string, string>>({
  appVersion: '', buildNumber: '', buildType: '', systemVersion: '', bundleId: '', sdkVersion: '',
  channel: '', launchType: '非prewarm', customTag: '', model: '', vendor: '', business: '', slowStartup: '排除慢启动',
})
const startupQueryNotice = ref('')
const comparisonRows = ref<string[]>([])
const analyticsChartElement = ref<HTMLDivElement | null>(null)
const analyticsChartLabels = Array.from({ length: 24 }, (_, index) => `${String(index).padStart(2, '0')}:00`)
const memoryPercentiles = ['平均值', 'P50', 'P90', 'P95', 'P99']
const startupPercentiles = ['平均值', 'P50', 'P75', 'P90', 'P95', 'P99']
const startupFilterFields = [
  { key: 'appVersion', label: 'APP版本', options: ['1.8.2', '1.8.1', '1.7.9'], operator: true },
  { key: 'buildNumber', label: '构建号', options: ['2026112701', '2026112402'], operator: true },
  { key: 'buildType', label: '构建类型', options: ['正式版', '测试版'] },
  { key: 'systemVersion', label: '系统版本', options: ['Android 14', 'Android 13', 'iOS 18'], operator: true },
  { key: 'bundleId', label: 'Bundle ID', options: ['com.starsea.game'], operator: true },
  { key: 'sdkVersion', label: 'SDK版本', options: ['4.2.0', '4.1.0'], operator: true },
  { key: 'channel', label: '渠道', options: ['Google Play', 'TapTap', 'App Store'], operator: true },
  { key: 'launchType', label: '启动类型', options: ['prewarm', '非prewarm'] },
  { key: 'customTag', label: '自定义Tag', options: ['冷启动', '慢启动', '首屏超时'], operator: true },
  { key: 'model', label: '机型', options: ['Redmi Note 12', 'Xiaomi 14', 'iPhone 15'], operator: true },
  { key: 'vendor', label: '厂商', options: ['Xiaomi', 'Huawei', 'Apple'], operator: true },
]
const startupBusinessOptions = ['启动 / 场景加载', '登录 / 初始化']
const memoryMetrics = computed(() => memoryView.value === 'foreground'
  ? [
      { label: '平均值', value: '56.14', unit: 'MB' }, { label: 'P50', value: '56.09', unit: 'MB' },
      { label: 'P90', value: '56.09', unit: 'MB' }, { label: 'P95', value: '56.09', unit: 'MB' },
      { label: 'P99', value: '56.09', unit: 'MB' },
    ]
  : [
      { label: '平均值', value: '42.72', unit: 'MB' }, { label: 'P50', value: '42.38', unit: 'MB' },
      { label: 'P90', value: '43.16', unit: 'MB' }, { label: 'P95', value: '43.84', unit: 'MB' },
      { label: 'P99', value: '45.02', unit: 'MB' },
    ])
const chartBars = Array.from({ length: 24 }, (_, index) => 18 + ((index * 17 + 13) % 50))
const chartReportCounts = computed(() => {
  if (kind.value === 'startup' && startupView.value === '默认冷启动') {
    return Array.from({ length: 24 }, (_, index) => index === 18 ? 1 : 0)
  }
  return chartBars
})
const memoryChartValues = computed(() => {
  const base = memoryView.value === 'foreground' ? 56.1 : 42.7
  const variation = [0.02, 0.01, -0.01, 0.03, 0, -0.02, 0.01, 0.04, 0.02, -0.01, 0.03, 0.05,
    0.02, 0, -0.02, 0.01, 0.04, 0.02, 0.01, -0.01, 0.03, 0.04, 0.02, 0.01]
  return variation.map((value, index) => Number((base + value + (selectedMemoryPercentile.value === 'P99' ? 0.6 : 0)).toFixed(2)))
})
const startupChartValues = computed(() => {
  const baselines: Record<string, number[]> = {
    '默认冷启动': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2610, 0, 0, 0, 0, 0],
    冷启动: [1820, 1750, 1910, 1680, 1720, 1860, 1780, 2010, 1830, 1760, 1920, 1850, 1700, 1810, 1880, 1770, 1960, 1820, 1890, 1750, 1810, 1930, 1790, 1840],
    前后台切换: [620, 580, 610, 560, 640, 590, 570, 620, 660, 610, 580, 630, 590, 650, 610, 570, 640, 600, 620, 590, 650, 610, 580, 630],
  }
  const scale: Record<string, number> = { 平均值: 1, P50: 1.04, P75: 1.12, P90: 1.28, P95: 1.42, P99: 1.68 }
  return (baselines[startupView.value] ?? baselines['默认冷启动']!).map((value, index) =>
    value ? Math.round(value * (scale[selectedStartupPercentile.value] ?? 1) + (index % 4) * 7) : 0,
  )
})
let analyticsChart: ECharts | undefined
let analyticsChartModule: Promise<typeof import('echarts')> | undefined
let chartRenderId = 0

async function renderAnalyticsChart(): Promise<void> {
  const element = analyticsChartElement.value
  if (!element || kind.value === 'hangs') return
  const renderId = ++chartRenderId
  const echarts = await (analyticsChartModule ??= import('echarts'))
  if (renderId !== chartRenderId || element !== analyticsChartElement.value || !element.isConnected) return
  if (analyticsChart && analyticsChart.getDom() !== element) {
    analyticsChart.dispose()
    analyticsChart = undefined
  }
  analyticsChart ??= echarts.init(element)
  const memoryMode = kind.value === 'memory'
  const lineValues = memoryMode ? memoryChartValues.value : startupChartValues.value
  const percentile = memoryMode ? selectedMemoryPercentile.value : selectedStartupPercentile.value
  analyticsChart.setOption({
    animationDuration: 220,
    grid: { left: 58, right: 58, top: 34, bottom: 34 },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category', data: analyticsChartLabels, boundaryGap: true,
      axisTick: { show: false }, axisLine: { lineStyle: { color: '#e4e9f0' } },
      axisLabel: { color: '#8793a3', fontSize: 10, interval: 1 },
    },
    yAxis: [
      { type: 'value', name: memoryMode ? '单位（MB）' : '单位（ms）', nameTextStyle: { color: '#98a1ae', fontSize: 11 }, axisLabel: { color: '#98a1ae', fontSize: 10 }, splitLine: { lineStyle: { color: '#e8edf3' } } },
      { type: 'value', name: '上报量', nameTextStyle: { color: '#98a1ae', fontSize: 11 }, axisLabel: { color: '#98a1ae', fontSize: 10 }, splitLine: { show: false } },
    ],
    series: [
      { name: '上报量', type: 'bar', yAxisIndex: 1, data: chartReportCounts.value, barMaxWidth: 30, itemStyle: { color: '#52b3f7' } },
      { name: percentile, type: 'line', yAxisIndex: 0, data: lineValues, smooth: 0.2, showSymbol: true, symbolSize: 5, lineStyle: { width: 2, color: '#f4b43b' }, itemStyle: { color: '#f4b43b' } },
    ],
  } satisfies EChartsOption, true)
}

function addCurrentComparison(): void {
  const summary = kind.value === 'memory' ? `${memoryView.value === 'foreground' ? '前台' : '后台'}内存峰值 · ${selectedMemoryPercentile.value}` : `${startupView.value} · ${selectedStartupPercentile.value}`
  if (!comparisonRows.value.includes(summary)) comparisonRows.value = [...comparisonRows.value, summary]
}

function runStartupQuery(): void {
  startupQueryNotice.value = '已按当前筛选条件更新趋势'
  void renderAnalyticsChart()
}

watch([kind, memoryView, selectedMemoryPercentile, startupView, selectedStartupPercentile], () => {
  void nextTick(renderAnalyticsChart)
})
onMounted(() => { void nextTick(renderAnalyticsChart) })
onBeforeUnmount(() => { analyticsChart?.dispose(); analyticsChart = undefined })
const metric = computed(
  () => config.value.metrics.find((item) => item.label === selectedMetric.value) ?? config.value.metrics[0]!,
)
const trendSeries = computed(() =>
  config.value.series.map((item) => ({ ...item, name: item.name, values: item.values })),
)
</script>

<template>
  <PageContainer :title="config.title" :eyebrow="config.eyebrow" :description="config.description">
    <template v-if="kind === 'hangs'" #actions>
      <span class="demo-data-badge"><i />演示数据</span>
      <ElButton :icon="Refresh" circle aria-label="刷新数据" />
    </template>

    <template v-if="kind === 'memory'">
      <nav class="analysis-mode-tabs analysis-mode-tabs--segmented" aria-label="内存指标类型">
        <button :class="{ 'is-active': memoryView === 'foreground' }" @click="memoryView = 'foreground'">前台内存峰值</button>
        <button :class="{ 'is-active': memoryView === 'background' }" @click="memoryView = 'background'">后台内存峰值</button>
      </nav>

      <section class="analysis-filter-strip" aria-label="内存分析筛选条件">
        <ElSelect v-model="analysisAggregation" aria-label="时间聚合">
          <ElOption v-for="item in ['5分钟聚合', '小时聚合', '天聚合']" :key="item" :label="item" :value="item" />
        </ElSelect>
        <ElDatePicker
          v-model="stabilityDateRange"
          type="datetimerange"
          range-separator="-"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          format="MM/DD HH:mm"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
        <ElSelect v-model="analysisTimeField" aria-label="统计时间字段">
          <ElOption label="上报时间" value="上报时间" />
          <ElOption label="发生时间" value="发生时间" />
        </ElSelect>
        <button class="selected-filter-chip" type="button" @click="version = version === '全部版本' ? '1.8.2' : '全部版本'">
          APP版本 <span>{{ version === '全部版本' ? '×' : version + ' ×' }}</span>
        </button>
        <ElButton plain @click="memoryExtraFieldVisible = !memoryExtraFieldVisible">＋ 添加字段</ElButton>
        <ElSelect v-if="memoryExtraFieldVisible" v-model="memoryExtraSystemVersion" aria-label="系统版本筛选" class="extra-analysis-filter">
          <ElOption v-for="item in ['全部系统版本', 'Android 14', 'Android 13', 'iOS 18']" :key="item" :label="item" :value="item" />
        </ElSelect>
      </section>

      <section class="memory-overview-card">
        <header class="analysis-section-heading">
          <h2>指标概览</h2>
          <button type="button" class="analysis-link" @click="memoryOverviewExpanded = !memoryOverviewExpanded">
            {{ memoryOverviewExpanded ? '收起⌃' : '展开⌄' }}
          </button>
        </header>
        <div v-if="memoryOverviewExpanded" class="memory-stat-grid">
          <div v-for="item in memoryMetrics" :key="item.label" class="memory-stat">
            <span>{{ item.label }}</span>
            <strong>{{ item.value }}<small>{{ item.unit }}</small></strong>
          </div>
        </div>
      </section>

      <section class="analysis-chart-card">
        <header class="analysis-chart-heading">
          <h2>趋势分析</h2>
          <div class="analysis-chart-actions">
            <ElButton plain @click="addCurrentComparison">＋ 加入对比列表</ElButton>
            <ElButton :icon="Download" plain aria-label="导出趋势" />
          </div>
        </header>
        <div class="percentile-switch" role="group" aria-label="选择内存统计分位数">
          <button v-for="item in memoryPercentiles.slice(1)" :key="item" :class="{ 'is-active': selectedMemoryPercentile === item }" @click="selectedMemoryPercentile = item">{{ item }}</button>
        </div>
        <div ref="analyticsChartElement" class="stability-echart" role="img" aria-label="内存峰值趋势和上报量" />
      </section>

      <section class="comparison-list-card">
        <header class="comparison-list-heading">
          <h2>对比列表</h2>
          <div><ElButton plain :disabled="comparisonRows.length === 0" @click="comparisonRows = []">批量删除</ElButton><ElButton plain :disabled="comparisonRows.length < 2">对比查看</ElButton><ElButton :icon="Download" plain aria-label="导出对比列表" /></div>
        </header>
        <div v-if="comparisonRows.length" class="comparison-table">
          <div class="comparison-table-head"><span>序号</span><span>时间范围</span><span>查询条件</span><span>操作</span></div>
          <div v-for="(item, index) in comparisonRows" :key="item" class="comparison-table-row"><span>{{ index + 1 }}</span><span>12/01 00:00 - 12/01 23:59</span><span>{{ item }}</span><button type="button" @click="comparisonRows.splice(index, 1)">删除</button></div>
        </div>
        <ElEmpty v-else description="暂无数据" :image-size="54" />
      </section>
    </template>

    <template v-else-if="kind === 'startup'">
      <nav class="analysis-mode-tabs analysis-mode-tabs--underline" aria-label="启动指标类型">
        <button v-for="item in ['默认冷启动', '冷启动', '前后台切换']" :key="item" :class="{ 'is-active': startupView === item }" @click="startupView = item">{{ item }}</button>
      </nav>
      <section class="startup-filter-card" aria-label="启动分析筛选条件">
        <div v-if="startupFiltersExpanded" class="startup-filter-grid">
          <label class="startup-time-field">
            <span>时间范围</span>
            <div class="startup-time-controls">
              <ElSelect v-model="analysisAggregation" aria-label="时间聚合">
                <ElOption v-for="item in ['5分钟聚合', '小时聚合', '天聚合']" :key="item" :label="item" :value="item" />
              </ElSelect>
              <ElDatePicker v-model="stabilityDateRange" type="datetimerange" range-separator="-" start-placeholder="开始时间" end-placeholder="结束时间" format="MM/DD HH:mm" value-format="YYYY-MM-DD HH:mm:ss" />
              <ElSelect v-model="analysisTimeField" aria-label="统计时间字段"><ElOption label="上报时间" value="上报时间" /><ElOption label="发生时间" value="发生时间" /></ElSelect>
            </div>
          </label>
          <label class="startup-filter-field"><span>慢启动</span><ElSelect v-model="startupFilters.slowStartup"><ElOption label="排除慢启动" value="排除慢启动" /><ElOption label="仅看慢启动" value="仅看慢启动" /><ElOption label="全部" value="全部" /></ElSelect></label>
          <label v-for="field in startupFilterFields" :key="field.key" class="startup-filter-field">
            <span>{{ field.label }}</span>
            <div class="startup-filter-control">
              <ElSelect v-if="field.operator" class="startup-filter-operator" :model-value="startupFilters[field.key + 'Operator'] || (field.key === 'customTag' ? 'OR' : '是')" @update:model-value="startupFilters[field.key + 'Operator'] = $event">
                <ElOption v-for="operator in (field.key === 'customTag' ? ['OR', 'AND'] : ['是', '否'])" :key="operator" :label="operator" :value="operator" />
              </ElSelect>
              <ElSelect v-model="startupFilters[field.key]" clearable placeholder="请选择" :class="{ 'is-full-width': !field.operator }">
                <ElOption v-for="option in field.options" :key="option" :label="option" :value="option" />
              </ElSelect>
            </div>
          </label>
          <label class="startup-business-field"><span>业务下钻</span><div class="startup-filter-control"><ElSelect model-value="包含" class="startup-filter-operator"><ElOption label="包含" value="包含" /><ElOption label="不包含" value="不包含" /></ElSelect><ElSelect v-model="startupFilters.business" clearable placeholder="请选择"><ElOption v-for="option in startupBusinessOptions" :key="option" :label="option" :value="option" /></ElSelect></div></label>
          <div class="startup-edit-field"><ElButton plain>✎ 编辑字段</ElButton></div>
        </div>
        <footer class="startup-filter-footer">
          <span>{{ startupQueryNotice || '时间范围：12/01 00:00 - 12/01 23:59 · 上报时间' }}</span>
          <div><ElButton type="primary" @click="runStartupQuery">查询</ElButton><ElButton link type="primary" @click="startupFiltersExpanded = !startupFiltersExpanded">{{ startupFiltersExpanded ? '收起⌃' : '展开⌄' }}</ElButton></div>
        </footer>
      </section>
      <section class="startup-chart-card">
        <header class="analysis-chart-heading"><h2>趋势分析</h2><div class="analysis-chart-actions"><ElButton plain @click="addCurrentComparison">＋ 加入对比列表</ElButton><ElButton :icon="Download" plain aria-label="导出趋势" /></div></header>
        <div class="percentile-switch" role="group" aria-label="选择启动耗时统计分位数">
          <button v-for="item in startupPercentiles" :key="item" :class="{ 'is-active': selectedStartupPercentile === item }" @click="selectedStartupPercentile = item">{{ item }}</button>
        </div>
        <div ref="analyticsChartElement" class="stability-echart stability-echart--startup" role="img" aria-label="启动耗时趋势和上报量" />
      </section>
      <section class="comparison-list-card">
        <header class="comparison-list-heading"><h2>对比列表</h2><div><ElButton plain :disabled="comparisonRows.length === 0" @click="comparisonRows = []">批量删除</ElButton><ElButton plain :disabled="comparisonRows.length < 2">对比查看</ElButton><ElButton :icon="Download" plain aria-label="导出对比列表" /></div></header>
        <div v-if="comparisonRows.length" class="comparison-table">
          <div class="comparison-table-head"><span>序号</span><span>时间范围</span><span>查询条件</span><span>操作</span></div>
          <div v-for="(item, index) in comparisonRows" :key="item" class="comparison-table-row"><span>{{ index + 1 }}</span><span>12/01 00:00 - 12/01 23:59</span><span>{{ item }}</span><button type="button" @click="comparisonRows.splice(index, 1)">删除</button></div>
        </div>
        <ElEmpty v-else description="暂无数据" :image-size="54" />
      </section>
    </template>

    <template v-else>
    <section class="stability-filter-bar" aria-label="分析筛选条件">
      <label
        ><span>统计周期</span
        ><ElSelect v-model="period"
          ><ElOption
            v-for="item in ['近 24 小时', '近 7 天', '近 14 天', '近 30 天']"
            :key="item"
            :label="item"
            :value="item" /></ElSelect
      ></label>
      <label
        ><span>渠道</span
        ><ElSelect v-model="channel"
          ><ElOption
            v-for="item in ['全部渠道', 'Google Play', 'TapTap', '官方服', 'App Store']"
            :key="item"
            :label="item"
            :value="item" /></ElSelect
      ></label>
      <label
        ><span>平台</span
        ><ElSelect v-model="platform"
          ><ElOption v-for="item in ['全部平台', 'Android', 'iOS']" :key="item" :label="item" :value="item" /></ElSelect
      ></label>
      <label
        ><span>App 版本</span
        ><ElSelect v-model="version"
          ><ElOption
            v-for="item in ['全部版本', '1.8.2', '1.8.1', '1.7.9']"
            :key="item"
            :label="item"
            :value="item" /></ElSelect
      ></label>
      <div class="filter-bar-actions"><span>最近更新 09:42</span><ElButton :icon="Download" plain>导出</ElButton></div>
    </section>

    <section class="metric-grid" aria-label="核心指标">
      <button
        v-for="item in config.metrics"
        :key="item.label"
        type="button"
        class="metric-card"
        :class="{ 'is-selected': metric.label === item.label }"
        @click="selectedMetric = item.label"
      >
        <span>{{ item.label }} <i class="metric-help">?</i></span>
        <strong>{{ item.value }}</strong>
        <small :class="`metric-change--${item.tone}`">{{ item.change }} <em>较上一周期</em></small>
      </button>
    </section>

    <section class="panel trend-panel">
      <PanelHeader
        :title="`${config.title.replace('分析', '')}趋势`"
        description="查看指标随时间变化，并对比核心趋势。"
        padding="17px"
      >
        <template #actions
          ><span class="active-metric-label">{{ metric.label }} · {{ config.unit }}</span></template
        >
      </PanelHeader>
      <div class="chart-toolbar">
        <div class="chart-legend">
          <span v-for="item in config.series" :key="item.name"
            ><i :style="{ background: item.color }" />{{ item.name }}</span
          >
        </div>
        <ElSelect v-model="period" class="chart-period-select"
          ><ElOption v-for="item in ['近 7 天', '近 14 天', '近 30 天']" :key="item" :label="item" :value="item"
        /></ElSelect>
      </div>
      <div class="chart-container">
        <InsightTrendChart
          :series="trendSeries"
          :labels="config.chartLabels"
          :height="260"
          dense-labels
          show-single-legend
        />
      </div>
    </section>

    <section class="rank-grid" aria-label="问题分布排行">
      <article v-for="rank in config.ranks" :key="rank.title" class="panel rank-panel">
        <PanelHeader :title="rank.title" padding="15px"
          ><template #actions><button class="more-link" type="button">查看全部 ›</button></template></PanelHeader
        >
        <div class="rank-list">
          <div v-for="(row, index) in rank.rows" :key="row.name" class="rank-row">
            <span class="rank-index" :class="{ 'is-top': index < 3 }">{{ index + 1 }}</span
            ><strong>{{ row.name }}</strong>
            <div class="rank-bar"><i :style="{ width: `${row.width}%` }" /></div>
            <b>{{ row.value }}</b
            ><small>{{ row.share }}</small>
          </div>
        </div>
      </article>
    </section>

    <section class="panel problem-panel">
      <PanelHeader title="高影响问题" description="按影响设备数排序，优先跟进影响范围大的问题。" padding="17px">
        <template #actions>
          <ElButton v-if="kind === 'hangs'" plain @click="router.push('/hangs/issues')">查看问题列表</ElButton>
        </template>
      </PanelHeader>
      <div class="problem-table-wrap">
        <table class="problem-table">
          <thead>
            <tr>
              <th>问题 / 场景</th>
              <th>App 版本</th>
              <th>影响设备</th>
              <th>发生次数</th>
              <th>优先级</th>
              <th>负责人</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="problem in config.problems" :key="problem.title">
              <td>
                <strong>{{ problem.title }}</strong
                ><small>{{ problem.detail }}</small>
              </td>
              <td>
                <span class="version-tag">{{ problem.version }}</span>
              </td>
              <td>{{ problem.devices.toLocaleString() }}</td>
              <td>{{ problem.reports.toLocaleString() }}</td>
              <td>
                <span
                  class="severity-tag"
                  :class="problem.severity === '高' ? 'severity-tag--high' : 'severity-tag--medium'"
                  >{{ problem.severity }}</span
                >
              </td>
              <td>
                <span class="owner-tag" :class="{ 'owner-tag--empty': problem.owner === '未分配' }">{{
                  problem.owner
                }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    </template>
  </PageContainer>
</template>

<style scoped lang="scss">
.demo-data-badge {
  display: inline-flex;
  align-items: center;
  color: #74839a;
  font-size: 11px;
  gap: 6px;
}

.demo-data-badge i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #45ad7d;
}

.stability-filter-bar {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  margin-bottom: 13px;
  padding: 11px 13px;
  border: 1px solid #e3e9f1;
  border-radius: 6px;
  background: #fff;
  gap: 10px;
}

.stability-filter-bar label {
  display: grid;
  min-width: 145px;
  gap: 5px;
}

.stability-filter-bar label span {
  color: #607189;
  font-size: 10px;
  font-weight: 600;
}

.stability-filter-bar :deep(.el-select__wrapper) {
  min-height: 33px;
  background: #f4f7fb;
  box-shadow: none;
}

.filter-bar-actions {
  display: flex;
  align-items: center;
  margin-left: auto;
  color: #8995a5;
  font-size: 10px;
  gap: 8px;
}

.metric-grid {
  display: grid;
  margin-bottom: 13px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.metric-card {
  display: grid;
  min-height: 103px;
  padding: 14px 16px;
  border: 1px solid #e2eaf4;
  border-radius: 6px;
  text-align: left;
  background: #fff;
  cursor: pointer;
  gap: 4px;
  transition:
    border-color 0.15s,
    background 0.15s;
}

.metric-card:hover,
.metric-card.is-selected {
  border-color: #72a5f1;
  background: #f6f9ff;
}

.metric-card > span {
  color: #576a85;
  font-size: 11px;
}

.metric-help {
  display: inline-grid;
  width: 13px;
  height: 13px;
  place-items: center;
  border: 1px solid #9aa8ba;
  border-radius: 50%;
  font-size: 9px;
  font-style: normal;
}

.metric-card strong {
  color: #263953;
  font-size: 23px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.metric-card small {
  color: #75849a;
  font-size: 10px;
}

.metric-card small em {
  margin-left: 3px;
  color: #9aa5b4;
  font-size: 9px;
  font-style: normal;
}

.metric-change--good {
  color: #16956b !important;
}

.metric-change--bad {
  color: #dd565e !important;
}

.metric-change--neutral {
  color: #75849a !important;
}

.panel {
  border: 1px solid #e3e9f1;
  border-radius: 7px;
  background: #fff;
}

.trend-panel {
  margin-bottom: 13px;
}

.active-metric-label {
  color: #566c89;
  font-size: 10px;
}

.chart-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 17px 5px;
}

.chart-legend {
  display: flex;
  color: #64758d;
  font-size: 10px;
  gap: 14px;
}

.chart-legend span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.chart-legend i {
  width: 13px;
  height: 3px;
  border-radius: 3px;
}

.chart-period-select {
  width: 116px;
}

.chart-period-select :deep(.el-select__wrapper) {
  min-height: 30px;
  box-shadow: none;
  background: #f4f7fb;
}

.chart-container {
  padding: 3px 20px 13px;
}

.chart-container :deep(.chart-legend) {
  display: none;
}

.chart-container :deep(.chart-gridline) {
  stroke: #e7edf5;
}

.chart-container :deep(.chart-axis-labels) {
  color: #8795a8;
  font-size: 9px;
}

.rank-grid {
  display: grid;
  margin-bottom: 13px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 11px;
}

.rank-panel {
  min-width: 0;
}

.more-link {
  padding: 0;
  border: 0;
  color: #397bd3;
  font-size: 10px;
  background: transparent;
  cursor: pointer;
}

.rank-list {
  padding: 0 14px 12px;
}

.rank-row {
  display: grid;
  align-items: center;
  min-height: 31px;
  border-top: 1px solid #eff2f6;
  grid-template-columns: 18px minmax(78px, 1fr) minmax(50px, 0.8fr) 54px 42px;
  gap: 7px;
}

.rank-index {
  display: grid;
  width: 16px;
  height: 16px;
  place-items: center;
  border-radius: 3px;
  color: #738197;
  font-size: 9px;
  background: #f1f4f8;
}

.rank-index.is-top {
  color: #fff;
  background: #4f86d9;
}

.rank-row > strong {
  overflow: hidden;
  color: #465a75;
  font-size: 10px;
  font-weight: 550;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-bar {
  overflow: hidden;
  height: 6px;
  border-radius: 5px;
  background: #edf2f8;
}

.rank-bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #69a7eb;
}

.rank-row > b {
  color: #435771;
  font-size: 10px;
  font-weight: 600;
  text-align: right;
}

.rank-row > small {
  color: #8693a6;
  font-size: 9px;
  text-align: right;
}

.problem-panel {
  overflow: hidden;
}

.problem-table-wrap {
  overflow-x: auto;
}

.problem-table {
  width: 100%;
  min-width: 820px;
  border-collapse: collapse;
}

.problem-table th {
  padding: 10px 13px;
  color: #687890;
  font-size: 10px;
  font-weight: 600;
  text-align: left;
  background: #f5f8fc;
}

.problem-table td {
  padding: 11px 13px;
  border-top: 1px solid #edf1f6;
  color: #52647c;
  font-size: 10px;
}

.problem-table td:first-child {
  min-width: 360px;
}

.problem-table td strong,
.problem-table td small {
  display: block;
}

.problem-table td strong {
  color: #344861;
  font-size: 11px;
  font-weight: 600;
}

.problem-table td small {
  margin-top: 4px;
  color: #8a97a9;
  font-size: 9px;
}

.version-tag,
.severity-tag,
.owner-tag {
  display: inline-flex;
  align-items: center;
  min-height: 21px;
  padding: 3px 7px;
  border-radius: 4px;
  font-size: 9px;
  font-weight: 600;
}

.version-tag {
  color: #4b6f9c;
  background: #eff5fc;
}

.severity-tag--high {
  color: #c94c56;
  background: #fff0f1;
}

.severity-tag--medium {
  color: #a27331;
  background: #fff6e8;
}

.owner-tag {
  color: #4f6380;
  background: #f1f5fa;
}

.owner-tag--empty {
  color: #a1722e;
  background: #fff6e8;
}

@media (width <= 1100px) {
  .rank-grid {
    grid-template-columns: 1fr;
  }

  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (width <= 640px) {
  .stability-filter-bar label {
    min-width: calc(50% - 6px);
    flex: 1 1 calc(50% - 6px);
  }

  .filter-bar-actions {
    width: 100%;
    justify-content: space-between;
    margin-left: 0;
  }

  .metric-grid {
    grid-template-columns: 1fr 1fr;
    gap: 7px;
  }

  .metric-card {
    min-height: 94px;
    padding: 11px;
  }

  .metric-card strong {
    font-size: 20px;
  }

  .chart-toolbar {
    gap: 10px;
  }

  .chart-legend {
    flex-wrap: wrap;
    gap: 8px;
  }

  .chart-container {
    padding-right: 10px;
    padding-left: 10px;
  }
}

.analysis-mode-tabs {
  display: flex;
  align-items: center;
  margin: 0 0 16px;
}

.analysis-mode-tabs button {
  border: 0;
  color: #35445a;
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 14px;
}

.analysis-mode-tabs--segmented {
  gap: 2px;
}

.analysis-mode-tabs--segmented button {
  min-height: 42px;
  padding: 0 20px;
  background: #fff;
}

.analysis-mode-tabs--segmented button:first-child {
  border-radius: 5px 0 0 5px;
}

.analysis-mode-tabs--segmented button:last-child {
  border-radius: 0 5px 5px 0;
}

.analysis-mode-tabs--segmented button.is-active {
  color: #fff;
  background: #1769ff;
  font-weight: 650;
}

.analysis-mode-tabs--underline {
  min-height: 45px;
  border-bottom: 1px solid #e7ebf1;
  gap: 30px;
}

.analysis-mode-tabs--underline button {
  position: relative;
  align-self: stretch;
  padding: 0 2px;
  color: #606c7e;
}

.analysis-mode-tabs--underline button.is-active {
  color: #1769ff;
  font-weight: 650;
}

.analysis-mode-tabs--underline button.is-active::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  background: #1769ff;
  content: '';
}

.analysis-filter-strip,
.startup-filter-card,
.memory-overview-card,
.analysis-chart-card,
.comparison-list-card {
  margin-bottom: 14px;
  border: 1px solid #e5eaf1;
  border-radius: 6px;
  background: #fff;
}

.analysis-filter-strip {
  display: flex;
  align-items: center;
  min-height: 72px;
  padding: 14px 18px;
  gap: 10px;
}

.analysis-filter-strip > .el-select {
  width: 142px;
  flex: 0 0 auto;
}

.analysis-filter-strip > .el-date-editor {
  width: 330px;
  flex: 0 0 auto;
}

.analysis-filter-strip :deep(.el-select__wrapper),
.analysis-filter-strip :deep(.el-input__wrapper) {
  min-height: 36px;
  border-radius: 4px;
  background: #eef2f8;
  box-shadow: none;
}

.selected-filter-chip {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 0 11px;
  border: 0;
  border-radius: 4px;
  color: #526177;
  background: #eef2f8;
  cursor: pointer;
  gap: 12px;
  white-space: nowrap;
}

.selected-filter-chip span {
  color: #8995a5;
}

.extra-analysis-filter {
  width: 165px;
}

.memory-overview-card,
.analysis-chart-card,
.startup-chart-card,
.comparison-list-card {
  padding: 17px 18px;
}

.analysis-section-heading,
.analysis-chart-heading,
.comparison-list-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.analysis-section-heading h2,
.analysis-chart-heading h2,
.comparison-list-heading h2 {
  margin: 0;
  color: #27364a;
  font-size: 15px;
  font-weight: 650;
}

.analysis-link {
  padding: 4px 0;
  border: 0;
  color: #1769ff;
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
}

.memory-stat-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(120px, 1fr));
  margin-top: 23px;
}

.memory-stat {
  display: grid;
  align-content: start;
  gap: 10px;
}

.memory-stat > span {
  color: #53637a;
  font-size: 13px;
  font-weight: 600;
}

.memory-stat strong {
  color: #1769ff;
  font-size: 24px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.memory-stat small {
  margin-left: 4px;
  font-size: 12px;
}

.analysis-chart-card,
.startup-chart-card {
  position: relative;
  min-height: 410px;
}

.analysis-chart-actions,
.comparison-list-heading > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

.percentile-switch {
  display: flex;
  justify-content: flex-end;
  margin: 15px 0 0;
}

.percentile-switch button {
  min-width: 48px;
  min-height: 31px;
  padding: 0 10px;
  border: 0;
  color: #5c6b7e;
  background: #eef1f6;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
}

.percentile-switch button:first-child {
  border-radius: 5px 0 0 5px;
}

.percentile-switch button:last-child {
  border-radius: 0 5px 5px 0;
}

.percentile-switch button.is-active {
  color: #1769ff;
  background: #fff;
  box-shadow: 0 1px 4px rgb(31 52 78 / 15%);
}

.stability-echart {
  width: 100%;
  height: 320px;
  margin-top: 8px;
}

.stability-echart--startup {
  height: 375px;
}

.comparison-list-card :deep(.el-empty) {
  padding: 24px 0 12px;
}

.comparison-table {
  margin-top: 16px;
  border: 1px solid #edf0f4;
}

.comparison-table-head,
.comparison-table-row {
  display: grid;
  align-items: center;
  padding: 11px 12px;
  grid-template-columns: 72px 240px minmax(0, 1fr) 80px;
  gap: 12px;
  font-size: 12px;
}

.comparison-table-head {
  color: #56657a;
  background: #f6f7f9;
  font-weight: 600;
}

.comparison-table-row {
  border-top: 1px solid #edf0f4;
  color: #53637a;
}

.comparison-table-row button {
  border: 0;
  color: #1769ff;
  background: transparent;
  cursor: pointer;
}

.startup-filter-card {
  padding: 17px 18px 0;
}

.startup-filter-grid {
  display: grid;
  align-items: end;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 15px 16px;
}

.startup-time-field,
.startup-filter-field,
.startup-business-field {
  display: grid;
  min-width: 0;
  align-content: start;
  gap: 6px;
}

.startup-time-field {
  grid-column: span 3;
}

.startup-time-field > span,
.startup-filter-field > span,
.startup-business-field > span {
  overflow: hidden;
  color: #53637a;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.startup-time-controls,
.startup-filter-control {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 6px;
}

.startup-time-controls > .el-select:first-child {
  width: 120px;
  flex: 0 0 120px;
}

.startup-time-controls > .el-date-editor {
  min-width: 180px;
  flex: 1 1 auto;
}

.startup-time-controls > .el-select:last-child {
  width: 112px;
  flex: 0 0 112px;
}

.startup-filter-control > .el-select {
  min-width: 0;
  flex: 1 1 auto;
}

.startup-filter-control > .startup-filter-operator {
  width: 70px;
  flex: 0 0 70px;
}

.startup-filter-control > .el-select.is-full-width {
  width: 100%;
}

.startup-filter-field :deep(.el-select__wrapper),
.startup-time-field :deep(.el-select__wrapper),
.startup-time-field :deep(.el-input__wrapper),
.startup-business-field :deep(.el-select__wrapper) {
  min-height: 36px;
  border-radius: 4px;
  background: #eef2f8;
  box-shadow: none;
}

.startup-business-field {
  grid-column: span 2;
}

.startup-edit-field {
  display: flex;
  align-items: end;
}

.startup-filter-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 57px;
  margin-top: 15px;
  border-top: 1px solid #edf1f6;
  color: #7e8b9d;
  font-size: 12px;
  gap: 12px;
}

.startup-filter-footer > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (width <= 1100px) {
  .startup-filter-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .startup-time-field {
    grid-column: span 3;
  }

  .memory-stat-grid {
    grid-template-columns: repeat(5, minmax(90px, 1fr));
  }
}

@media (width <= 640px) {
  .analysis-filter-strip {
    align-items: stretch;
    flex-wrap: wrap;
  }

  .analysis-filter-strip > .el-select,
  .analysis-filter-strip > .el-date-editor,
  .extra-analysis-filter {
    width: 100%;
    flex: 1 1 100%;
  }

  .memory-stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px 12px;
  }

  .analysis-chart-heading,
  .comparison-list-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .analysis-chart-actions,
  .comparison-list-heading > div {
    max-width: 100%;
    flex-wrap: wrap;
  }

  .startup-filter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .startup-time-field {
    grid-column: span 2;
  }

  .startup-time-controls {
    flex-wrap: wrap;
  }

  .startup-time-controls > .el-date-editor {
    min-width: 100%;
    flex: 1 1 100%;
  }

  .startup-business-field {
    grid-column: span 2;
  }

  .startup-filter-footer {
    align-items: flex-start;
    flex-direction: column;
    padding: 10px 0;
  }

  .comparison-table-head,
  .comparison-table-row {
    grid-template-columns: 36px minmax(130px, 1fr) minmax(120px, 1fr) 48px;
    gap: 6px;
  }
}
</style>
