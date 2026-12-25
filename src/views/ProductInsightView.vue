<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowDown, Calendar, DataLine, Filter, Refresh, Search, Warning } from '@element-plus/icons-vue'
import PageContainer from '@/components/page/PageContainer.vue'
import PanelHeader from '@/components/page/PanelHeader.vue'
import InsightTrendChart from '@/components/insights/InsightTrendChart.vue'
import { connectedProducts as productOptions, type ProductOption } from '@/mocks/product-catalog'

type ModuleKey = 'timeline' | 'events' | 'metrics' | 'crash' | 'anr'
type DashboardFilterTarget = 'operations' | 'metrics' | 'stability'
type MetricBreakdownDimension = 'platform' | 'country' | 'channel'
type DashboardFilterDraft = {
  channel: string[]
  country: string[]
  selected: string[]
  groupBy: string
  platform: string[]
  version: string
  granularity: string
}
type EventItem = {
  id: string
  title: string
  kind: 'campaign' | 'version' | 'ads' | 'growth' | 'experiment' | 'stability' | 'crash' | 'anr'
  start: number
  end: number
  note: string
  owner: string
  watchDepartments: string[]
  impact: string
  impactVersion: string
  countries?: string[]
  markerLabel?: string
}
type ReleaseWorkItem = {
  title: string
  type: '需求' | '缺陷'
  owner: string
  startDate: string
  endDate: string
  startLabel: string
  endLabel: string
}
type AttributionTableRow = EventItem & {
  category: string
  source: string
  eventDate: string
  eventEndDate: string
  syncStatus: string
  impactProduct: string
  releaseWorkItem?: ReleaseWorkItem
  releaseWorkItemCount?: number
  releaseEventTitle?: string
}
type Issue = {
  id: number
  ticketId: string
  type: '崩溃' | 'ANR'
  title: string
  source: 'Bugly SDK' | 'Firebase' | 'Google Play'
  version: string
  platform: 'Android' | 'iOS'
  reports: number
  devices: number
  impactShare: string
  change: string
  severity: '高' | '中' | '低'
  status: '待指派' | '处理中' | '待验证' | '已解决'
  owner: string
  updatedAt: string
  stack: string
}
type StabilityMetricCard = {
  label: string
  value: string
  change: string
  tone: 'good' | 'bad' | 'neutral'
}
type RankingItem = { name: string; value: number; rate: string }
type StabilityRanking = { title: string; unit: string; items: RankingItem[] }
type CoreMetricDefinition = {
  name: string
  category: string
  unit: string
  source: string
}

const route = useRoute()

const activeModule = computed<ModuleKey>(() => {
  if (route.path.startsWith('/crashes')) return 'crash'
  if (route.path.startsWith('/anr')) return 'anr'
  if (route.path === '/attribution/events') return 'events'
  if (route.path === '/attribution/metrics') return 'metrics'
  return 'timeline'
})
const pageInfo = computed(() => {
  if (activeModule.value === 'events') {
    return { title: '事件列表', eyebrow: 'OPERATIONS EVENTS', description: '逐条查看运营、投放、版本发布和实验事件，包含事件描述、负责人及关注部门。' }
  }
  if (activeModule.value === 'metrics') {
    return { title: '核心指标', eyebrow: 'PRODUCT METRICS', description: '按日期记录核心指标数据，归因看板将基于这些每日记录生成指标趋势。' }
  }
  if (activeModule.value === 'crash') {
    return {
      title: '崩溃',
      eyebrow: 'CRASH OVERVIEW',
      description: '查看崩溃率、影响设备、版本与机型排行，并将高影响问题指派给负责人。',
    }
  }
  if (activeModule.value === 'anr') {
    return {
      title: 'ANR',
      eyebrow: 'ANR OVERVIEW',
      description: '查看 ANR 率、影响设备、版本与机型排行，并跟进主线程卡顿问题的处理进度。',
    }
  }
  return {
    title: '运营归因',
    eyebrow: 'OPERATIONS ATTRIBUTION',
    description: '将运营活动、版本发布和产品指标放在统一时间轴上，识别动作与数据变化的关联。',
  }
})
const requestedProduct =
  typeof route.query.product === 'string'
    ? productOptions.find((product) => product.code === route.query.product)
    : undefined
const activeProduct = ref(requestedProduct?.name ?? productOptions[0].name)
const activeProductInfo = computed(
  () => productOptions.find((product) => product.name === activeProduct.value) ?? productOptions[0],
)
const productContextChannel = computed(() => {
  const selectedChannel =
    activeChannel.value === '全部渠道' ? activeProductInfo.value.channels[0] ?? '' : activeChannel.value
  return selectedChannel.split('·').at(-1)?.trim() ?? selectedChannel
})
const productPickerOpen = ref(false)
const productSearch = ref('')
const productTypeFilter = ref('全部类型')
const productPlatformFilter = ref('全部平台')
const productTypeOptions = computed(() => ['全部类型', ...new Set(productOptions.map((product) => product.type))])
const productPlatformOptions = ['全部平台', 'Android', 'iOS']
const filteredProducts = computed(() => {
  const keyword = productSearch.value.trim().toLocaleLowerCase()
  return productOptions.filter((product) => {
    const searchableText = [product.name, product.code, product.category, product.type].join(' ').toLocaleLowerCase()
    const matchesSearch = !keyword || searchableText.includes(keyword)
    const matchesType = productTypeFilter.value === '全部类型' || product.type === productTypeFilter.value
    const matchesPlatform =
      productPlatformFilter.value === '全部平台' || product.platforms.includes(productPlatformFilter.value)
    return matchesSearch && matchesType && matchesPlatform
  })
})
const defaultChannel = productOptions[0]?.channels[0] ?? '全部渠道'
const activeChannel = ref(defaultChannel)
const channelOptions = computed(() => ['全部渠道', ...activeProductInfo.value.channels])
const countryOptions = ['全部国家/地区', '中国大陆', '美国', '日本', '韩国', '中国台湾', '中国香港', '新加坡', '泰国', '越南', '印度尼西亚', '菲律宾']
const metricOptions = ['日活跃用户', '流水收入', '新增安装', '付费率']
const metricBreakdownDimensionOptions: { value: MetricBreakdownDimension; label: string }[] = [
  { value: 'platform', label: '平台' },
  { value: 'country', label: '地区' },
  { value: 'channel', label: '渠道' },
]
const defaultCorePlatform = productOptions[0]?.platforms[0] ?? '全部平台'
const dashboardStartDate = ref('2026-11-13')
const dashboardEndDate = ref('2026-11-26')
const dashboardDateDraftStart = ref(dashboardStartDate.value)
const dashboardDateDraftEnd = ref(dashboardEndDate.value)
const operationsRange = computed({
  get: () => {
    const count = daysBetween(dashboardStartDate.value, dashboardEndDate.value) + 1
    return [7, 14, 30].includes(count) ? `近 ${count} 天` : `${formatDateShort(dashboardStartDate.value)} – ${formatDateShort(dashboardEndDate.value)}`
  },
  set: (range: string) => {
    const count = rangeLength(range)
    const end = parseLocalDate(dashboardEndDate.value)
    end.setDate(end.getDate() - count + 1)
    dashboardStartDate.value = formatDateInput(end)
    dashboardDateDraftStart.value = dashboardStartDate.value
  },
})
const operationsChannel = ref<string[]>([defaultChannel])
const operationsCountry = ref<string[]>([])
const operationsEventTypes = ref(['campaign', 'version', 'growth', 'ads', 'experiment'])
const coreRange = operationsRange
const corePlatform = ref<string[]>([defaultCorePlatform])
const coreChannel = ref<string[]>([defaultChannel])
const coreCountry = ref<string[]>([])
const coreGroupBy = ref('按日期')
const activeMetrics = ref<string[]>([...metricOptions])
const activeMetricBreakdownDimensions = ref<MetricBreakdownDimension[]>(['country'])
const stabilityDashboardRange = operationsRange
const stabilityDashboardChannel = ref<string[]>([defaultChannel])
const stabilityDashboardPlatform = ref<string[]>([])
const stabilityDashboardVersion = ref('全部版本')
const stabilityDashboardMetrics = ref(['崩溃率', 'ANR 率'])
const stabilityDashboardGranularity = ref('按天')
const dashboardFilterOpen = ref(false)
const dashboardFilterTarget = ref<DashboardFilterTarget>('operations')
const dashboardFilterDraft = ref<DashboardFilterDraft>({
  channel: [defaultChannel],
  country: [],
  selected: [],
  groupBy: '按日期',
  platform: [],
  version: '全部版本',
  granularity: '按天',
})
const dashboardFilterChannelOptions = computed(() => {
  const platform = ['metrics', 'stability'].includes(dashboardFilterTarget.value)
    ? dashboardFilterDraft.value.platform
    : []
  const channels = activeProductInfo.value.channels.filter(
    (channel) => !platform.length || platform.some((item) => channel.startsWith(`${item} · `)),
  )
  return channels
})
const activeSource = ref('全部来源')
const activeVersion = ref('全部版本')
const activePlatform = ref('全部平台')
const activeIssueStatus = ref('全部状态')
const issueSearch = ref('')
const ownerOptions = ['陈宇', '周洋', '林溪', '赵可']
const selectedStabilityMetric = ref('设备崩溃率')
const stabilityInterval = ref('5 分钟聚合')
const stabilityPeriod = ref('最近 24 小时')
const stabilityTimeField = ref('上报时间')
const comparePreviousDay = ref(true)
const comparePreviousWeek = ref(false)
const stabilityChartMode = ref('百分比')
const stabilityGroup = ref('不分组')
const selectedIssue = ref<Issue | null>(null)
const issueDrawer = ref(false)
const crashMetricCards: StabilityMetricCard[] = [
  { label: '设备崩溃率', value: '50.00%', change: '↓ 0.0000%', tone: 'good' },
  { label: '次数崩溃率', value: '14.28%', change: '↓ 0.0558%', tone: 'good' },
  { label: '崩溃发生次数', value: '1,535', change: '↓ 0.0651%', tone: 'good' },
  { label: '影响设备数', value: '1,284', change: '↓ 0.0000%', tone: 'good' },
  { label: '启动次数', value: '1.08 万', change: '↓ 0.0093%', tone: 'good' },
  { label: '联网设备数', value: '2,846', change: '↓ 0.0000%', tone: 'good' },
  { label: '设备平均崩溃率', value: '0.18%', change: '↓ 0.0651%', tone: 'good' },
  { label: '崩溃会话数', value: '368', change: '0.0000%', tone: 'neutral' },
  { label: '会话总数', value: '5.2 万', change: '0.0000%', tone: 'neutral' },
  { label: '会话崩溃率', value: '0.71%', change: '↑ 0.0310%', tone: 'bad' },
]
const anrMetricCards: StabilityMetricCard[] = [
  { label: '无 ANR 用户率', value: '99.91%', change: '↓ 0.0100%', tone: 'bad' },
  { label: 'ANR 率', value: '0.09%', change: '↑ 0.0058%', tone: 'bad' },
  { label: 'ANR 发生次数', value: '420', change: '↑ 0.0651%', tone: 'bad' },
  { label: '影响设备数', value: '328', change: '↑ 0.0120%', tone: 'bad' },
  { label: '启动次数', value: '1.08 万', change: '↓ 0.0093%', tone: 'good' },
  { label: '联网设备数', value: '2,846', change: '↓ 0.0000%', tone: 'good' },
  { label: '设备平均 ANR 率', value: '0.08%', change: '↑ 0.0041%', tone: 'bad' },
  { label: 'ANR 会话数', value: '112', change: '↑ 0.0200%', tone: 'bad' },
  { label: '会话总数', value: '5.2 万', change: '0.0000%', tone: 'neutral' },
  { label: '会话 ANR 率', value: '0.22%', change: '↑ 0.0180%', tone: 'bad' },
]
const stabilityMetricCards = computed(() => (activeModule.value === 'anr' ? anrMetricCards : crashMetricCards))
const selectedMetricCard = computed(
  () =>
    stabilityMetricCards.value.find((metric) => metric.label === selectedStabilityMetric.value) ??
    stabilityMetricCards.value[0]!,
)

const metricData: Record<string, number[]> = {
  日活跃用户: [31000, 31500, 32000, 32500, 33000, 34000, 33500, 35000, 36000, 35500, 37000, 38000, 39000, 40000, 40500, 41000, 42000, 44000, 43000, 46000, 47000, 49000, 48000, 52000, 53000, 54000, 51000, 56000, 56173, 61000],
  流水收入: [61000, 62000, 63000, 65000, 66000, 67000, 69000, 70000, 72000, 74000, 76000, 77000, 78000, 79000, 79500, 79800, 80000, 84000, 82000, 90000, 91000, 94000, 92000, 100000, 104000, 109000, 113000, 114000, 113700, 128000],
  新增安装: [2100, 2200, 2150, 2300, 2250, 2400, 2350, 2500, 2600, 2550, 2700, 2800, 2900, 3000, 3100, 3150, 3200, 3300, 3500, 3400, 3600, 3900, 3800, 4100, 4300, 4400, 4500, 4700, 4653, 5500],
  付费率: [4.6, 4.7, 4.6, 4.8, 4.8, 4.9, 4.7, 4.8, 4.9, 4.9, 5.0, 4.9, 5.0, 5.1, 5.0, 5.0, 5.0, 5.1, 5.0, 5.2, 5.3, 5.2, 5.4, 5.5, 5.4, 5.6, 5.7, 5.8, 5.6, 6.0],
}
const metricPalette: Record<string, string> = {
  日活跃用户: '#5b5ce2',
  流水收入: '#e7a04d',
  新增安装: '#3ca778',
  付费率: '#e76570',
}
const metricCountryOptions = countryOptions.filter((country) => country !== countryOptions[0])
const metricCountryColors = [
  '#5b5ce2',
  '#e76570',
  '#39a779',
  '#e7a04d',
  '#329db0',
  '#8966c7',
  '#d874a9',
  '#718096',
  '#b28a42',
  '#5683c7',
  '#8b9c45',
]
const metricCountryShares = [0.22, 0.22, 0.18, 0.12, 0.08, 0.04, 0.04, 0.03, 0.03, 0.02, 0.02]
const eventTypeFilterOptions = [
  { label: '游戏内活动', value: 'campaign' },
  { label: '版本与 SDK', value: 'version' },
  { label: '买量投放', value: 'growth' },
  { label: '变现配置', value: 'ads' },
  { label: '实验与策略', value: 'experiment' },
]
const stabilityDashboardMetricOptions = ['崩溃率', 'ANR 率']
const dashboardRangeOptions = ['近 7 天', '近 14 天', '近 30 天']
const eventSearch = ref('')
const eventKindFilter = ref('全部类型')
const eventSourceFilter = ref('全部来源')
const metricSearch = ref('')
const metricCategoryFilter = ref('全部分类')
const releaseDrawer = ref(false)
const selectedRelease = {
  version: '1.8.2',
  cycleStart: '11/10',
  releasedAt: '2026-11-18',
  platform: 'Android',
  environment: '正式服',
  sourceProject: 'Goods Match（测试期）_Google',
  workItems: [
    { type: '需求', title: '【飞书项目】Goods Match（测试期）_Google_局内特效优化', owner: '陈宇', startDate: '11/10', endDate: '11/15', startLabel: '开始', endLabel: '完成' },
    { type: '需求', title: '【飞书项目】Goods Match_Google_每日登录任务', owner: '林溪', startDate: '11/11', endDate: '11/16', startLabel: '开始', endLabel: '完成' },
    { type: '需求', title: '【飞书项目】Goods Match（测试期）_Google_结算拼图', owner: '梁雪', startDate: '11/12', endDate: '11/17', startLabel: '开始', endLabel: '完成' },
    { type: '需求', title: '【飞书项目】Goods Match（测试期）_Google_新增/优化关卡', owner: '赵可', startDate: '11/12', endDate: '11/18', startLabel: '开始', endLabel: '完成' },
    { type: '需求', title: '【飞书项目】Goods Match（测试期）_Google_星星收集说明弹窗', owner: '林溪', startDate: '11/14', endDate: '11/18', startLabel: '开始', endLabel: '完成' },
    { type: '缺陷', title: '【飞书项目】【每日任务】全部任务完成后，倒计时未消失', owner: '林溪', startDate: '11/16', endDate: '11/17', startLabel: '发现', endLabel: '修复' },
    { type: '缺陷', title: '【飞书项目】【音效】结算领取15分钟导弹道具或冰封道具后，开局弹窗内导弹按钮/冰封道具点击无音效', owner: '陈宇', startDate: '11/15', endDate: '11/18', startLabel: '发现', endLabel: '修复' },
    { type: '缺陷', title: '【飞书项目】【音效】主页点击金币栏，弹出弹窗后点击play按钮有两声效', owner: '周洋', startDate: '11/17', endDate: '11/18', startLabel: '发现', endLabel: '修复' },
  ] as ReleaseWorkItem[],
}
const selectedReleaseWorkCounts = {
  total: selectedRelease.workItems.length,
  requirements: selectedRelease.workItems.filter((item) => item.type === '需求').length,
  defects: selectedRelease.workItems.filter((item) => item.type === '缺陷').length,
}
const selectedReleaseWorkGroups = (['需求', '缺陷'] as const).map((type) => ({
  type,
  items: selectedRelease.workItems.filter((item) => item.type === type),
}))
const dashboardFilterTitle = computed(
  () =>
    ({ operations: '运营时间筛选', metrics: '核心指标筛选', stability: '稳定性筛选' })[
      dashboardFilterTarget.value
    ],
)
function rangeLength(range: string): number {
  if (range === '近 7 天') return 7
  if (range === '近 30 天') return 30
  return 14
}
function parseLocalDate(value: string): Date {
  return new Date(`${value}T12:00:00`)
}
function formatDateInput(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
function formatDateShort(value: string): string {
  const date = parseLocalDate(value)
  return `${date.getMonth() + 1}/${date.getDate()}`
}
function daysBetween(start: string, end: string): number {
  return Math.round((parseLocalDate(end).getTime() - parseLocalDate(start).getTime()) / 86400000)
}
function datesInRange(start: string, end: string): string[] {
  const count = Math.max(daysBetween(start, end) + 1, 1)
  return Array.from({ length: count }, (_, index) => {
    const date = parseLocalDate(start)
    date.setDate(date.getDate() + index)
    return formatDateInput(date)
  })
}
function sourceEventDate(index: number): string {
  const date = new Date(2026, 10, 13, 12)
  date.setDate(date.getDate() + index)
  return formatDateInput(date)
}
const dashboardDates = computed(() => datesInRange(dashboardStartDate.value, dashboardEndDate.value))
const dashboardDateLabels = computed(() => dashboardDates.value.map(formatDateShort))
const dates = Array.from({ length: 14 }, (_, index) => formatDateShort(sourceEventDate(index)))
function weekendBandsForDates(dateValues: string[]): { left: number; width: number }[] {
  const count = dateValues.length
  if (count < 2) return []

  const bands: { left: number; width: number }[] = []
  let bandStart: number | undefined

  const addBand = (startIndex: number, endIndex: number) => {
    const left = startIndex === 0 ? 0 : ((startIndex - 0.5) / (count - 1)) * 100
    const right = endIndex === count - 1 ? 100 : ((endIndex + 0.5) / (count - 1)) * 100
    bands.push({ left, width: right - left })
  }

  dateValues.forEach((value, index) => {
    const date = parseLocalDate(value)
    const isWeekend = date.getDay() === 0 || date.getDay() === 6
    if (isWeekend && bandStart === undefined) bandStart = index
    if (!isWeekend && bandStart !== undefined) {
      addBand(bandStart, index - 1)
      bandStart = undefined
    }
    if (index === count - 1 && bandStart !== undefined) addBand(bandStart, index)
  })

  return bands
}
function valuesForRange(values: number[], count: number): number[] {
  if (count <= values.length) return values.slice(-count)
  const missingCount = count - values.length
  const firstValue = values[0] ?? 1
  const earlierValues = Array.from({ length: missingCount }, (_, index) => {
    const factor = 0.82 + (0.18 * (index + 1)) / missingCount
    return Number((firstValue * factor).toFixed(2))
  })
  return [...earlierValues, ...values]
}
const operationsDateLabels = dashboardDateLabels
const coreMetricDateLabels = dashboardDateLabels
const stabilityDashboardDateLabels = dashboardDateLabels
const operationsWeekendBands = computed(() => weekendBandsForDates(dashboardDates.value))
const coreMetricWeekendBands = operationsWeekendBands
const stabilityWeekendBands = operationsWeekendBands
function valuesForMetricCountry(metric: string, country: string, count: number): number[] {
  const countryIndex = Math.max(metricCountryOptions.indexOf(country), 0)
  const baseValues = valuesForRange(metricData[metric] ?? [], count)
  if (metric === '付费率') {
    const countryOffset = (countryIndex - (metricCountryOptions.length - 1) / 2) * 0.1
    return baseValues.map((value, index) =>
      Number((value + countryOffset + Math.sin((index + 1) * 0.62 + countryIndex * 0.86) * 0.12).toFixed(2)),
    )
  }
  const share = metricCountryShares[countryIndex] ?? 0
  return baseValues.map((value, index) => {
    const trendVariation = 1 + Math.sin((index + 1) * 0.43 + countryIndex * 0.81) * 0.055
    return Number((value * share * trendVariation).toFixed(2))
  })
}
function valuesForMetricBreakdown(metric: string, breakdown: Partial<Record<MetricBreakdownDimension, string>>, count: number): number[] | undefined {
  const countries = breakdown.country ? [breakdown.country] : coreCountry.value.length ? coreCountry.value : undefined
  const channels = breakdown.channel ? [breakdown.channel] : coreChannel.value.length ? coreChannel.value : undefined
  const selectedPlatforms = breakdown.platform ? [breakdown.platform] : corePlatform.value.length ? corePlatform.value : undefined
  const platforms = selectedPlatforms ?? (channels ? [...new Set(channels.map((channel) => channel.split(' · ')[0] ?? ''))] : [''])
  const baseValues = countries?.length
    ? countries.map((country) => valuesForMetricCountry(metric, country, count))
    : [valuesForRange(metricData[metric] ?? [], count)]
  const values = Array.from({ length: count }, () => 0)

  for (const platform of platforms) {
    const platformChannels = activeProductInfo.value.channels.filter((item) => !platform || item.startsWith(`${platform} · `))
    const matchingChannels = channels?.filter((channel) => !platform || channel.startsWith(`${platform} · `))
    if (channels && !matchingChannels?.length) continue
    const platformShare = platform ? (platform === 'Android' ? 0.64 : 0.36) : 1
    const channelShare = matchingChannels
      ? matchingChannels.reduce((total, channel) => {
          const channelIndex = platformChannels.indexOf(channel)
          if (channelIndex < 0) return total
          const shares = platformChannels.length === 1
            ? [1]
            : platformChannels.map((_, index) => (index === 0 ? 0.62 : 0.38 / (platformChannels.length - 1)))
          return total + (shares[channelIndex] ?? 0)
        }, 0)
      : 1

    for (const series of baseValues) {
      series.forEach((value, index) => {
        values[index] = (values[index] ?? 0) + value * platformShare * channelShare
      })
    }
  }

  return values.map((value) => Number(value.toFixed(2)))
}

const metricBreakdownRows = computed(() => {
  const dimensions = metricBreakdownDimensionOptions
    .filter((dimension) => activeMetricBreakdownDimensions.value.includes(dimension.value))
    .map((dimension) => dimension.value)
  const dimensionValues: Record<MetricBreakdownDimension, string[]> = {
    platform: corePlatform.value.length ? corePlatform.value : activeProductInfo.value.platforms,
    country: coreCountry.value.length ? coreCountry.value : metricCountryOptions,
    channel: coreChannel.value.length ? coreChannel.value : activeProductInfo.value.channels,
  }
  const combinations = dimensions.reduce<Partial<Record<MetricBreakdownDimension, string>>[]>(
    (current, dimension) =>
      current.flatMap((combination) =>
        dimensionValues[dimension].map((value) => ({ ...combination, [dimension]: value })),
      ),
    [{}],
  )
  const visibleCombinations = combinations.filter((combination) => {
    const channel = combination.channel
    const platform = combination.platform
    return !channel || !platform || channel.startsWith(`${platform} · `)
  })
  const groups: Partial<Record<MetricBreakdownDimension, string>>[] =
    visibleCombinations.length ? visibleCombinations : [{}]
  const labels = coreMetricDateLabels.value

  return activeMetrics.value.map((metric) => {
    const series = groups.flatMap((group, index) => {
      const values = valuesForMetricBreakdown(metric, group, labels.length)
      if (!values) return []
      const name = dimensions.length
        ? dimensions
            .map((dimension) =>
              group[dimension] ??
              (dimension === 'platform'
                ? selectionText(corePlatform.value, '全部平台')
                : dimension === 'country'
                  ? selectionText(coreCountry.value, '全部国家/地区')
                  : selectionText(coreChannel.value, '全部渠道')),
            )
            .join(' · ')
        : '整体'
      return [{ name, values, color: metricCountryColors[index % metricCountryColors.length] ?? metricPalette[metric] }]
    })
    return { name: metric, date: labels.at(-1) ?? '', series }
  })
})

function toggleMetricBreakdownDimension(dimension: MetricBreakdownDimension): void {
  const dimensions = activeMetricBreakdownDimensions.value
  activeMetricBreakdownDimensions.value = dimensions.includes(dimension)
    ? dimensions.filter((item) => item !== dimension)
    : metricBreakdownDimensionOptions
        .map((item) => item.value)
        .filter((item) => [...dimensions, dimension].includes(item))
}
function toggleOperationsEventType(kind: string): void {
  operationsEventTypes.value = operationsEventTypes.value.includes(kind)
    ? operationsEventTypes.value.filter((item) => item !== kind)
    : [...operationsEventTypes.value, kind]
}
function selectionText(values: string[], allLabel: string): string {
  return values.length ? values.join('、') : allLabel
}
function updateDashboardSelection(field: 'channel' | 'country' | 'platform', values: string[]): void {
  const allLabels = { channel: '全部渠道', country: '全部国家/地区', platform: '全部平台' }
  const normalized = values.includes(allLabels[field]) ? [] : [...new Set(values)]
  dashboardFilterDraft.value[field] = normalized
  if (field === 'platform' && normalized.length) {
    dashboardFilterDraft.value.channel = dashboardFilterDraft.value.channel.filter((channel) =>
      normalized.some((platform) => channel.startsWith(`${platform} · `)),
    )
  }
}
function setDashboardQuickRange(days: number): void {
  const end = parseLocalDate(dashboardEndDate.value)
  const start = new Date(end)
  start.setDate(end.getDate() - days + 1)
  dashboardDateDraftStart.value = formatDateInput(start)
  dashboardDateDraftEnd.value = formatDateInput(end)
  applyDashboardDateRange()
}
function applyDashboardDateRange(): void {
  if (!dashboardDateDraftStart.value || !dashboardDateDraftEnd.value || dashboardDateDraftStart.value > dashboardDateDraftEnd.value) return
  dashboardStartDate.value = dashboardDateDraftStart.value
  dashboardEndDate.value = dashboardDateDraftEnd.value
}
const dashboardDateRangeInvalid = computed(
  () => !dashboardDateDraftStart.value || !dashboardDateDraftEnd.value || dashboardDateDraftStart.value > dashboardDateDraftEnd.value,
)
const dashboardQuickRanges = [7, 14, 30]
function isDashboardQuickRange(days: number): boolean {
  return daysBetween(dashboardStartDate.value, dashboardEndDate.value) + 1 === days
}
function filterDefaults(target: DashboardFilterTarget): DashboardFilterDraft {
  return {
    channel: [activeProductInfo.value.channels[0] ?? '全部渠道'].filter((channel) => channel !== '全部渠道'),
    country: [],
    selected:
      target === 'operations'
        ? eventTypeFilterOptions.map((item) => item.value)
        : target === 'metrics'
          ? ['日活跃用户']
          : [...stabilityDashboardMetricOptions],
    groupBy: '按日期',
    platform: target === 'metrics' ? [defaultCorePlatform] : [],
    version: '全部版本',
    granularity: '按天',
  }
}
function openDashboardFilters(target: DashboardFilterTarget): void {
  dashboardFilterTarget.value = target
  const currentDraft: DashboardFilterDraft = {
    channel: [defaultChannel],
    country: [],
    selected: [],
    groupBy: '按日期',
    platform: [],
    version: '全部版本',
    granularity: '按天',
  }
  if (target === 'operations') {
    currentDraft.channel = [...operationsChannel.value]
    currentDraft.country = [...operationsCountry.value]
    currentDraft.selected = [...operationsEventTypes.value]
  } else if (target === 'metrics') {
    currentDraft.channel = [...coreChannel.value]
    currentDraft.country = [...coreCountry.value]
    currentDraft.selected = [...activeMetrics.value]
    currentDraft.groupBy = coreGroupBy.value
    currentDraft.platform = [...corePlatform.value]
  } else {
    currentDraft.channel = [...stabilityDashboardChannel.value]
    currentDraft.selected = [...stabilityDashboardMetrics.value]
    currentDraft.platform = [...stabilityDashboardPlatform.value]
    currentDraft.version = stabilityDashboardVersion.value
    currentDraft.granularity = stabilityDashboardGranularity.value
  }
  dashboardFilterDraft.value = currentDraft
  dashboardFilterOpen.value = true
}
function applyDashboardFilters(): void {
  const draft = dashboardFilterDraft.value
  if (dashboardFilterTarget.value === 'operations') {
    operationsChannel.value = [...draft.channel]
    operationsCountry.value = [...draft.country]
    operationsEventTypes.value = [...draft.selected]
  } else if (dashboardFilterTarget.value === 'metrics') {
    corePlatform.value = [...draft.platform]
    coreChannel.value = draft.platform.length
      ? draft.channel.filter((channel) => draft.platform.some((platform) => channel.startsWith(`${platform} · `)))
      : [...draft.channel]
    coreCountry.value = [...draft.country]
    activeMetrics.value = draft.selected.length ? [...draft.selected] : ['日活跃用户']
    coreGroupBy.value = draft.groupBy
  } else {
    stabilityDashboardChannel.value = [...draft.channel]
    stabilityDashboardMetrics.value = draft.selected.length
      ? [...draft.selected]
      : [...stabilityDashboardMetricOptions]
    stabilityDashboardPlatform.value = [...draft.platform]
    stabilityDashboardVersion.value = draft.version
    stabilityDashboardGranularity.value = draft.granularity
  }
  dashboardFilterOpen.value = false
}
function resetDashboardFilters(): void {
  dashboardFilterDraft.value = filterDefaults(dashboardFilterTarget.value)
}
const stabilitySeries = [
  {
    name: '崩溃率',
    values: [0.12, 0.13, 0.12, 0.15, 0.17, 0.2, 0.31, 0.24, 0.21, 0.18, 0.16, 0.15, 0.14, 0.13],
    color: '#df626a',
  },
  {
    name: 'ANR 率',
    values: [0.04, 0.045, 0.043, 0.05, 0.056, 0.053, 0.061, 0.068, 0.074, 0.105, 0.091, 0.082, 0.073, 0.064],
    color: '#e7a04d',
  },
]
const stabilityDashboardSeries = computed(() =>
  stabilitySeries
    .filter((series) => stabilityDashboardMetrics.value.includes(series.name))
    .map((series) => ({
      ...series,
      values: valuesForRange(series.values, stabilityDashboardDateLabels.value.length),
    })),
)
const stabilityDashboardYAxisTicks = computed(() => {
  const values = stabilityDashboardSeries.value.flatMap((series) => series.values)
  if (!values.length) return []

  const minimum = Math.min(...values)
  const maximum = Math.max(...values)
  const spread = maximum - minimum || Math.abs(maximum) || 1
  const lower = minimum - spread * 0.12
  const upper = maximum + spread * 0.12
  const chartHeight = 190
  const innerHeight = Math.max(chartHeight - 26, 20)

  return Array.from({ length: 4 }, (_, index) => {
    const gridline = index + 1
    const y = gridline * ((chartHeight - 20) / 4)
    const value = upper - ((y - 8) / innerHeight) * (upper - lower)
    return { y, value: `${value.toFixed(2)}%` }
  })
})

const lanes: { name: string; kind: EventItem['kind']; events: EventItem[] }[] = [
  {
    name: '游戏内活动',
    kind: 'campaign',
    events: [
      {
        id: 'EVT-001',
        title: '深海寻宝活动',
        kind: 'campaign',
        start: 2,
        end: 8,
        note: '限时玩法上线，新增活动入口',
        owner: '活动运营 · 林溪',
        watchDepartments: ['活动运营部', '数值策划部'],
        impact: '重点观察活跃、付费率与活动流水',
        impactVersion: '全部线上版本',
      },
      {
        id: 'EVT-002',
        title: '星愿卡池 UP',
        kind: 'campaign',
        start: 8,
        end: 12,
        note: '新角色卡池开启',
        owner: '活动运营 · 林溪',
        watchDepartments: ['活动运营部', '数值策划部'],
        impact: '关联卡池曝光、抽卡转化与流水',
        impactVersion: '全部线上版本',
      },
      {
        id: 'EVT-003',
        title: '深海寻宝活动',
        kind: 'campaign',
        start: 10,
        end: 13,
        note: '第二期活动再次开放，奖励池与首期区分配置',
        owner: '活动运营 · 林溪',
        watchDepartments: ['活动运营部', '数据分析部'],
        impact: '对比两期参与率、活跃和活动流水',
        impactVersion: '全部线上版本',
      },
    ],
  },
  {
    name: '版本与 SDK',
    kind: 'version',
    events: [
      {
        id: 'EVT-004',
        title: '游戏版本 1.8.2',
        kind: 'version',
        markerLabel: 'v1.8.2',
        start: 5,
        end: 5,
        note: 'Android 正式服发布',
        owner: '客户端 · 陈宇',
        watchDepartments: ['客户端研发部', '测试部'],
        impact: '对照发版前后崩溃率、ANR 与留存',
        impactVersion: '1.8.2',
      },
      {
        id: 'EVT-005',
        title: '广告 SDK 4.6.0',
        kind: 'version',
        markerLabel: 'SDK 4.6.0',
        start: 9,
        end: 9,
        note: '广告聚合 SDK 灰度升级',
        owner: '平台 · 周洋',
        watchDepartments: ['平台研发部', '广告运营部'],
        impact: '留意广告填充率、广告收入和启动耗时',
        impactVersion: '当前线上版本',
      },
    ],
  },
  {
    name: '买量投放',
    kind: 'growth',
    events: [
      {
        id: 'EVT-006',
        title: 'Google Ads · SEA-1120',
        kind: 'growth',
        start: 1,
        end: 8,
        note: '东南亚地区新增投放计划',
        owner: '增长 · 马涛',
        watchDepartments: ['市场投放部', '数据分析部'],
        impact: '对照新增安装、渠道 ROI 与回收周期',
        impactVersion: '全部线上版本',
        countries: ['新加坡', '泰国', '越南', '印度尼西亚', '菲律宾'],
      },
    ],
  },
  {
    name: '变现配置',
    kind: 'ads',
    events: [
      {
        id: 'EVT-007',
        title: '激励视频广告位调整',
        kind: 'ads',
        start: 3,
        end: 7,
        note: '调整激励视频展示频控',
        owner: '变现运营 · 崔晋闻',
        watchDepartments: ['商业化运营部', '数据分析部'],
        impact: '对照广告展示次数、广告收入和次留',
        impactVersion: '全部线上版本',
      },
    ],
  },
  {
    name: '实验与策略',
    kind: 'experiment',
    events: [
      {
        id: 'EVT-008',
        title: '新手引导 AB · B 组',
        kind: 'experiment',
        start: 6,
        end: 13,
        note: '新手流程缩短方案，50% 流量',
        owner: '产品 · 梁雪',
        watchDepartments: ['产品部', '数据分析部'],
        impact: '比较新手完成率、次日留存和首充转化',
        impactVersion: '全部线上版本',
      },
    ],
  },
]
const timelineDays = computed(() =>
  operationsDateLabels.value.map((date, index) => ({
    date,
    left: `${operationsDateLabels.value.length <= 1 ? 50 : (index / (operationsDateLabels.value.length - 1)) * 100}%`,
  })),
)
const timelineAxisDays = computed(() => {
  const count = timelineDays.value.length
  if (!count) return []
  const step = Math.max(Math.ceil((count - 1) / 7), 1)
  const indexes = Array.from(
    new Set([
      ...Array.from({ length: count }, (_, index) => index).filter((index) => index % step === 0),
      count - 1,
    ]),
  )
  return indexes.map((index) => timelineDays.value[index]!).filter(Boolean)
})
const visibleLanes = computed(() =>
  lanes.filter((lane) => operationsEventTypes.value.includes(lane.kind) && visibleEvents(lane).length > 0),
)
const allAttributionEvents = computed(() =>
  lanes
    .flatMap((lane) =>
      lane.events.map((event) => ({
        ...event,
        impactProduct: activeProductInfo.value.name,
        category: lane.name,
        source:
          event.kind === 'growth'
            ? 'Google Ads'
            : event.kind === 'version'
              ? '应用发布平台'
              : event.kind === 'experiment'
                ? '实验平台'
                : event.kind === 'ads'
                  ? '变现配置系统'
                  : '游戏运营平台',
        eventDate: formatDateShort(sourceEventDate(event.start)),
        eventEndDate: formatDateShort(sourceEventDate(event.end)),
        syncStatus: '已同步',
      })),
    )
    .sort((left, right) => right.start - left.start || right.end - left.end),
)
const attributionTableRows = computed<AttributionTableRow[]>(() =>
  allAttributionEvents.value
    .flatMap((event): AttributionTableRow[] => {
      if (event.id !== 'EVT-004') return [event]

      const summaryRows = (['需求', '缺陷'] as const).flatMap((type) => {
        const workItems = selectedRelease.workItems.filter((item) => item.type === type)
        const representative = workItems[0]
        if (!representative) return []

        return [{
          ...event,
          id: `${event.id}-WORK-${type}`,
          title: representative.title,
          source: '飞书项目',
          eventDate: representative.startDate,
          eventEndDate: representative.endDate,
          note: selectedRelease.sourceProject,
          owner: representative.owner,
          impactVersion: selectedRelease.version,
          impactProduct: activeProductInfo.value.name,
          releaseWorkItem: representative,
          releaseWorkItemCount: workItems.length,
          releaseEventTitle: event.title,
        }]
      })

      return [event, ...summaryRows]
    })
    .sort((left, right) => {
      const toDateKey = (value: string) => Number(value.split('/').map((part) => part.padStart(2, '0')).join(''))
      return toDateKey(right.eventDate) - toDateKey(left.eventDate) || left.id.localeCompare(right.id)
    }),
)
const attributionEventSources = computed(() => ['全部来源', ...new Set(attributionTableRows.value.map((event) => event.source))])
const filteredAttributionEvents = computed(() => {
  const keyword = eventSearch.value.trim().toLocaleLowerCase()
  return attributionTableRows.value.filter((event) => {
    const matchesSearch = !keyword || [event.title, event.note, event.owner, event.impact, event.source, event.impactProduct, event.impactVersion, ...event.watchDepartments].join(' ').toLocaleLowerCase().includes(keyword)
    const matchesKind =
      eventKindFilter.value === '全部类型' ||
      (event.releaseWorkItem?.type ?? event.category) === eventKindFilter.value
    const matchesSource = eventSourceFilter.value === '全部来源' || event.source === eventSourceFilter.value
    return matchesSearch && matchesKind && matchesSource
  })
})
const coreMetricDefinitions: CoreMetricDefinition[] = [
  { name: '日活跃用户', category: '活跃', unit: '人', source: '游戏数据平台' },
  { name: '流水收入', category: '收入', unit: '元', source: '商业化平台' },
  { name: '新增安装', category: '增长', unit: '次', source: '归因分析平台' },
  { name: '付费率', category: '转化', unit: '%', source: '游戏数据平台' },
]
function formatCoreMetricValue(name: string, value: number): string {
  if (name === '日活跃用户' || name === '流水收入') return `${(value / 10000).toFixed(1)} 万`
  if (name === '付费率') return `${value.toFixed(1)}%`
  return new Intl.NumberFormat('zh-CN').format(value)
}
function metricValueFormatter(name: string): (value: number) => string {
  return (value) => formatCoreMetricValue(name, value)
}
const coreMetricRecords = computed(() => {
  const labels = coreMetricDateLabels.value
  const records = labels.flatMap((date, dayIndex) =>
    metricCountryOptions.flatMap((country) =>
      activeProductInfo.value.channels.flatMap((channel) =>
        coreMetricDefinitions.map((definition) => {
          const values = valuesForMetricCountry(definition.name, country, labels.length)
          const platform = channel.split(' · ')[0] ?? 'Android'
          const platformChannels = activeProductInfo.value.channels.filter((item) => item.startsWith(`${platform} · `))
          const channelIndex = platformChannels.indexOf(channel)
          const channelShare = platformChannels.length === 1 ? 1 : channelIndex === 0 ? 0.62 : 0.38 / (platformChannels.length - 1)
          const value = (values[dayIndex] ?? 0) * (platform === 'Android' ? 0.64 : 0.36) * channelShare
          return {
            id: `${date}-${country}-${channel}-${definition.name}`,
            date,
            country,
            name: definition.name,
            category: definition.category,
            rawValue: value,
            value: formatCoreMetricValue(definition.name, value),
            unit: definition.unit,
            product: activeProductInfo.value.name,
            channel,
            platform,
            source: definition.source,
            updatedAt: `${date} 09:00`,
          }
        }),
      ),
    ),
  )
  return records.reverse()
})
const filteredCoreMetricRecords = computed(() => {
  const keyword = metricSearch.value.trim().toLocaleLowerCase()
  return coreMetricRecords.value.filter((record) => {
    const matchesSearch = !keyword || [record.name, record.category, record.product, record.channel, record.country, record.source, record.date].join(' ').toLocaleLowerCase().includes(keyword)
    const matchesCategory = metricCategoryFilter.value === '全部分类' || record.category === metricCategoryFilter.value
    const matchesCountry = !coreCountry.value.length || coreCountry.value.includes(record.country)
    const matchesChannel = !coreChannel.value.length || coreChannel.value.includes(record.channel)
    const matchesPlatform = !corePlatform.value.length || corePlatform.value.includes(record.platform)
    return matchesSearch && matchesCategory && matchesCountry && matchesChannel && matchesPlatform
  })
})
const coreMetricPage = ref(1)
const coreMetricPageSize = 50
watch(
  [metricSearch, metricCategoryFilter, coreRange, coreCountry, coreChannel, corePlatform, activeProduct],
  () => {
    coreMetricPage.value = 1
  },
)
const paginatedCoreMetricRecords = computed(() => {
  const start = (coreMetricPage.value - 1) * coreMetricPageSize
  return filteredCoreMetricRecords.value.slice(start, start + coreMetricPageSize)
})
const coreMetricPageStart = computed(() =>
  filteredCoreMetricRecords.value.length === 0 ? 0 : (coreMetricPage.value - 1) * coreMetricPageSize + 1,
)
const coreMetricPageEnd = computed(() =>
  Math.min(coreMetricPage.value * coreMetricPageSize, filteredCoreMetricRecords.value.length),
)
function visibleEvents(lane: (typeof lanes)[number]): EventItem[] {
  return lane.events.filter((event) => {
    const matchesRange = sourceEventDate(event.end) >= dashboardStartDate.value && sourceEventDate(event.start) <= dashboardEndDate.value
    const matchesCountry =
      operationsCountry.value.length === 0 ||
      !event.countries ||
      event.countries.some((country) => operationsCountry.value.includes(country))
    return matchesRange && matchesCountry
  })
}
const issueList = ref<Issue[]>([
  {
    id: 1,
    ticketId: 'CR-2481',
    type: '崩溃',
    title: 'NullPointerException · LobbyView.refresh()',
    source: 'Bugly SDK',
    version: '1.8.2',
    platform: 'Android',
    reports: 231,
    devices: 86,
    impactShare: '6.7%',
    change: '+23.1%',
    severity: '高',
    status: '处理中',
    owner: '陈宇',
    updatedAt: '11/26 09:42',
    stack:
      'com.starsea.client.ui.LobbyView.refresh(LobbyView.kt:218)\ncom.starsea.client.main.MainActivity.onResume(MainActivity.kt:94)',
  },
  {
    id: 2,
    ticketId: 'CR-2478',
    type: 'ANR',
    title: 'Input dispatching timed out · BattleScene',
    source: 'Firebase',
    version: '1.8.1',
    platform: 'Android',
    reports: 98,
    devices: 54,
    impactShare: '4.2%',
    change: '+18.4%',
    severity: '高',
    status: '待指派',
    owner: '未分配',
    updatedAt: '11/26 08:17',
    stack: 'main thread blocked for 5.2s\nat com.starsea.engine.SceneLoader.load(SceneLoader.cpp:482)',
  },
  {
    id: 3,
    ticketId: 'CR-2469',
    type: '崩溃',
    title: 'IllegalStateException · RewardVideo.onClose()',
    source: 'Bugly SDK',
    version: '1.8.2',
    platform: 'Android',
    reports: 72,
    devices: 39,
    impactShare: '3.0%',
    change: '−5.6%',
    severity: '中',
    status: '待指派',
    owner: '未分配',
    updatedAt: '11/25 21:08',
    stack:
      'com.starsea.ads.RewardVideo.onClose(RewardVideo.kt:166)\ncom.adnetwork.bridge.Callback.invoke(Callback.java:51)',
  },
  {
    id: 4,
    ticketId: 'CR-2422',
    type: '崩溃',
    title: 'Native crash · libgame.so / SIGSEGV',
    source: 'Google Play',
    version: '1.7.9',
    platform: 'iOS',
    reports: 41,
    devices: 28,
    impactShare: '2.2%',
    change: '−31.0%',
    severity: '中',
    status: '已解决',
    owner: '周洋',
    updatedAt: '11/24 16:30',
    stack: 'signal 11 (SIGSEGV), code 1 (SEGV_MAPERR)\n#00 pc 00000000004a129c libgame.so (Player::Update+92)',
  },
  {
    id: 5,
    ticketId: 'ANR-2394',
    type: 'ANR',
    title: 'Main thread blocked · SceneLoader.load()',
    source: 'Bugly SDK',
    version: '1.8.2',
    platform: 'Android',
    reports: 68,
    devices: 31,
    impactShare: '2.4%',
    change: '+8.2%',
    severity: '高',
    status: '待指派',
    owner: '未分配',
    updatedAt: '11/26 07:51',
    stack: 'main thread blocked for 4.8s\nat com.starsea.engine.SceneLoader.load(SceneLoader.cpp:482)',
  },
  {
    id: 6,
    ticketId: 'CR-2416',
    type: '崩溃',
    title: 'OutOfMemoryError · AssetBundle.load() ',
    source: 'Firebase',
    version: '1.8.1',
    platform: 'Android',
    reports: 58,
    devices: 22,
    impactShare: '1.7%',
    change: '+14.3%',
    severity: '中',
    status: '处理中',
    owner: '林溪',
    updatedAt: '11/25 18:20',
    stack: 'java.lang.OutOfMemoryError\nat com.starsea.assets.AssetBundle.load(AssetBundle.kt:204)',
  },
  {
    id: 7,
    ticketId: 'ANR-2381',
    type: 'ANR',
    title: 'SQLiteConnectionPool.waitForConnection()',
    source: 'Google Play',
    version: '1.8.1',
    platform: 'Android',
    reports: 43,
    devices: 19,
    impactShare: '1.5%',
    change: '−11.2%',
    severity: '中',
    status: '处理中',
    owner: '周洋',
    updatedAt: '11/25 14:06',
    stack:
      'main thread waiting for database connection\nat android.database.sqlite.SQLiteConnectionPool.acquireConnection()',
  },
  {
    id: 8,
    ticketId: 'CR-2388',
    type: '崩溃',
    title: 'IndexOutOfBoundsException · RewardPanel.render()',
    source: 'Bugly SDK',
    version: '1.7.9',
    platform: 'Android',
    reports: 27,
    devices: 14,
    impactShare: '1.1%',
    change: '−8.4%',
    severity: '低',
    status: '待验证',
    owner: '赵可',
    updatedAt: '11/24 10:43',
    stack: 'java.lang.IndexOutOfBoundsException\nat com.starsea.ui.RewardPanel.render(RewardPanel.kt:95)',
  },
])
const issueVersionOptions = computed(() => ['全部版本', ...new Set(issueList.value.map((issue) => issue.version))])
const moduleIssues = computed(() =>
  issueList.value.filter((issue) => issue.type === (activeModule.value === 'anr' ? 'ANR' : '崩溃')),
)
const visibleIssues = computed(() => {
  const keyword = issueSearch.value.trim().toLocaleLowerCase()
  return moduleIssues.value
    .filter((issue) => {
      const matchesSource = activeSource.value === '全部来源' || issue.source === activeSource.value
      const matchesVersion = activeVersion.value === '全部版本' || issue.version === activeVersion.value
      const matchesPlatform = activePlatform.value === '全部平台' || issue.platform === activePlatform.value
      const matchesStatus = activeIssueStatus.value === '全部状态' || issue.status === activeIssueStatus.value
      const matchesSearch =
        !keyword || `${issue.ticketId} ${issue.title} ${issue.owner}`.toLocaleLowerCase().includes(keyword)
      return matchesSource && matchesVersion && matchesPlatform && matchesStatus && matchesSearch
    })
    .sort((first, second) => second.devices - first.devices)
})
const openTicketCount = computed(() => moduleIssues.value.filter((issue) => issue.status !== '已解决').length)
const unassignedTicketCount = computed(() => moduleIssues.value.filter((issue) => issue.owner === '未分配').length)
const crashRankings: StabilityRanking[] = [
  {
    title: '应用版本 Top5',
    unit: '影响设备',
    items: [
      { name: '1.8.2', value: 612, rate: '48.6%' },
      { name: '1.8.1', value: 347, rate: '27.5%' },
      { name: '1.7.9', value: 186, rate: '14.8%' },
      { name: '1.7.8', value: 84, rate: '6.7%' },
      { name: '1.7.6', value: 31, rate: '2.4%' },
    ],
  },
  {
    title: '系统版本 Top5',
    unit: '影响设备',
    items: [
      { name: 'Android 14', value: 438, rate: '34.8%' },
      { name: 'Android 15', value: 361, rate: '28.7%' },
      { name: 'Android 13', value: 274, rate: '21.8%' },
      { name: 'iOS 18.5', value: 121, rate: '9.6%' },
      { name: 'Android 12', value: 65, rate: '5.1%' },
    ],
  },
  {
    title: '机型 Top5',
    unit: '影响设备',
    items: [
      { name: 'Xiaomi 14', value: 186, rate: '14.8%' },
      { name: 'Redmi K70', value: 153, rate: '12.2%' },
      { name: 'iPhone 15 Pro', value: 121, rate: '9.6%' },
      { name: 'vivo X100', value: 98, rate: '7.8%' },
      { name: 'OPPO Find X7', value: 76, rate: '6.0%' },
    ],
  },
]
const anrRankings: StabilityRanking[] = [
  {
    title: '应用版本 Top5',
    unit: '影响设备',
    items: [
      { name: '1.8.2', value: 132, rate: '40.2%' },
      { name: '1.8.1', value: 94, rate: '28.7%' },
      { name: '1.7.9', value: 56, rate: '17.1%' },
      { name: '1.7.8', value: 31, rate: '9.5%' },
      { name: '1.7.6', value: 15, rate: '4.5%' },
    ],
  },
  {
    title: '系统版本 Top5',
    unit: '影响设备',
    items: [
      { name: 'Android 14', value: 116, rate: '35.4%' },
      { name: 'Android 15', value: 83, rate: '25.3%' },
      { name: 'Android 13', value: 78, rate: '23.8%' },
      { name: 'iOS 18.5', value: 29, rate: '8.8%' },
      { name: 'Android 12', value: 22, rate: '6.7%' },
    ],
  },
  {
    title: '机型 Top5',
    unit: '影响设备',
    items: [
      { name: 'Redmi K70', value: 51, rate: '15.5%' },
      { name: 'Xiaomi 14', value: 43, rate: '13.1%' },
      { name: 'vivo X100', value: 37, rate: '11.3%' },
      { name: 'OPPO Find X7', value: 29, rate: '8.8%' },
      { name: 'iPhone 15 Pro', value: 24, rate: '7.3%' },
    ],
  },
]
const stabilityRankings = computed(() => (activeModule.value === 'anr' ? anrRankings : crashRankings))
const rankingDate = ref('2026-12-01')
const rankingTimeField = ref('上报时间')
const rankingAppVersion = ref('全部版本')
const rankingMetric = ref('影响设备数')
const rankingVersionOptions = computed(() => [
  '全部版本',
  ...(stabilityRankings.value.find((ranking) => ranking.title === '应用版本 Top5')?.items.map((item) => item.name) ?? []),
])
const visibleStabilityRankings = computed(() =>
  stabilityRankings.value.map((ranking) => {
    const items =
      ranking.title === '应用版本 Top5' && rankingAppVersion.value !== '全部版本'
        ? ranking.items.filter((item) => item.name === rankingAppVersion.value)
        : ranking.items
    return { ...ranking, unit: rankingMetric.value, items }
  }),
)
const rankingDisplayValue = (item: RankingItem): number =>
  rankingMetric.value === '发生次数' ? Math.round(item.value * 1.8) : item.value
const rankingMaximum = (ranking: StabilityRanking): number =>
  Math.max(...ranking.items.map((item) => rankingDisplayValue(item)), 1)
const stabilityTimeLabels = [
  '20:00',
  '21:00',
  '22:00',
  '23:00',
  '00:00',
  '01:00',
  '02:00',
  '03:00',
  '04:00',
  '05:00',
  '06:00',
  '07:00',
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
]
const stabilityChartLabels = computed(() =>
  stabilityPeriod.value === '最近 24 小时'
    ? stabilityTimeLabels
    : stabilityPeriod.value === '最近 7 天'
      ? dates.slice(-7)
      : dates,
)
const crashTrendSeries = computed(() => {
  const isAnr = activeModule.value === 'anr'
  const byHour = stabilityPeriod.value === '最近 24 小时'
  const seed = isAnr
    ? byHour
      ? [18, 21, 19, 23, 27, 25, 31, 29, 32, 38, 36, 42, 40, 47, 45, 52, 50, 56, 62, 58, 54, 49, 43, 39]
      : [28, 31, 27, 35, 38, 33, 42, 46, 41, 51, 48, 56, 61, 54]
    : byHour
      ? [23, 27, 25, 31, 29, 36, 34, 39, 46, 42, 51, 48, 57, 54, 62, 58, 70, 66, 73, 69, 62, 56, 49, 45]
      : [34, 38, 32, 43, 47, 42, 53, 57, 51, 64, 61, 70, 76, 68]
  const scale = selectedMetricCard.value.label.includes('率')
    ? 0.01
    : selectedMetricCard.value.label.includes('设备')
      ? 12
      : 30
  const visibleSeed = stabilityPeriod.value === '最近 7 天' && !byHour ? seed.slice(-7) : seed
  let currentValues = visibleSeed.map((value) => Number((value * scale).toFixed(2)))
  if (stabilityChartMode.value === '累计') {
    currentValues = currentValues.map((_, index) =>
      Number(
        currentValues
          .slice(0, index + 1)
          .reduce((total, value) => total + value, 0)
          .toFixed(2),
      ),
    )
  }
  const series: { name: string; values: number[]; color: string; dash?: string }[] = [
    {
      name: `${selectedMetricCard.value.label}（当前周期）`,
      values: currentValues,
      color: '#557bd0',
    },
  ]
  if (comparePreviousDay.value) {
    series.push({
      name: `${selectedMetricCard.value.label}（前 1 天）`,
      values: currentValues.map((value, index) => Number((value * (0.86 + (index % 5) * 0.045)).toFixed(2))),
      color: '#86cc74',
      dash: '7 6',
    })
  }
  if (comparePreviousWeek.value) {
    series.push({
      name: `${selectedMetricCard.value.label}（前 1 周）`,
      values: currentValues.map((value, index) => Number((value * (0.78 + (index % 4) * 0.05)).toFixed(2))),
      color: '#e9a04b',
      dash: '3 5',
    })
  }
  return series
})

function resetProductFilters(): void {
  productSearch.value = ''
  productTypeFilter.value = '全部类型'
  productPlatformFilter.value = '全部平台'
}

function selectProduct(product: ProductOption): void {
  activeProduct.value = product.name
  const nextChannel = product.channels[0] ?? '全部渠道'
  activeChannel.value = nextChannel
  operationsChannel.value = nextChannel === '全部渠道' ? [] : [nextChannel]
  coreChannel.value = nextChannel === '全部渠道' ? [] : [nextChannel]
  stabilityDashboardChannel.value = nextChannel === '全部渠道' ? [] : [nextChannel]
  corePlatform.value = product.platforms.length ? [product.platforms[0]!] : []
  stabilityDashboardPlatform.value = []
  resetProductFilters()
  productPickerOpen.value = false
}

function positionFor(event: EventItem): { left: string; width: string; transform?: string } {
  const axisLength = operationsDateLabels.value.length
  if (axisLength <= 1) return { left: '0%', width: '100%' }
  const start = Math.max(0, daysBetween(dashboardStartDate.value, sourceEventDate(event.start)))
  const end = Math.min(axisLength - 1, daysBetween(dashboardStartDate.value, sourceEventDate(event.end)))
  const left = (start / (axisLength - 1)) * 100
  if (event.markerLabel) {
    return { left: String(left) + '%', width: '88px', transform: 'translateX(-50%)' }
  }
  const width = ((end - start) / (axisLength - 1)) * 100
  return { left: String(left) + '%', width: String(Math.max(width, 1.35)) + '%' }
}

function openIssue(issue: Issue): void {
  selectedIssue.value = issue
  issueDrawer.value = true
}

function openReleaseDetails(): void {
  releaseDrawer.value = true
}

function assignIssue(issue: Issue): void {
  if (issue.owner === '未分配' && issue.status !== '已解决') {
    issue.status = '待指派'
  } else if (issue.owner !== '未分配' && issue.status === '待指派') {
    issue.status = '处理中'
  }
}

function markIssueFixed(): void {
  if (!selectedIssue.value) return
  selectedIssue.value.status = '已解决'
}

function showUnassignedIssues(): void {
  activeSource.value = '全部来源'
  activeVersion.value = '全部版本'
  activePlatform.value = '全部平台'
  activeIssueStatus.value = '待指派'
  issueSearch.value = ''
}
</script>

<template>
  <PageContainer :title="pageInfo.title" :eyebrow="pageInfo.eyebrow" :description="pageInfo.description">
    <template #actions>
      <span class="demo-tag"><i />演示数据</span>
      <ElButton :icon="Refresh" circle aria-label="刷新演示数据" />
    </template>

    <Teleport to="#app-product-context" defer>
      <button
        class="topbar-product-select"
        type="button"
        aria-haspopup="dialog"
        :aria-expanded="productPickerOpen"
        :aria-label="`当前产品：${activeProductInfo.name}，${productContextChannel}，点击切换产品`"
        @click="productPickerOpen = true"
      >
        <span class="product-icon" :class="activeProductInfo.iconClass">{{ activeProductInfo.icon }}</span>
        <strong class="topbar-product-name">{{ activeProductInfo.name }}</strong>
        <span class="topbar-product-channel">{{ productContextChannel }}</span>
        <ElIcon :size="14" class="topbar-product-caret"><ArrowDown /></ElIcon>
      </button>
    </Teleport>

    <template v-if="activeModule === 'timeline'">
      <section class="dashboard-timebar" aria-label="全局统计时间范围">
        <strong>统计时间</strong>
        <ElDatePicker v-model="dashboardDateDraftStart" type="date" value-format="YYYY-MM-DD" format="YYYY-MM-DD" placeholder="开始日期" :clearable="false" />
        <span class="dashboard-timebar-separator">至</span>
        <ElDatePicker v-model="dashboardDateDraftEnd" type="date" value-format="YYYY-MM-DD" format="YYYY-MM-DD" placeholder="结束日期" :clearable="false" />
        <ElButton type="primary" :icon="Refresh" :disabled="dashboardDateRangeInvalid" @click="applyDashboardDateRange">刷新时间轴</ElButton>
        <div class="dashboard-timebar-quick-ranges" aria-label="快捷时间范围">
          <button
            v-for="days in dashboardQuickRanges"
            :key="days"
            type="button"
            :class="{ 'is-active': isDashboardQuickRange(days) }"
            @click="setDashboardQuickRange(days)"
          >近 {{ days }} 天</button>
        </div>
      </section>
      <section class="analysis-note ai-analysis-panel">
        <div class="ai-analysis-head">
          <div class="analysis-icon"><DataLine /></div>
          <div class="analysis-copy">
            <div class="analysis-copy-heading"><strong>AI 分析</strong><span class="ai-analysis-tag">AI INSIGHT</span></div>
            <p>{{ operationsRange }}内，运营动作、核心指标和稳定性数据已拆分展示。以下为演示数据，可分别调整筛选条件。</p>
          </div>
          <span class="analysis-period">{{ operationsRange }} · 演示数据</span>
        </div>
        <div class="ai-insights-list">
          <div class="ai-insight-line"><i class="ai-insight-dot ai-insight-dot--growth" /><strong>新增安装 +18.2%</strong><span>Google Ads 投放同期</span></div>
          <div class="ai-insight-line"><i class="ai-insight-dot ai-insight-dot--revenue" /><strong>流水收入 +12.6%</strong><span>卡池活动同期上线</span></div>
          <div class="ai-insight-line"><i class="ai-insight-dot ai-insight-dot--stability" /><strong>稳定性单独监控</strong><span>崩溃率与 ANR 率可在下方查看</span></div>
        </div>
      </section>

      <section class="panel dashboard-panel timeline-panel">
        <PanelHeader title="运营时间轴" description="集中查看活动、投放、版本与策略变更。" padding="20px" :border-bottom="false">
          <template #actions><div class="dashboard-panel-actions"><span>{{ operationsRange }} · {{ selectionText(operationsChannel, '全部渠道') }} · {{ selectionText(operationsCountry, '全部国家/地区') }}</span><ElButton :icon="Filter" plain @click="openDashboardFilters('operations')">筛选</ElButton></div></template>
        </PanelHeader>
        <div class="timeline-legend">
          <button v-for="item in eventTypeFilterOptions" :key="item.value" type="button" class="timeline-legend-item" :class="{ 'is-muted': !operationsEventTypes.includes(item.value) }" :aria-pressed="operationsEventTypes.includes(item.value)" @click="toggleOperationsEventType(item.value)"><i class="legend-dot" :class="{ purple: item.value === 'campaign', blue: item.value === 'version', green: item.value === 'growth', orange: item.value === 'ads', pink: item.value === 'experiment' }" />{{ item.label }}</button>
          <span class="legend-help">点击类型筛选 · 悬停事件查看详情</span>
        </div>
        <div class="timeline-grid">
          <div class="timeline-gutter timeline-axis-label">事件时间</div>
          <div class="timeline-date-axis"><span v-for="day in timelineAxisDays" :key="day.date" :style="{ left: day.left }">{{ day.date }}</span></div>
          <template v-for="lane in visibleLanes" :key="lane.name">
            <div class="timeline-gutter lane-title"><i :class="'lane-icon lane-icon--' + lane.kind" />{{ lane.name }}</div>
            <div class="timeline-lane">
              <i
                v-for="(band, index) in operationsWeekendBands"
                :key="'weekend-' + index"
                class="timeline-weekend-band"
                :style="{ left: `${band.left}%`, width: `${band.width}%` }"
              />
              <i v-for="day in timelineDays" :key="day.date" class="day-gridline" :style="{ left: day.left }" />
              <ElPopover v-for="event in visibleEvents(lane)" :key="event.id" placement="top" trigger="hover" :show-after="150" :hide-after="100" :width="320" popper-class="timeline-event-popper">
                <template #reference><button type="button" class="event-chip" :class="'event-chip--' + event.kind" :style="positionFor(event)" :aria-label="event.title + '，悬停查看详情'"><i v-if="event.start === event.end && !event.markerLabel" class="event-pin" /><span class="event-chip-label">{{ event.markerLabel || event.title }}</span></button></template>
                <div class="event-tooltip"><div class="event-tooltip-heading"><span class="event-tooltip-dot" :class="'event-chip--' + event.kind" /><strong>{{ event.title }}</strong></div><div class="event-tooltip-date"><Calendar />{{ formatDateShort(sourceEventDate(event.start)) }}<template v-if="event.end !== event.start"> – {{ formatDateShort(sourceEventDate(event.end)) }}</template></div><p>{{ event.note }}</p><div class="event-tooltip-fact"><small>负责人</small><span>{{ event.owner }}</span></div><div class="event-tooltip-fact"><small>关注部门</small><span>{{ event.watchDepartments.join('、') }}</span></div><div class="event-tooltip-fact"><small>描述</small><span>{{ event.impact }}</span></div><div v-if="event.title === '游戏版本 1.8.2'" class="event-tooltip-release-summary"><span>发版清单</span><strong>共 {{ selectedReleaseWorkCounts.total }} 项</strong><small>需求 {{ selectedReleaseWorkCounts.requirements }} 项 · 缺陷 {{ selectedReleaseWorkCounts.defects }} 项</small></div><ElButton v-if="event.title === '游戏版本 1.8.2'" link type="primary" @click="openReleaseDetails">查看完整清单</ElButton></div>
              </ElPopover>
            </div>
          </template>
        </div>
        <div class="timeline-footnote"><span><i />{{ selectionText(operationsCountry, '全部国家/地区') }} · {{ selectionText(operationsChannel, '全部渠道') }}</span><span>当前展示 {{ visibleLanes.length }} 类运营事件</span></div>
      </section>

      <section class="panel dashboard-panel">
        <PanelHeader title="产品核心指标" description="每项指标单独展示，可按平台、地区和渠道组合拆分；日期范围与运营时间轴对齐。" padding="20px" :border-bottom="false">
          <template #actions><div class="dashboard-panel-actions"><span>{{ coreRange }} · {{ selectionText(corePlatform, '全部平台') }} · {{ selectionText(coreChannel, '全部渠道') }} · {{ selectionText(coreCountry, '全部国家/地区') }}</span><ElButton :icon="Filter" plain @click="openDashboardFilters('metrics')">筛选</ElButton></div></template>
        </PanelHeader>
        <div class="metric-breakdown-controls">
          <strong>分层显示</strong>
          <button
            v-for="dimension in metricBreakdownDimensionOptions"
            :key="dimension.value"
            type="button"
            :class="{ 'is-selected': activeMetricBreakdownDimensions.includes(dimension.value) }"
            :aria-pressed="activeMetricBreakdownDimensions.includes(dimension.value)"
            @click="toggleMetricBreakdownDimension(dimension.value)"
          >
            {{ dimension.label }}
          </button>
          <span>可组合多个维度，系列按平台 · 地区 · 渠道顺序展开</span>
        </div>
        <div class="metric-breakdown-list">
          <section v-for="row in metricBreakdownRows" :key="row.name" class="metric-breakdown-row">
            <div class="metric-breakdown-meta">
              <h3>{{ row.name }}</h3>
              <small>截至 {{ row.date }}</small>
              <div v-if="row.series.length" class="metric-breakdown-legend">
                <span v-for="item in row.series" :key="item.name" class="metric-breakdown-legend-item">
                  <i :style="{ background: item.color }" />
                  <span>{{ item.name }}</span>
                  <strong>{{ formatCoreMetricValue(row.name, item.values.at(-1) ?? 0) }}</strong>
                </span>
              </div>
              <small v-else class="metric-breakdown-empty">当前筛选条件下没有指标数据</small>
            </div>
            <div class="metric-breakdown-chart">
              <InsightTrendChart
                :series="row.series"
                :labels="coreMetricDateLabels"
                :height="220"
                hide-legend
                dense-labels
                vertical-gridlines
                :interval-bands="coreMetricWeekendBands"
                show-value-labels
                :value-formatter="metricValueFormatter(row.name)"
              />
            </div>
          </section>
        </div>
      </section>

      <section class="panel dashboard-panel">
        <PanelHeader title="稳定性" description="崩溃率与 ANR 率独立呈现，便于观察产品质量变化。" padding="20px" :border-bottom="false">
          <template #actions><div class="dashboard-panel-actions"><span>{{ stabilityDashboardRange }} · {{ selectionText(stabilityDashboardPlatform, '全部平台') }} · {{ selectionText(stabilityDashboardChannel, '全部渠道') }}</span><ElButton :icon="Filter" plain @click="openDashboardFilters('stability')">筛选</ElButton></div></template>
        </PanelHeader>
        <div class="stability-dashboard-summary"><span v-for="item in stabilityDashboardSeries" :key="item.name"><i :style="{ background: item.color }" />{{ item.name }} <strong>{{ item.values[item.values.length - 1] }}%</strong></span></div>
        <div class="dashboard-chart">
          <div class="dashboard-axis-spacer" aria-hidden="true">
            <span
              v-for="tick in stabilityDashboardYAxisTicks"
              :key="tick.y"
              :style="{ top: `${tick.y}px` }"
            >{{ tick.value }}</span>
          </div>
          <InsightTrendChart
            :series="stabilityDashboardSeries"
            :labels="stabilityDashboardDateLabels"
            :height="190"
            hide-legend
            dense-labels
            vertical-gridlines
            :interval-bands="stabilityWeekendBands"
          />
        </div>
      </section>
    </template>

    <template v-else-if="activeModule === 'events'">
      <section class="panel attribution-list-panel">
        <div class="attribution-list-toolbar">
          <ElInput v-model="eventSearch" :prefix-icon="Search" clearable placeholder="搜索事件、描述、负责人或关注部门" />
          <ElSelect v-model="eventKindFilter" aria-label="按事件类型筛选"><ElOption label="全部类型" value="全部类型" /><ElOption v-for="item in eventTypeFilterOptions" :key="item.value" :label="item.label" :value="item.label" /><ElOption label="需求" value="需求" /><ElOption label="缺陷" value="缺陷" /></ElSelect>
          <ElSelect v-model="eventSourceFilter" aria-label="按来源平台筛选"><ElOption v-for="source in attributionEventSources" :key="source" :label="source" :value="source" /></ElSelect>
          <span class="attribution-result-count">{{ filteredAttributionEvents.length }} 条记录</span>
        </div>
        <div class="attribution-table-wrap"><table class="attribution-table attribution-table--events"><thead><tr><th>事件</th><th>类型</th><th>来源平台</th><th>影响产品</th><th>影响版本</th><th>开始时间</th><th>结束时间</th><th>事件描述</th><th>负责人</th><th>关注部门</th><th>发版清单</th><th>同步状态</th></tr></thead>
          <tbody>
            <tr v-for="event in filteredAttributionEvents" :key="event.id">
              <td><strong>{{ event.title }}</strong><small class="event-record-id">{{ event.releaseWorkItem ? `${event.releaseEventTitle} · ${event.releaseWorkItem.type}（共 ${event.releaseWorkItemCount} 项）` : event.id }}</small></td>
              <td>{{ event.releaseWorkItem?.type ?? event.category }}</td>
              <td>{{ event.source }}</td>
              <td class="event-impact-cell">{{ event.impactProduct }}</td>
              <td class="event-impact-cell">{{ event.impactVersion }}</td>
              <td class="event-date-cell">{{ event.eventDate }}</td>
              <td class="event-date-cell">{{ event.eventEndDate }}</td>
              <td class="event-description-cell"><span>{{ event.note }}</span></td>
              <td class="event-owner-cell">{{ event.owner }}</td>
              <td class="event-department-cell"><div class="event-department-list"><span v-for="department in event.watchDepartments" :key="department">{{ department }}</span></div></td>
              <td><template v-if="!event.releaseWorkItem && event.category === '版本与 SDK'"><template v-if="event.id === 'EVT-004'"><span class="release-counts">{{ selectedReleaseWorkCounts.requirements }} 项需求 · {{ selectedReleaseWorkCounts.defects }} 项缺陷</span><ElButton link type="primary" @click="openReleaseDetails">查看清单</ElButton></template><span v-else class="release-empty">—</span></template></td>
              <td><span class="sync-status"><i />{{ event.syncStatus }}</span></td>
            </tr>
            <tr v-if="!filteredAttributionEvents.length"><td colspan="12" class="attribution-empty">没有符合条件的事件</td></tr>
          </tbody>
        </table></div>
      </section>
    </template>

    <template v-else-if="activeModule === 'metrics'">
      <section class="panel attribution-list-panel core-metric-record-panel">
        <PanelHeader title="每日指标记录" description="每行记录一个日期的一项指标，包含产品、渠道、单位和数据来源，供归因看板生成指标趋势。" padding="18px" :border-bottom="false" />
        <div class="attribution-list-toolbar">
          <ElInput v-model="metricSearch" :prefix-icon="Search" clearable placeholder="搜索指标、产品、渠道或来源" />
          <ElSelect v-model="metricCategoryFilter" aria-label="按指标分类筛选"><ElOption label="全部分类" value="全部分类" /><ElOption v-for="category in ['活跃', '收入', '增长', '转化']" :key="category" :label="category" :value="category" /></ElSelect>
          <ElSelect v-model="coreRange" aria-label="选择每日记录周期"><ElOption v-for="item in dashboardRangeOptions" :key="item" :label="item" :value="item" /></ElSelect>
          <ElButton :icon="Filter" plain @click="openDashboardFilters('metrics')">筛选</ElButton>
          <span class="attribution-result-count">{{ filteredCoreMetricRecords.length }} 条记录</span>
        </div>
        <div class="attribution-table-wrap core-metric-record-table-wrap"><table class="attribution-table attribution-table--history"><thead><tr><th>日期</th><th>指标名称</th><th>分类</th><th>指标值</th><th>单位</th><th>产品</th><th>渠道</th><th>数据来源</th><th>更新时间</th></tr></thead>
          <tbody><tr v-for="record in paginatedCoreMetricRecords" :key="record.id"><td>{{ record.date }}</td><td><strong>{{ record.name }}</strong></td><td>{{ record.category }}</td><td><strong>{{ record.value }}</strong></td><td>{{ record.unit }}</td><td>{{ record.product }}</td><td>{{ record.channel }}</td><td>{{ record.source }}</td><td>{{ record.updatedAt }}</td></tr>
            <tr v-if="!filteredCoreMetricRecords.length"><td colspan="9" class="attribution-empty">没有符合条件的指标记录</td></tr></tbody>
        </table></div>
        <div v-if="filteredCoreMetricRecords.length > coreMetricPageSize" class="core-metric-pagination">
          <span>显示 {{ coreMetricPageStart }}–{{ coreMetricPageEnd }} 条，共 {{ filteredCoreMetricRecords.length }} 条</span>
          <ElPagination
            v-model:current-page="coreMetricPage"
            :page-size="coreMetricPageSize"
            :total="filteredCoreMetricRecords.length"
            layout="prev, pager, next"
            background
          />
        </div>
      </section>
    </template>
    <template v-else-if="activeModule === 'crash' || activeModule === 'anr'">
      <section class="bugly-filter-bar" aria-label="稳定性筛选条件">
        <div class="bugly-filter-field">
          <label>时间范围</label>
          <ElSelect v-model="stabilityInterval" aria-label="选择数据聚合间隔">
            <ElOption
              v-for="item in ['5 分钟聚合', '1 小时聚合', '按天聚合']"
              :key="item"
              :label="item"
              :value="item"
            />
          </ElSelect>
        </div>
        <div class="bugly-filter-field bugly-filter-field--period">
          <label>统计周期</label>
          <ElSelect v-model="stabilityPeriod" aria-label="选择统计周期">
            <ElOption
              v-for="item in ['最近 24 小时', '最近 7 天', '最近 14 天']"
              :key="item"
              :label="item"
              :value="item"
            />
          </ElSelect>
        </div>
        <div class="bugly-filter-field">
          <label>渠道</label>
          <ElSelect v-model="activeChannel" aria-label="筛选产品渠道">
            <ElOption v-for="channel in channelOptions" :key="channel" :label="channel" :value="channel" />
          </ElSelect>
        </div>
        <div class="bugly-filter-field bugly-filter-field--time">
          <label>时间口径</label>
          <ElSelect v-model="stabilityTimeField" aria-label="选择时间口径">
            <ElOption v-for="item in ['上报时间', '发生时间']" :key="item" :label="item" :value="item" />
          </ElSelect>
        </div>
        <div class="bugly-filter-field bugly-filter-field--version">
          <label>App 版本</label>
          <ElSelect v-model="activeVersion" aria-label="筛选 App 版本">
            <ElOption v-for="version in issueVersionOptions" :key="version" :label="version" :value="version" />
          </ElSelect>
        </div>
        <div class="bugly-compare">
          <span>对比</span>
          <ElCheckbox v-model="comparePreviousDay">前 1 天</ElCheckbox>
          <ElCheckbox v-model="comparePreviousWeek">前 1 周</ElCheckbox>
          <ElButton link type="primary">自定义</ElButton>
        </div>
        <div class="bugly-filter-actions">
          <ElButton link type="primary" @click="showUnassignedIssues">{{ unassignedTicketCount }} 单待指派</ElButton>
          <ElButton plain>导出</ElButton>
        </div>
      </section>

      <section class="bugly-metrics" aria-label="稳定性核心指标">
        <button
          v-for="metric in stabilityMetricCards"
          :key="metric.label"
          type="button"
          class="bugly-metric-card"
          :class="{ 'is-selected': selectedStabilityMetric === metric.label }"
          :aria-pressed="selectedStabilityMetric === metric.label"
          @click="selectedStabilityMetric = metric.label"
        >
          <span>{{ metric.label }} <i class="bugly-help">?</i></span>
          <strong>{{ metric.value }}</strong>
          <small
            :class="{
              'bugly-metric-change--good': metric.tone === 'good',
              'bugly-metric-change--bad': metric.tone === 'bad',
              'bugly-metric-change--neutral': metric.tone === 'neutral',
            }"
            >{{ metric.change }}</small
          >
        </button>
      </section>

      <section class="panel bugly-trend-panel">
        <PanelHeader
          :title="activeModule === 'anr' ? 'ANR 趋势' : '崩溃趋势'"
          description="点击趋势图可定位对应时间段的问题；支持当前周期与历史周期对照。"
          padding="18px"
        >
          <template #actions
            ><span class="bugly-current-metric">{{ selectedMetricCard.label }}</span></template
          >
        </PanelHeader>
        <div class="bugly-chart-toolbar">
          <div class="bugly-chart-modes" role="group" aria-label="趋势图展示方式">
            <button
              v-for="mode in ['百分比', '5 分钟', '累计']"
              :key="mode"
              type="button"
              :class="{ 'is-selected': stabilityChartMode === mode }"
              :aria-pressed="stabilityChartMode === mode"
              @click="stabilityChartMode = mode"
            >
              {{ mode }}
            </button>
          </div>
          <div class="bugly-chart-hint"><i>!</i>点击数据点可查看对应时间段的 Top 问题</div>
          <ElSelect v-model="stabilityGroup" class="bugly-group-select" aria-label="趋势图分组方式">
            <ElOption
              v-for="item in ['不分组', '按 App 版本', '按系统版本', '按机型']"
              :key="item"
              :label="item"
              :value="item"
            />
          </ElSelect>
        </div>
        <div class="bugly-chart-wrap">
          <InsightTrendChart
            :series="crashTrendSeries"
            :labels="stabilityChartLabels"
            :height="275"
            dense-labels
            show-single-legend
          />
        </div>
      </section>

      <section class="panel bugly-rankings-panel">
        <PanelHeader
          :title="activeModule === 'anr' ? 'ANR 排行榜' : '崩溃排行榜'"
          description="按当前筛选条件查看问题集中出现的版本、系统版本与设备机型。"
          padding="18px"
        >
          <template #actions>
            <span class="bugly-ticket-summary"
              >{{ openTicketCount }} 单未解决 · {{ unassignedTicketCount }} 单待指派</span
            >
          </template>
        </PanelHeader>
        <div class="bugly-ranking-filters">
          <label class="bugly-ranking-filter-field bugly-ranking-filter-field--date">
            <span>日期</span>
            <ElDatePicker
              v-model="rankingDate"
              type="date"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              aria-label="筛选排行榜日期"
            />
          </label>
          <ElSelect v-model="rankingTimeField" class="bugly-ranking-time-select" aria-label="排行榜时间口径">
            <ElOption label="上报时间" value="上报时间" />
            <ElOption label="首次发生时间" value="首次发生时间" />
          </ElSelect>
          <label class="bugly-ranking-filter-field bugly-ranking-filter-field--version">
            <span>App 版本</span>
            <ElSelect v-model="rankingAppVersion" aria-label="按 App 版本筛选排行榜">
              <ElOption
                v-for="version in rankingVersionOptions"
                :key="version"
                :label="version"
                :value="version"
              />
            </ElSelect>
          </label>
          <ElSelect v-model="rankingMetric" class="bugly-ranking-metric-select" aria-label="排行榜统计指标">
            <ElOption label="影响设备数" value="影响设备数" />
            <ElOption label="发生次数" value="发生次数" />
          </ElSelect>
        </div>
        <div class="bugly-ranking-grid">
          <article v-for="ranking in visibleStabilityRankings" :key="ranking.title" class="bugly-ranking-card">
            <header>
              <strong>{{ ranking.title }}</strong>
              <span>查看更多 <b>›</b></span>
            </header>
            <div class="bugly-ranking-column-labels">
              <span>{{ ranking.unit }}</span
              ><span>占比</span>
            </div>
            <div v-for="(item, index) in ranking.items" :key="item.name" class="bugly-ranking-row">
              <span class="bugly-rank-number" :class="{ 'is-top-three': index < 3 }">{{ index + 1 }}</span>
              <span class="bugly-ranking-name">{{ item.name }}</span>
              <div class="bugly-ranking-track">
                <i :style="{ width: String((rankingDisplayValue(item) / rankingMaximum(ranking)) * 100) + '%' }" />
              </div>
              <strong>{{ rankingDisplayValue(item).toLocaleString() }}</strong>
              <small>{{ item.rate }}</small>
            </div>
          </article>
        </div>
      </section>

      <section class="panel bugly-issues-panel">
        <PanelHeader
          :title="activeModule === 'anr' ? 'Top20 ANR 问题' : 'Top20 崩溃问题'"
          description="按影响设备数排序；点击问题查看堆栈摘要，在列表中直接指派负责人。"
          padding="18px"
        >
          <template #actions>
            <span class="raw-count"><i />{{ activeModule === 'anr' ? '420' : '1,535' }} 次发生</span>
            <ElButton plain>导出列表</ElButton>
          </template>
        </PanelHeader>
        <div class="bugly-issue-toolbar">
          <div class="bugly-filter-field bugly-filter-field--source">
            <label>数据来源</label>
            <ElSelect v-model="activeSource" aria-label="筛选数据来源">
              <ElOption
                v-for="source in ['全部来源', 'Bugly SDK', 'Firebase', 'Google Play']"
                :key="source"
                :label="source"
                :value="source"
              />
            </ElSelect>
          </div>
          <div class="bugly-filter-field bugly-filter-field--platform">
            <label>平台</label>
            <ElSelect v-model="activePlatform" aria-label="筛选平台">
              <ElOption
                v-for="platform in ['全部平台', 'Android', 'iOS']"
                :key="platform"
                :label="platform"
                :value="platform"
              />
            </ElSelect>
          </div>
          <ElSelect v-model="activeIssueStatus" class="issue-status-filter" aria-label="筛选工单状态">
            <ElOption
              v-for="status in ['全部状态', '待指派', '处理中', '待验证', '已解决']"
              :key="status"
              :label="status"
              :value="status"
            />
          </ElSelect>
          <ElInput
            v-model="issueSearch"
            class="issue-search"
            :prefix-icon="Search"
            placeholder="搜索问题、工单或负责人"
            clearable
          />
        </div>
        <div class="issue-table-wrap">
          <table class="issue-table bugly-issue-table">
            <thead>
              <tr>
                <th>#</th>
                <th>问题 / 堆栈摘要</th>
                <th>App 版本</th>
                <th>影响设备数</th>
                <th>影响设备占比</th>
                <th>设备波动</th>
                <th>发生次数</th>
                <th>负责人</th>
                <th>工单状态</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(issue, index) in visibleIssues"
                :key="issue.id"
                tabindex="0"
                @click="openIssue(issue)"
                @keydown.enter="openIssue(issue)"
              >
                <td class="bugly-rank-cell">{{ index + 1 }}</td>
                <td>
                  <div class="issue-primary-cell">
                    <span
                      class="issue-type-badge"
                      :class="issue.type === 'ANR' ? 'issue-type-badge--anr' : 'issue-type-badge--crash'"
                      >{{ issue.type }}</span
                    >
                    <span class="issue-primary-copy">
                      <strong class="issue-title">{{ issue.title }}</strong>
                      <small class="issue-ticket-line"
                        ><span class="ticket-id">{{ issue.ticketId }}</span
                        ><span>{{ issue.source }} · {{ issue.platform }}</span></small
                      >
                    </span>
                  </div>
                </td>
                <td>
                  <span class="version-pill">{{ issue.version }}</span>
                </td>
                <td>
                  <strong class="report-count">{{ issue.devices.toLocaleString() }}</strong>
                </td>
                <td>{{ issue.impactShare }}</td>
                <td :class="issue.change.startsWith('+') ? 'bugly-change-up' : 'bugly-change-down'">
                  {{ issue.change }}
                </td>
                <td>{{ issue.reports.toLocaleString() }}</td>
                <td @click.stop>
                  <ElSelect
                    v-model="issue.owner"
                    class="assignee-select"
                    size="small"
                    aria-label="指派工单负责人"
                    @change="assignIssue(issue)"
                  >
                    <ElOption label="待指派" value="未分配" />
                    <ElOption v-for="owner in ownerOptions" :key="owner" :label="owner" :value="owner" />
                  </ElSelect>
                </td>
                <td>
                  <span
                    class="status-pill"
                    :class="{
                      'status-pill--todo': issue.status === '待指派',
                      'status-pill--working': issue.status === '处理中',
                      'status-pill--verification': issue.status === '待验证',
                      'status-pill--fixed': issue.status === '已解决',
                    }"
                    >{{ issue.status }}</span
                  >
                </td>
              </tr>
              <tr v-if="!visibleIssues.length">
                <td colspan="9" class="empty-state">没有匹配的问题，调整筛选条件后再试。</td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="table-footer">
          <span>显示 {{ visibleIssues.length }} 条演示问题 · 按影响设备数排序 · 点击行查看堆栈和工单信息</span>
          <span class="pagination-demo">‹ <b>1</b> 2 3 … 4 ›</span>
        </footer>
      </section>
    </template>
  </PageContainer>

  <ElDrawer v-model="dashboardFilterOpen" :title="dashboardFilterTitle" size="360px">
    <div class="dashboard-filter-form">
      <label>渠道</label>
      <ElSelect v-model="dashboardFilterDraft.channel" multiple collapse-tags collapse-tags-tooltip placeholder="全部渠道" @change="updateDashboardSelection('channel', $event)">
        <ElOption label="全部渠道" value="全部渠道" />
        <ElOption v-for="channel in dashboardFilterChannelOptions" :key="channel" :label="channel" :value="channel" />
      </ElSelect>
      <template v-if="dashboardFilterTarget === 'operations'">
        <label>国家/地区</label>
        <ElSelect v-model="dashboardFilterDraft.country" multiple collapse-tags collapse-tags-tooltip filterable placeholder="全部国家/地区" @change="updateDashboardSelection('country', $event)">
          <ElOption v-for="country in countryOptions" :key="country" :label="country" :value="country" />
        </ElSelect>
        <label>事件类型</label>
        <ElCheckboxGroup v-model="dashboardFilterDraft.selected" class="dashboard-filter-checkboxes">
          <ElCheckbox v-for="item in eventTypeFilterOptions" :key="item.value" :label="item.value" :value="item.value">{{ item.label }}</ElCheckbox>
        </ElCheckboxGroup>
      </template>
      <template v-else-if="dashboardFilterTarget === 'metrics'">
        <label>平台</label>
        <ElSelect v-model="dashboardFilterDraft.platform" multiple collapse-tags collapse-tags-tooltip placeholder="全部平台" @change="updateDashboardSelection('platform', $event)">
          <ElOption label="全部平台" value="全部平台" />
          <ElOption v-for="platform in activeProductInfo.platforms" :key="platform" :label="platform" :value="platform" />
        </ElSelect>
        <label>国家/地区</label>
        <ElSelect v-model="dashboardFilterDraft.country" multiple collapse-tags collapse-tags-tooltip filterable placeholder="全部国家/地区" @change="updateDashboardSelection('country', $event)">
          <ElOption v-for="country in countryOptions" :key="country" :label="country" :value="country" />
        </ElSelect>
        <label>指标</label>
        <ElCheckboxGroup v-model="dashboardFilterDraft.selected" class="dashboard-filter-checkboxes">
          <ElCheckbox v-for="metric in metricOptions" :key="metric" :label="metric" :value="metric">{{ metric }}</ElCheckbox>
        </ElCheckboxGroup>
        <label>统计粒度</label>
        <ElSelect v-model="dashboardFilterDraft.groupBy"><ElOption label="按日期" value="按日期" /><ElOption label="按周" value="按周" /></ElSelect>
      </template>
      <template v-else>
        <label>稳定性指标</label>
        <ElCheckboxGroup v-model="dashboardFilterDraft.selected" class="dashboard-filter-checkboxes">
          <ElCheckbox v-for="metric in stabilityDashboardMetricOptions" :key="metric" :label="metric" :value="metric">{{ metric }}</ElCheckbox>
        </ElCheckboxGroup>
        <label>平台</label>
        <ElSelect v-model="dashboardFilterDraft.platform" multiple collapse-tags collapse-tags-tooltip placeholder="全部平台" @change="updateDashboardSelection('platform', $event)"><ElOption label="全部平台" value="全部平台" /><ElOption v-for="platform in ['Android', 'iOS']" :key="platform" :label="platform" :value="platform" /></ElSelect>
        <label>版本</label>
        <ElSelect v-model="dashboardFilterDraft.version"><ElOption v-for="version in issueVersionOptions" :key="version" :label="version" :value="version" /></ElSelect>
        <label>统计粒度</label>
        <ElSelect v-model="dashboardFilterDraft.granularity"><ElOption label="按天" value="按天" /><ElOption label="按小时" value="按小时" /></ElSelect>
      </template>
    </div>
    <template #footer><div class="dashboard-filter-footer"><ElButton @click="resetDashboardFilters">重置</ElButton><ElButton type="primary" @click="applyDashboardFilters">应用</ElButton></div></template>
  </ElDrawer>

  <ElDrawer v-model="releaseDrawer" :title="`版本 ${selectedRelease.version} 发版信息`" size="min(760px, 96vw)">
    <div class="release-detail-summary">
      <div><small>版本号</small><strong>{{ selectedRelease.version }}</strong></div>
      <div><small>发版时间</small><strong>{{ selectedRelease.releasedAt }}</strong></div>
      <div><small>版本工作周期</small><strong>{{ selectedRelease.cycleStart }} – 11/18</strong></div>
      <div><small>发布平台</small><strong>{{ selectedRelease.platform }}</strong></div>
      <div><small>发布环境</small><strong>{{ selectedRelease.environment }}</strong></div>
    </div>
    <div class="release-project-source"><span>关联项目</span><strong>{{ selectedRelease.sourceProject }}</strong><ElTag effect="plain" size="small">飞书项目</ElTag></div>
    <section class="release-work-section">
      <header><h3>发版清单</h3><ElTag effect="plain">{{ selectedRelease.workItems.length }} 项</ElTag></header>
      <section v-for="group in selectedReleaseWorkGroups" :key="group.type" class="release-work-group">
        <header class="release-work-group-heading"><strong>{{ group.type }}</strong><ElTag effect="plain" size="small">{{ group.items.length }} 项</ElTag></header>
        <div class="release-work-list-header" aria-hidden="true"><span>事项</span><span>负责人</span><span>排期</span></div>
        <ol class="release-work-list"><li v-for="item in group.items" :key="item.title">
          <span class="release-work-copy" :title="item.title">{{ item.title }}</span>
          <span class="release-work-owner">{{ item.owner }}</span>
          <small class="release-work-dates">{{ item.startLabel }} {{ item.startDate }} · {{ item.endLabel }} {{ item.endDate }}</small>
        </li></ol>
      </section>
    </section>
  </ElDrawer>

  <ElDialog
    v-model="productPickerOpen"
    class="product-picker-dialog"
    title="选择产品"
    width="min(1240px, calc(100vw - 48px))"
    top="5vh"
    :close-on-click-modal="false"
  >
    <div class="product-picker-page">
      <div class="product-picker-intro">
        <div>
          <h2>选择要查看的产品</h2>
          <p>搜索产品名称或编号，也可以按类型和平台筛选。</p>
        </div>
        <span class="product-result-count"
          >显示 {{ filteredProducts.length }} / {{ productOptions.length }} 个产品</span
        >
      </div>
      <div class="product-picker-toolbar">
        <ElInput
          v-model="productSearch"
          class="product-search"
          :prefix-icon="Search"
          placeholder="搜索产品名称、编号或类型"
          clearable
          aria-label="搜索产品"
        />
        <ElSelect v-model="productTypeFilter" aria-label="按类型筛选产品">
          <ElOption v-for="type in productTypeOptions" :key="type" :label="type" :value="type" />
        </ElSelect>
        <ElSelect v-model="productPlatformFilter" aria-label="按平台筛选产品">
          <ElOption v-for="platform in productPlatformOptions" :key="platform" :label="platform" :value="platform" />
        </ElSelect>
      </div>
      <div v-if="filteredProducts.length" class="product-card-grid">
        <button
          v-for="product in filteredProducts"
          :key="product.code"
          class="product-card"
          :class="{ 'is-current': activeProduct === product.name }"
          type="button"
          @click="selectProduct(product)"
        >
          <div class="product-card-heading">
            <span class="product-card-icon" :class="product.iconClass">{{ product.icon }}</span>
            <span class="product-card-name">
              <strong>{{ product.name }}</strong>
              <small>{{ product.code }}</small>
            </span>
            <ElTag v-if="activeProduct === product.name" type="success" effect="light" size="small">当前</ElTag>
          </div>
          <p class="product-card-description">{{ product.category }}</p>
          <div class="product-card-tags">
            <ElTag effect="plain" size="small">{{ product.type }}</ElTag>
            <ElTag v-for="platform in product.platforms" :key="platform" effect="plain" size="small">
              {{ platform }}
            </ElTag>
          </div>
          <div class="product-card-footer">
            <span
              ><strong>{{ product.channels.length }}</strong> 个渠道</span
            >
            <span class="product-connected"><i />已接入</span>
          </div>
        </button>
      </div>
      <div v-else class="product-empty">
        <strong>没有找到匹配的产品</strong>
        <span>调整搜索词或筛选条件后再试。</span>
        <ElButton type="primary" link @click="resetProductFilters"> 清除筛选 </ElButton>
      </div>
      <footer class="product-picker-footer">
        <span>选择产品后，运营归因、崩溃与 ANR 和性能数据将按当前产品展示。</span>
        <ElButton @click="productPickerOpen = false">取消</ElButton>
      </footer>
    </div>
  </ElDialog>

  <ElDrawer v-model="issueDrawer" title="问题详情与处理" size="520px">
    <template v-if="selectedIssue"
      ><div class="issue-drawer-heading">
        <span
          class="severity-pill"
          :class="`severity-pill--${selectedIssue.severity === '高' ? 'high' : selectedIssue.severity === '中' ? 'medium' : 'low'}`"
          ><i />{{ selectedIssue.severity }}优先级</span
        ><span class="ticket-drawer-id">{{ selectedIssue.ticketId }}</span
        ><span
          class="source-pill"
          :class="`source-pill--${selectedIssue.source === 'Bugly SDK' ? 'bugly' : selectedIssue.source === 'Firebase' ? 'firebase' : 'play'}`"
          >{{ selectedIssue.source }}</span
        >
      </div>
      <h3 class="drawer-issue-title">{{ selectedIssue.title }}</h3>
      <div class="issue-fact-grid">
        <div>
          <small>问题类型 / 版本</small><strong>{{ selectedIssue.type }} · {{ selectedIssue.version }}</strong>
        </div>
        <div>
          <small>平台</small><strong>{{ selectedIssue.platform }}</strong>
        </div>
        <div>
          <small>上报次数 / 影响设备</small
          ><strong>{{ selectedIssue.reports.toLocaleString() }} 次 · {{ selectedIssue.devices }} 台</strong>
        </div>
        <div>
          <small>最近发生</small><strong>{{ selectedIssue.updatedAt }}</strong>
        </div>
      </div>
      <div class="drawer-assignee-row">
        <div><small>工单负责人</small><span>指派后自动进入处理中</span></div>
        <ElSelect
          v-model="selectedIssue.owner"
          class="drawer-assignee-select"
          aria-label="指派工单负责人"
          @change="assignIssue(selectedIssue)"
        >
          <ElOption label="待指派" value="未分配" />
          <ElOption v-for="owner in ownerOptions" :key="owner" :label="owner" :value="owner" />
        </ElSelect>
      </div>
      <h4 class="drawer-section-title">堆栈摘要</h4>
      <pre class="stack-block">{{ selectedIssue.stack }}</pre>
      <div class="drawer-callout">
        <Warning /><span
          >此问题由
          {{ selectedIssue.source }}
          上报。原始记录保留来源、上报时间和设备信息；当前页面展示的是按堆栈归类后的演示摘要。</span
        >
      </div>
      <div class="drawer-actions">
        <ElButton plain @click="selectedIssue.status = '待验证'">标记待验证</ElButton
        ><ElButton type="primary" @click="markIssueFixed">标记已解决</ElButton>
      </div></template
    >
  </ElDrawer>
</template>

<style scoped lang="scss">
.analysis-note,
.panel,
.bottom-grid,
.stability-kpis,
.performance-grid,
.source-integrity-note,
.performance-footnote {
  min-width: 0;
}

.product-icon {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 12px;
  color: #fff;
  font-size: 18px;
  font-weight: 800;
  background: linear-gradient(140deg, #8888fa, #5355d7);
  box-shadow: 0 5px 14px #5b5ce233;
}

.meta-label {
  color: var(--text-tertiary);
  font-size: 11px;
}

.topbar-product-select {
  display: flex;
  width: 300px;
  max-width: 32vw;
  height: 42px;
  align-items: center;
  padding: 4px 10px 4px 7px;
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  color: var(--text-primary);
  background: var(--surface-panel);
  box-shadow: 0 8px 20px rgb(15 23 42 / 4%);
  cursor: pointer;
  gap: 10px;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard);
}

.topbar-product-select:hover,
.topbar-product-select:focus-visible {
  border-color: color-mix(in srgb, var(--brand-primary) 34%, var(--border-subtle));
  outline: none;
  box-shadow: 0 10px 24px rgb(15 23 42 / 7%);
}

.topbar-product-select .product-icon {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  border-radius: 9px;
  font-size: 15px;
}

.topbar-product-name {
  overflow: hidden;
  max-width: 145px;
  font-size: 13px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.topbar-product-channel {
  overflow: hidden;
  min-width: 0;
  color: var(--text-tertiary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.topbar-product-caret {
  margin-left: auto;
  flex: 0 0 auto;
  color: var(--text-tertiary);
}

.product-icon--neon,
.product-card-icon.product-icon--neon {
  background: linear-gradient(140deg, #f38cb2, #b4518c);
  box-shadow: 0 5px 14px #bc568c33;
}

.product-icon--pet,
.product-card-icon.product-icon--pet {
  background: linear-gradient(140deg, #77cba4, #3e9274);
  box-shadow: 0 5px 14px #3e927433;
}

.product-card-icon.product-icon--blue {
  background: linear-gradient(140deg, #75b6f4, #4277c4);
}

.product-card-icon.product-icon--gold {
  background: linear-gradient(140deg, #f0bc65, #be7c35);
}

.product-card-icon.product-icon--red {
  background: linear-gradient(140deg, #f17f7b, #be4d5b);
}

.product-card-icon.product-icon--violet {
  background: linear-gradient(140deg, #b49af4, #765bc4);
}

.product-card-icon.product-icon--teal {
  background: linear-gradient(140deg, #64c5be, #358f91);
}

.product-card-icon.product-icon--orange {
  background: linear-gradient(140deg, #f7a55e, #d66d42);
}

.product-card-icon.product-icon--cyan {
  background: linear-gradient(140deg, #6fc9dc, #3f84b1);
}

.product-card-icon.product-icon--green {
  background: linear-gradient(140deg, #8dc86e, #528e4f);
}

.product-card-icon.product-icon--pink {
  background: linear-gradient(140deg, #ed92bc, #b85891);
}

.toolbar-meta {
  display: flex;
  align-items: center;
  gap: 9px;
}

.channel-select {
  width: 208px;
}

.channel-select :deep(.el-select__wrapper) {
  min-height: 32px;
  padding: 0 10px;
  border: 1px solid var(--border-subtle);
  border-radius: 999px;
  box-shadow: none !important;
  background: var(--surface-panel);
}

.channel-select :deep(.el-select__selected-item) {
  color: var(--brand-primary);
  font-size: 12px;
}

:global(.product-picker-dialog .el-dialog) {
  display: flex;
  overflow: hidden;
  max-height: 90vh;
  flex-direction: column;
  border-radius: 16px;
}

:global(.product-picker-dialog .el-dialog__header) {
  margin-right: 0;
  padding: 20px 24px 15px;
  border-bottom: 1px solid var(--border-subtle);
  color: var(--text-primary);
  font-size: 17px;
  font-weight: 700;
}

:global(.product-picker-dialog .el-dialog__body) {
  overflow: auto;
  padding: 18px 24px 20px;
}

.product-picker-page {
  display: grid;
  gap: 16px;
}

.product-picker-intro {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
}

.product-picker-intro h2 {
  margin: 0;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 700;
}

.product-picker-intro p {
  margin: 5px 0 0;
  color: var(--text-tertiary);
  font-size: 12px;
}

.product-result-count {
  flex: 0 0 auto;
  color: var(--text-secondary);
  font-size: 11px;
}

.product-picker-toolbar {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(260px, 1fr) 190px 170px;
  gap: 10px;
}

.product-search {
  width: 100%;
}

.product-card-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.product-card {
  display: grid;
  min-width: 0;
  min-height: 188px;
  aspect-ratio: 1.5;
  padding: 14px;
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  text-align: left;
  background: var(--surface-panel);
  box-shadow: 0 2px 10px #191a2408;
  cursor: pointer;
  gap: 9px;
  transition:
    border-color var(--duration-fast),
    background var(--duration-fast),
    box-shadow var(--duration-fast);
}

.product-card:hover,
.product-card.is-current {
  border-color: #c9c9f5;
  background: #fbfaff;
  box-shadow: 0 4px 14px #5556cc12;
}

.product-card-heading {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 10px;
}

.product-card-icon {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 12px;
  color: #fff;
  font-size: 17px;
  font-weight: 800;
  background: linear-gradient(140deg, #8888fa, #5355d7);
  box-shadow: 0 4px 12px #5b5ce222;
}

.product-card-name {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 3px;
}

.product-card-name strong {
  overflow: hidden;
  color: var(--text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
}

.product-card-name small {
  color: var(--text-tertiary);
  font-size: 9px;
  font-variant-numeric: tabular-nums;
}

.product-card-description {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
}

.product-card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.product-card-tags :deep(.el-tag) {
  max-width: 100%;
}

.product-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-tertiary);
  font-size: 10px;
}

.product-card-footer strong {
  color: var(--text-secondary);
  font-weight: 700;
}

.product-connected {
  display: inline-flex;
  align-items: center;
  color: #388c62;
  gap: 5px;
}

.product-connected i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #49a779;
}

.product-empty {
  display: grid;
  min-height: 220px;
  align-content: center;
  justify-items: center;
  color: var(--text-tertiary);
  gap: 8px;
}

.product-empty strong {
  color: var(--text-primary);
  font-size: 13px;
}

.product-empty span {
  font-size: 11px;
}

.product-picker-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-tertiary);
  font-size: 10px;
  gap: 12px;
}

.range-control {
  display: flex;
  align-items: center;
  gap: 8px;
}

.range-control :deep(.el-button) {
  padding-right: 11px;
  padding-left: 11px;
}

.demo-tag {
  display: inline-flex;
  align-items: center;
  padding: 7px 10px;
  border: 1px solid #e6e3ff;
  border-radius: 999px;
  color: #6565ca;
  font-size: 11px;
  font-weight: 650;
  background: #f7f6ff;
  gap: 7px;
}

.demo-tag i,
.live-label i,
.timeline-footnote i,
.raw-count i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7e7df1;
}

.metric-card {
  position: relative;
  overflow: hidden;
  min-width: 0;
  min-height: 126px;
  padding: 14px 15px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-panel);
  box-shadow: 0 3px 14px #191a2410;
}

.metric-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--text-secondary);
  font-size: 12px;
}

.metric-mark {
  padding: 4px 6px;
  border-radius: 5px;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 0.04em;
}

.metric-mark.purple {
  color: #6868ce;
  background: #f0efff;
}

.metric-mark.green {
  color: #388d68;
  background: #eaf7f0;
}

.metric-mark.blue {
  color: #477bb6;
  background: #edf5ff;
}

.metric-mark.orange {
  color: #b47d3f;
  background: #fff4e7;
}

.metric-value {
  position: relative;
  z-index: 1;
  margin-top: 8px;
  color: var(--text-primary);
  font-size: 24px;
  font-weight: 750;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}

.metric-value span {
  margin-left: 2px;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 550;
  letter-spacing: 0;
}

.metric-foot {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  margin-top: 5px;
  color: var(--text-tertiary);
  font-size: 10px;
  gap: 8px;
}

.trend-up,
.trend-down {
  display: inline-flex;
  align-items: center;
  font-size: 10px;
  font-weight: 700;
  gap: 2px;
}

.trend-up {
  color: #318d63;
}

.trend-down {
  color: #d08443;
}

.trend-up :deep(svg),
.trend-down :deep(svg) {
  width: 12px;
}

.sparkline {
  position: absolute;
  right: 10px;
  bottom: 11px;
  display: flex;
  align-items: flex-end;
  width: 37%;
  height: 39px;
  opacity: 0.55;
  gap: 3px;
}

.sparkline i {
  flex: 1;
  border-radius: 3px 3px 0 0;
  background: #7777e5;
}

.sparkline--green i {
  background: #63b994;
}

.sparkline--blue i {
  background: #72a4d8;
}

.sparkline--orange i {
  background: #e4ad68;
}

.metric-card--health {
  padding: 14px;
}

.health-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #3caa78;
  box-shadow: 0 0 0 4px #3caa781c;
}

.health-value {
  margin-top: 11px;
  color: #318d63;
  font-size: 17px;
  font-weight: 750;
}

.health-value small {
  margin-left: 7px;
  color: var(--text-primary);
  font-size: 20px;
}

.health-foot {
  display: flex;
  margin-top: 8px;
  color: var(--text-secondary);
  font-size: 9px;
  gap: 9px;
}

.health-foot span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.health-foot i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}

.health-green {
  background: #39a77a;
}

.health-orange {
  background: #e3a24a;
}

.text-link {
  margin-top: 9px;
  padding: 0;
  border: 0;
  color: var(--brand-primary);
  font-size: 10px;
  background: transparent;
  cursor: pointer;
}

.text-link span {
  font-size: 14px;
}

.analysis-note {
  display: flex;
  align-items: center;
  margin-bottom: 14px;
  padding: 12px 15px;
  border: 1px solid #e4e5fb;
  border-radius: var(--radius-md);
  background: linear-gradient(100deg, #f5f6ff, #fff 72%);
  gap: 11px;
}

.analysis-icon {
  display: grid;
  width: 31px;
  height: 31px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 9px;
  color: #6263cf;
  background: #e9eaff;
}

.analysis-icon :deep(svg) {
  width: 16px;
}

.analysis-copy {
  min-width: 0;
}

.analysis-copy-heading {
  display: flex;
  align-items: center;
  gap: 7px;
}

.analysis-copy-heading strong {
  color: #4246a9;
  font-size: 11px;
}

.ai-analysis-tag {
  padding: 2px 5px;
  border-radius: 4px;
  color: #7774d6;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.04em;
  background: #eeedff;
}

.analysis-copy p {
  margin: 3px 0 0;
  color: var(--text-secondary);
  font-size: 11px;
}

.analysis-period {
  margin-left: auto;
  color: var(--text-tertiary);
  font-size: 10px;
  white-space: nowrap;
}

.ai-analysis-panel {
  display: grid;
  align-items: stretch;
  margin-bottom: 14px;
  padding: 20px;
  border-color: #dfdffc;
  gap: 15px;
  background: linear-gradient(135deg, #f9f9ff, #fff 72%);
}

.ai-analysis-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.ai-analysis-head .analysis-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
}

.ai-analysis-head .analysis-copy {
  flex: 1;
}

.ai-analysis-panel .analysis-copy-heading strong {
  font-size: 14px;
}

.ai-analysis-panel .analysis-copy p {
  max-width: 1100px;
  font-size: 12px;
  line-height: 1.7;
}

.ai-insights-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ai-insights-heading strong {
  color: var(--text-primary);
  font-size: 12px;
}

.ai-insights-heading span {
  color: var(--text-tertiary);
  font-size: 10px;
}

.ai-insights-list {
  display: grid;
  gap: 8px;
}

.ai-insight-line {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.55;
  gap: 8px;
}

.ai-insight-line strong {
  color: var(--text-primary);
  font-weight: 650;
}

.ai-insight-line span {
  color: var(--text-tertiary);
}

.ai-insight-dot {
  width: 7px;
  height: 7px;
  flex: 0 0 auto;
  align-self: center;
  border-radius: 50%;
}

.ai-insight-dot--growth {
  background: #49a97e;
}

.ai-insight-dot--revenue {
  background: #e7a04d;
}

.ai-insight-dot--stability {
  background: #df626a;
}

.ai-recommendation {
  display: flex;
  align-items: flex-start;
  padding: 11px 13px;
  border-radius: 8px;
  gap: 10px;
  background: #f4f4ff;
}

.ai-recommendation strong {
  flex: 0 0 auto;
  color: #5353aa;
  font-size: 11px;
}

.ai-recommendation p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.6;
}

.panel {
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--surface-panel);
  box-shadow: var(--shadow-panel);
}

.timeline-panel {
  margin-bottom: 14px;
}

.timeline-panel :deep(.panel-header) {
  padding-bottom: 11px;
}

.timeline-panel :deep(.panel-header-copy) {
  flex: 1 1 340px;
}

.timeline-panel :deep(.panel-header-actions) {
  flex: 1 1 700px;
  min-width: 0;
}

.timeline-header-controls,
.performance-header-controls {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  width: 100%;
  gap: 10px;
}

.timeline-header-controls .toolbar-meta,
.performance-header-controls .toolbar-meta {
  gap: 6px;
}

.timeline-header-controls .channel-select,
.performance-header-controls .channel-select {
  width: 176px;
}

.timeline-header-controls .range-control,
.performance-header-controls .range-control {
  gap: 4px;
}

.timeline-header-controls .range-control :deep(.el-button),
.performance-header-controls .range-control :deep(.el-button) {
  padding-right: 8px;
  padding-left: 8px;
}

.timeline-panel :deep(.panel-header h2) {
  font-size: 15px;
}

.timeline-panel :deep(.description) {
  font-size: 11px;
}

.live-label {
  display: flex;
  align-items: center;
  color: var(--text-tertiary);
  font-size: 10px;
  gap: 6px;
}

.live-label i {
  background: #3ca778;
  box-shadow: 0 0 0 3px #3ca7781a;
}

.timeline-legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  padding: 0 20px 12px;
  color: var(--text-secondary);
  font-size: 10px;
  gap: 15px;
}

.timeline-legend-item {
  display: flex;
  align-items: center;
  padding: 3px 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  color: inherit;
  background: transparent;
  font: inherit;
  gap: 6px;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}

.timeline-legend-item:hover,
.timeline-legend-item.is-muted {
  background: var(--surface-soft);
}

.timeline-legend-item.is-muted {
  opacity: 0.45;
}

.timeline-legend-item:focus-visible {
  outline: 2px solid #7777e5;
  outline-offset: 2px;
}

.legend-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.legend-dot.purple {
  background: #7777e5;
}

.legend-dot.blue {
  background: #5d9de0;
}

.legend-dot.green {
  background: #49a97e;
}

.legend-dot.orange {
  background: #e7a04d;
}

.legend-dot.pink {
  background: #dc80a6;
}

.legend-dot.red {
  background: #df626a;
}

.legend-dot.amber {
  background: #e7a04d;
}

.event-chip--crash,
.event-chip--anr {
  z-index: 2;
  justify-content: center;
  height: 23px;
  padding: 0 8px;
  border-radius: 12px;
  box-shadow: 0 1px 4px #18233a12;
}

.event-chip--crash {
  color: #a83f48;
  background: #fdebed;
}

.event-chip--anr {
  color: #9a5b17;
  background: #fff2df;
}

.legend-help {
  margin-left: auto;
  color: var(--text-tertiary);
}

.timeline-grid {
  display: grid;
  padding: 0 20px 12px;
  grid-template-columns: var(--dashboard-axis-gutter, 190px) minmax(0, 1fr);
}

.timeline-gutter {
  display: flex;
  align-items: center;
  padding-right: 12px;
  border-right: 1px solid var(--border-subtle);
}

.timeline-axis-label {
  height: 29px;
  color: var(--text-tertiary);
  font-size: 10px;
}

.timeline-date-axis {
  position: relative;
  height: 29px;
  margin-left: 0;
  color: var(--text-tertiary);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.timeline-date-axis span {
  position: absolute;
  top: 8px;
  transform: translateX(-50%);
  white-space: nowrap;
}

.timeline-date-axis span:first-child {
  transform: none;
}

.timeline-date-axis span:last-child {
  transform: translateX(-100%);
}

.lane-title {
  min-height: 37px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: 10px;
  gap: 7px;
}

.lane-icon {
  width: 7px;
  height: 7px;
  border-radius: 3px;
  background: #7777e5;
}

.lane-icon--version {
  background: #5d9de0;
}

.lane-icon--growth {
  background: #49a97e;
}

.lane-icon--ads {
  background: #e7a04d;
}

.lane-icon--experiment {
  background: #dc80a6;
}

.lane-icon--stability {
  color: #df626a;
  background: #df626a;
}

.timeline-lane {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 37px;
  border-top: 1px solid var(--border-subtle);
}

.timeline-lane--stability {
  display: block;
  min-height: 88px;
  padding-top: 22px;
}

.stability-timeline-chart {
  position: relative;
  z-index: 1;
  width: 100%;
  min-height: 66px;
}

.stability-timeline-chart :deep(.chart-gridline) {
  stroke: transparent;
}

.stability-timeline-chart :deep(.chart-line) {
  stroke-width: 2.5;
}

.stability-timeline-chart :deep(.chart-marker) {
  r: 2.8;
}

.stability-peak {
  position: absolute;
  z-index: 2;
  top: -20px;
  padding: 2px 6px;
  transform: translateX(-50%);
  border: 1px solid currentcolor;
  border-radius: 10px;
  font-size: 9px;
  font-weight: 650;
  line-height: 1.25;
  white-space: nowrap;
  background: var(--surface-raised);
}

.stability-peak--crash {
  color: #b94750;
}

.stability-peak--anr {
  color: #a86620;
}

.timeline-weekend-band {
  position: absolute;
  z-index: 0;
  top: 0;
  bottom: 0;
  display: block;
  background: rgb(91 92 226 / 4%);
  pointer-events: none;
}

.day-gridline,
.chart-day-grid i {
  position: absolute;
  top: 0;
  height: 100%;
  border-left: 1px dashed var(--border-subtle);
  pointer-events: none;
}

.day-gridline {
  z-index: 1;
}

.event-chip {
  position: absolute;
  z-index: 1;
  display: flex;
  align-items: center;
  overflow: visible;
  height: 22px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  color: #5353aa;
  text-align: left;
  white-space: nowrap;
  font-size: 9px;
  font-weight: 650;
  background: #eeeefe;
  cursor: pointer;
  transition: filter var(--duration-fast);
  min-width: 18px;
}

.event-chip:hover {
  filter: brightness(0.96);
}

.event-chip-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.event-tooltip {
  display: grid;
  color: var(--text-primary);
  gap: 9px;
}

.event-tooltip-heading {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 8px;
}

.event-tooltip-heading strong {
  font-size: 13px;
  line-height: 1.45;
}

.event-tooltip-dot {
  width: 9px;
  height: 9px;
  flex: 0 0 auto;
  border-radius: 50%;
}

.event-tooltip-date {
  display: flex;
  align-items: center;
  color: var(--text-tertiary);
  font-size: 10px;
  gap: 5px;
}

.event-tooltip-date :deep(svg) {
  width: 12px;
  height: 12px;
}

.event-tooltip p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.6;
}

.event-tooltip-fact {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 8px;
  font-size: 10px;
  line-height: 1.5;
}

.event-tooltip-fact small {
  color: var(--text-tertiary);
}

.event-tooltip-fact span {
  color: var(--text-secondary);
}

.event-tooltip-release-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  padding: 7px 9px;
  border-radius: 7px;
  color: var(--text-tertiary);
  font-size: 10px;
  gap: 4px 8px;
  background: var(--surface-soft);
}

.event-tooltip-release-summary strong {
  color: var(--text-primary);
  font-size: 11px;
}

.event-tooltip-release-summary small {
  margin-left: auto;
  color: var(--text-secondary);
  font-size: 10px;
  white-space: nowrap;
}

:global(.timeline-event-popper.el-popper) {
  border-color: var(--border-subtle);
  box-shadow: 0 10px 32px #18233a1f;
}

.event-chip--version {
  color: #326fa9;
  border: 1px solid #d4e8fb;
  background: #eaf4ff;
  box-shadow: 0 2px 5px #326fa91c;
}

.event-chip--version::before {
  width: 6px;
  height: 6px;
  margin-right: 6px;
  border-radius: 50%;
  background: #4a91ce;
  box-shadow: 0 0 0 2px #4a91ce20;
  content: '';
}

.event-chip--growth {
  color: #26744f;
  background: #e7f6ee;
}

.event-chip--ads {
  color: #a46824;
  background: #fff2df;
}

.event-chip--experiment {
  color: #a45376;
  background: #faedf3;
}

.event-chip--stability {
  color: #b44950;
  background: #fcebed;
}

.event-pin {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 5px;
  border: 2px solid currentcolor;
  border-radius: 50%;
  vertical-align: 1px;
  background: #fff;
}

.metric-label {
  align-items: flex-start;
  flex-direction: column;
  justify-content: center;
  min-height: 180px;
  border-top: 1px solid var(--border-subtle);
  gap: 4px;
}

.metric-label strong {
  color: var(--text-primary);
  font-size: 10px;
}

.metric-label small {
  color: var(--brand-primary);
  font-size: 9px;
}

.timeline-chart-area {
  position: relative;
  overflow: hidden;
  min-width: 0;
  padding: 8px 0 0;
  border-top: 1px solid var(--border-subtle);
}

.chart-day-grid {
  position: absolute;
  inset: 0 0 20px;
  pointer-events: none;
}

.chart-day-grid i {
  height: 100%;
}

.metric-selector {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 2px;
  gap: 4px;
}

.metric-selector button {
  padding: 5px 8px;
  border: 1px solid transparent;
  border-radius: 5px;
  color: var(--text-tertiary);
  font-size: 9px;
  background: transparent;
  cursor: pointer;
}

.metric-selector button.is-selected {
  border-color: #e3e2ff;
  color: #5b5ce2;
  background: #f4f3ff;
}

.metric-selection-hint {
  margin-left: auto;
  color: var(--text-tertiary);
  font-size: 9px;
  white-space: nowrap;
}

.timeline-chart-area :deep(.chart-legend) {
  position: relative;
  z-index: 1;
  margin: 0 0 5px;
  gap: 4px 12px;
}

.timeline-chart-area :deep(.chart-legend span) {
  font-size: 9px;
  gap: 5px;
}

.timeline-chart-area :deep(.chart-svg) {
  position: relative;
  z-index: 1;
}

.timeline-chart-area :deep(.chart-gridline) {
  stroke: transparent;
}

.timeline-chart-area :deep(.chart-line) {
  stroke-width: 2.5;
}

.timeline-chart-area :deep(.chart-marker) {
  r: 2.6;
}

.timeline-chart-area :deep(.chart-axis-labels) {
  height: 16px;
  margin-top: 0;
  font-size: 9px;
}

.timeline-footnote {
  display: flex;
  justify-content: space-between;
  padding: 9px 20px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-tertiary);
  font-size: 9px;
}

.timeline-footnote span:first-child {
  display: flex;
  align-items: center;
  gap: 6px;
}

.timeline-footnote i {
  width: 5px;
  height: 5px;
  background: #4aa97b;
}

.bottom-grid {
  display: grid;
  grid-template-columns: 1.08fr 0.92fr;
  gap: 13px;
}

.bottom-grid .panel {
  min-height: 170px;
}

.change-list {
  padding: 0 18px 14px;
}

.change-row {
  display: flex;
  align-items: center;
  padding: 10px 0;
  border-top: 1px solid var(--border-subtle);
  gap: 10px;
}

.change-icon {
  display: grid;
  width: 26px;
  height: 26px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
}

.change-icon :deep(svg) {
  width: 13px;
}

.change-icon--green {
  color: #378a61;
  background: #e9f6ef;
}

.change-icon--orange {
  color: #bf7b34;
  background: #fff3e7;
}

.change-row > div {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.change-row strong {
  overflow: hidden;
  color: var(--text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 10px;
}

.change-row small {
  overflow: hidden;
  color: var(--text-tertiary);
  white-space: nowrap;
  font-size: 9px;
}

.change-date {
  margin-left: auto;
  color: var(--text-tertiary);
  font-size: 9px;
}

.source-list {
  padding: 0 18px 14px;
}

.source-list > div {
  display: flex;
  align-items: center;
  padding: 8px 0;
  border-top: 1px solid var(--border-subtle);
  gap: 9px;
}

.source-logo {
  display: grid;
  width: 25px;
  height: 25px;
  place-items: center;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 800;
}

.source-logo--blue {
  color: #4b81b7;
  background: #edf5ff;
}

.source-logo--purple {
  color: #6767cd;
  background: #efefff;
}

.source-list > div > span:nth-child(2) {
  display: grid;
  gap: 3px;
}

.source-list strong {
  color: var(--text-primary);
  font-size: 10px;
}

.source-list small {
  color: var(--text-tertiary);
  font-size: 9px;
}

.source-connected {
  margin-left: auto;
  color: #348a62;
  font-size: 9px;
  font-weight: 600;
}

.module-intro {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin: 20px 2px 16px;
  gap: 20px;
}

.module-intro .eyebrow {
  margin: 0 0 5px;
  color: var(--brand-primary);
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 0.09em;
}

.module-intro h2 {
  margin: 0;
  color: var(--text-primary);
  font-size: 20px;
}

.module-intro p {
  margin: 5px 0 0;
  color: var(--text-secondary);
  font-size: 11px;
}

.module-intro-actions {
  display: flex;
  gap: 8px;
}

.source-select {
  width: 148px;
}

.stability-intro .module-intro-actions {
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.stability-filter-select {
  width: 136px;
}

.stability-platform-select {
  width: 118px;
}

.stability-kpis {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  margin-bottom: 14px;
  gap: 10px;
}

.stability-kpis .metric-card {
  display: flex;
  min-height: 106px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 6px;
}

.stability-kpis .metric-card > span {
  color: var(--text-tertiary);
  font-size: 10px;
}

.stability-kpis .metric-card > strong {
  color: var(--text-primary);
  font-size: 22px;
  font-weight: 740;
  font-variant-numeric: tabular-nums;
}

.stability-kpis .metric-card > strong small {
  font-size: 11px;
  font-weight: 550;
}

.stability-kpis .metric-card > small {
  color: var(--text-tertiary);
  font-size: 9px;
}

.stability-kpis .metric-card > small.trend-up {
  color: #318d63;
}

.stability-kpis .metric-card > small.trend-down {
  color: #d08443;
}

.metric-card--cluster {
  background: linear-gradient(135deg, #f5f5ff, #fff);
}

.chart-filter {
  color: var(--text-tertiary);
  font-size: 10px;
}

.chart-filter b {
  margin-left: 4px;
  color: var(--text-secondary);
  font-weight: 650;
}

.stability-chart-panel {
  min-width: 0;
}

.stability-chart-wrap {
  padding: 0 18px 14px;
}

.chart-side-labels {
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  height: 155px;
  color: var(--text-tertiary);
  font-size: 9px;
}

.stability-chart-wrap :deep(.chart-legend) {
  margin-bottom: 8px;
}

.stability-chart-wrap :deep(.chart-line) {
  stroke-width: 2.5;
}

.stability-overview-grid {
  display: grid;
  margin-bottom: 14px;
  grid-template-columns: minmax(0, 1.65fr) minmax(320px, 0.9fr);
  gap: 12px;
}

.trend-switch {
  display: inline-flex;
  padding: 3px;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  background: var(--surface-soft);
  gap: 2px;
}

.trend-switch button {
  padding: 5px 9px;
  border: 0;
  border-radius: 6px;
  color: var(--text-tertiary);
  font-size: 10px;
  background: transparent;
  cursor: pointer;
}

.trend-switch button.is-selected {
  color: var(--brand-primary);
  background: var(--surface-panel);
  box-shadow: 0 1px 3px #1a244010;
}

.work-queue-panel {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.queue-unassigned {
  padding: 4px 8px;
  border-radius: 999px;
  color: #b36e25;
  font-size: 9px;
  font-weight: 650;
  background: #fff4e5;
}

.ticket-queue-list {
  display: grid;
  padding: 0 14px;
  gap: 8px;
}

.ticket-queue-item {
  display: grid;
  width: 100%;
  padding: 10px 11px;
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  color: var(--text-primary);
  text-align: left;
  background: var(--surface-panel);
  cursor: pointer;
  gap: 6px;
  transition:
    border-color var(--duration-fast),
    background var(--duration-fast);
}

.ticket-queue-item:hover {
  border-color: color-mix(in srgb, var(--brand-primary) 30%, var(--border-subtle));
  background: color-mix(in srgb, var(--brand-primary) 3%, var(--surface-panel));
}

.ticket-queue-topline,
.ticket-queue-owner {
  display: flex;
  align-items: center;
  gap: 7px;
}

.ticket-queue-topline .severity-pill {
  margin-left: auto;
}

.ticket-id {
  color: var(--text-tertiary);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 9px;
  font-weight: 600;
}

.ticket-queue-item > strong {
  overflow: hidden;
  color: var(--text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 10px;
  font-weight: 650;
}

.ticket-queue-context {
  color: var(--text-tertiary);
  font-size: 9px;
}

.ticket-queue-owner {
  padding-top: 6px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: 9px;
}

.assignee-avatar {
  display: grid;
  width: 21px;
  height: 21px;
  place-items: center;
  border-radius: 50%;
  color: #4f58aa;
  font-size: 9px;
  font-weight: 700;
  background: #eef0ff;
}

.assignee-avatar.is-unassigned {
  color: #ad762b;
  background: #fff2dc;
}

.ticket-queue-owner .status-pill {
  margin-left: auto;
}

.work-queue-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
  padding: 10px 16px 12px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-tertiary);
  font-size: 9px;
}

.issues-panel {
  margin-bottom: 12px;
}

.raw-count {
  display: flex;
  align-items: center;
  color: var(--text-secondary);
  font-size: 10px;
  gap: 6px;
}

.raw-count i {
  background: #4ba87b;
}

.issue-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px 12px;
  gap: 12px;
}

.issue-type-tabs,
.issue-toolbar-filters {
  display: flex;
  align-items: center;
  gap: 6px;
}

.issue-type-tabs button {
  display: inline-flex;
  align-items: center;
  padding: 7px 10px;
  border: 1px solid transparent;
  border-radius: 7px;
  color: var(--text-secondary);
  font-size: 10px;
  background: transparent;
  cursor: pointer;
  gap: 7px;
}

.issue-type-tabs button.is-selected {
  border-color: #e3e2ff;
  color: var(--brand-primary);
  background: #f4f3ff;
}

.issue-type-tabs small {
  color: var(--text-tertiary);
  font-size: 9px;
}

.issue-status-filter {
  width: 120px;
}

.issue-search {
  width: 205px;
}

.issue-table-wrap {
  overflow-x: auto;
}

.issue-table {
  min-width: 1080px;
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}

.issue-table th {
  padding: 10px 12px;
  color: var(--text-tertiary);
  text-align: left;
  font-size: 9px;
  font-weight: 600;
  background: var(--surface-soft);
}

.issue-table td {
  padding: 12px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: 10px;
}

.issue-table tbody tr {
  cursor: pointer;
  transition: background var(--duration-fast);
}

.issue-table tbody tr:hover {
  background: color-mix(in srgb, var(--brand-primary) 4%, transparent);
}

.issue-table td:first-child,
.issue-table th:first-child {
  padding-left: 18px;
}

.issue-title {
  display: block;
  max-width: 390px;
  overflow: hidden;
  color: var(--text-primary);
  text-overflow: ellipsis;
  font-size: 10px;
  font-weight: 650;
}

.issue-primary-cell {
  display: flex;
  align-items: center;
  min-width: 350px;
  gap: 10px;
}

.issue-type-badge {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 9px;
  font-size: 9px;
  font-weight: 700;
}

.issue-type-badge--crash {
  color: #c3545c;
  background: #fff0f1;
}

.issue-type-badge--anr {
  color: #a96a25;
  background: #fff4e5;
}

.issue-primary-copy {
  display: grid;
  min-width: 0;
  gap: 5px;
}

.issue-ticket-line {
  display: flex;
  align-items: center;
  color: var(--text-tertiary);
  font-size: 9px;
  gap: 8px;
}

.version-platform-cell {
  display: grid;
  gap: 4px;
}

.version-platform-cell strong,
.report-count {
  color: var(--text-primary);
  font-size: 10px;
  font-weight: 650;
}

.version-platform-cell small,
.device-count {
  color: var(--text-tertiary);
  font-size: 9px;
}

.device-count {
  display: block;
  margin-top: 4px;
}

.assignee-select {
  width: 112px;
}

.assignee-select :deep(.el-input__wrapper) {
  box-shadow: 0 0 0 1px var(--border-subtle) inset;
}

.stack-preview {
  display: block;
  max-width: 300px;
  overflow: hidden;
  margin-top: 5px;
  color: var(--text-tertiary);
  text-overflow: ellipsis;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 9px;
}

.source-pill,
.version-pill,
.status-pill,
.severity-pill {
  display: inline-flex;
  align-items: center;
  min-height: 20px;
  padding: 3px 7px;
  border-radius: 5px;
  font-size: 9px;
  font-weight: 650;
}

.source-pill--bugly {
  color: #b85c3a;
  background: #fff1eb;
}

.source-pill--firebase {
  color: #986817;
  background: #fff7dd;
}

.source-pill--play {
  color: #38835d;
  background: #eaf6ef;
}

.version-pill {
  color: var(--text-secondary);
  background: var(--surface-soft);
}

.severity-pill {
  gap: 5px;
}

.severity-pill i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentcolor;
}

.severity-pill--high {
  color: #d85862;
  background: #fff0f1;
}

.severity-pill--medium {
  color: #c08032;
  background: #fff5e8;
}

.severity-pill--low {
  color: #3c9266;
  background: #ebf7f0;
}

.status-pill--todo {
  color: #946f31;
  background: #fff7e8;
}

.status-pill--working {
  color: #5863bc;
  background: #f0f1ff;
}

.status-pill--fixed {
  color: #388c62;
  background: #eaf6ef;
}

.status-pill--verification {
  color: #487ba9;
  background: #edf5ff;
}

.table-footer {
  display: flex;
  justify-content: space-between;
  padding: 11px 18px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-tertiary);
  font-size: 9px;
}

.pagination-demo {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pagination-demo b {
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 5px;
  color: #fff;
  background: var(--brand-primary);
}

.empty-state {
  text-align: center !important;
  color: var(--text-tertiary) !important;
}

.source-integrity-note,
.performance-footnote {
  display: flex;
  align-items: center;
  padding: 12px 14px;
  border: 1px solid #e0efe7;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: 10px;
  background: #f4faf6;
  gap: 8px;
}

.source-integrity-note :deep(svg),
.performance-footnote :deep(svg) {
  width: 15px;
  flex: 0 0 auto;
  color: #368b61;
}

.source-integrity-note strong {
  margin-right: 7px;
  color: #33865e;
}

.performance-kpis .metric-card {
  min-height: 106px;
}

.performance-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(260px, 0.8fr);
  margin-bottom: 14px;
  gap: 12px;
}

.performance-chart {
  padding: 0 20px 14px;
}

.performance-health-panel {
  min-height: 250px;
}

.health-score {
  display: flex;
  align-items: center;
  padding: 8px 19px 16px;
  gap: 14px;
}

.score-ring {
  display: grid;
  width: 68px;
  height: 68px;
  flex: 0 0 auto;
  align-content: center;
  justify-items: center;
  border: 5px solid #e7f5ed;
  border-right-color: #55ac7e;
  border-top-color: #55ac7e;
  border-radius: 50%;
  background: #fbfefc;
}

.score-ring strong {
  color: var(--text-primary);
  font-size: 20px;
}

.score-ring small {
  color: var(--text-tertiary);
  font-size: 8px;
}

.score-status {
  display: flex;
  align-items: center;
  color: #348d62;
  font-size: 11px;
  font-weight: 700;
  gap: 6px;
}

.score-status i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #49a779;
}

.health-score > div:last-child > small {
  display: block;
  margin-top: 6px;
  color: var(--text-tertiary);
  font-size: 9px;
}

.health-checks {
  padding: 0 19px;
}

.health-checks > div {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: 9px;
}

.health-checks > div span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.health-checks b {
  color: var(--text-primary);
  font-size: 9px;
}

.check-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.check-dot.green {
  background: #49a779;
}

.check-dot.orange {
  background: #e2a04a;
}

.check-dot.red {
  background: #e36872;
}

.bottleneck-panel {
  margin-bottom: 12px;
}

.bottleneck-list {
  padding: 0 18px 12px;
}

.bottleneck-row {
  display: grid;
  align-items: center;
  min-height: 54px;
  border-top: 1px solid var(--border-subtle);
  grid-template-columns: 25px minmax(210px, 1.35fr) minmax(70px, 0.8fr) 72px 55px;
  gap: 12px;
}

.rank {
  color: var(--text-tertiary);
  font-size: 10px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}

.rank--one {
  color: #d18d3c;
}

.bottleneck-info {
  display: grid;
  gap: 4px;
}

.bottleneck-info strong {
  color: var(--text-primary);
  font-size: 10px;
}

.bottleneck-info small {
  color: var(--text-tertiary);
  font-size: 9px;
}

.bottleneck-bar {
  height: 5px;
  border-radius: 99px;
  background: var(--surface-soft);
}

.bottleneck-bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #8585ea, #b1a5eb);
}

.bottleneck-row > b {
  color: var(--text-secondary);
  font-size: 9px;
  font-weight: 600;
}

.priority-pill {
  padding: 4px 6px;
  border-radius: 5px;
  color: #c95e66;
  text-align: center;
  font-size: 8px;
  background: #fff0f1;
}

.priority-pill--medium {
  color: #ae7a35;
  background: #fff6e8;
}

.performance-footnote {
  border-color: #e4e5fb;
  background: #f7f7ff;
}

.performance-footnote :deep(svg) {
  color: #6668ce;
}

.drawer-event-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.drawer-event-title strong {
  color: var(--text-primary);
  font-size: 16px;
}

.drawer-event-dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
}

.drawer-description {
  margin: 13px 0 20px;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.6;
}

.drawer-facts {
  display: grid;
  gap: 0;
}

.drawer-facts > div {
  display: grid;
  padding: 14px 0;
  border-top: 1px solid var(--border-subtle);
  gap: 6px;
}

.drawer-facts small,
.issue-fact-grid small {
  color: var(--text-tertiary);
  font-size: 11px;
}

.drawer-facts strong,
.issue-fact-grid strong {
  color: var(--text-primary);
  font-size: 12px;
}

.drawer-callout {
  display: flex;
  margin-top: 20px;
  padding: 12px;
  border: 1px solid #e5e5fa;
  border-radius: 10px;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.6;
  background: #f7f7ff;
  gap: 9px;
}

.drawer-callout :deep(svg) {
  width: 16px;
  flex: 0 0 auto;
  color: #6465cc;
}

.issue-drawer-heading {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ticket-drawer-id {
  margin-right: auto;
  color: var(--text-tertiary);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10px;
}

.drawer-issue-title {
  margin: 15px 0;
  color: var(--text-primary);
  font-size: 16px;
  line-height: 1.5;
}

.issue-fact-grid {
  display: grid;
  padding: 12px;
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  background: var(--surface-soft);
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.issue-fact-grid > div {
  display: grid;
  gap: 5px;
}

.drawer-assignee-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding: 12px;
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  gap: 12px;
}

.drawer-assignee-row > div {
  display: grid;
  gap: 4px;
}

.drawer-assignee-row small {
  color: var(--text-primary);
  font-size: 11px;
  font-weight: 650;
}

.drawer-assignee-row span {
  color: var(--text-tertiary);
  font-size: 9px;
}

.drawer-assignee-select {
  width: 144px;
}

.drawer-section-title {
  margin: 20px 0 9px;
  color: var(--text-primary);
  font-size: 12px;
}

.stack-block {
  overflow: auto;
  padding: 13px;
  border-radius: 9px;
  color: #d9e1f5;
  background: #202535;
  font-size: 10px;
  line-height: 1.65;
  white-space: pre-wrap;
}

.drawer-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
  gap: 8px;
}

@media (width <= 1120px) {
  .dashboard-panel {
    --dashboard-axis-gutter: 82px;
  }

  .timeline-panel :deep(.panel-header),
  .performance-trend-panel :deep(.panel-header) {
    flex-wrap: wrap;
  }

  .timeline-panel :deep(.panel-header-actions),
  .performance-trend-panel :deep(.panel-header-actions) {
    flex: 1 1 100%;
    justify-content: flex-start;
  }

  .timeline-header-controls,
  .performance-header-controls {
    justify-content: flex-start;
  }

  .text-link {
    position: absolute;
    right: 14px;
    bottom: 12px;
  }

  .stability-kpis {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .stability-overview-grid {
    grid-template-columns: minmax(0, 1.3fr) minmax(290px, 0.9fr);
  }

  .bottleneck-row {
    grid-template-columns: 22px minmax(190px, 1.3fr) minmax(50px, 0.6fr) 68px 52px;
    gap: 8px;
  }
}

@media (width <= 980px) {
  .product-card-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .product-card {
    aspect-ratio: auto;
  }

  .product-picker-toolbar {
    grid-template-columns: minmax(0, 1fr) 160px 140px;
  }

  .stability-overview-grid {
    grid-template-columns: 1fr;
  }
}

@media (width <= 760px) {
  :global(.product-picker-dialog .el-dialog) {
    width: calc(100vw - 24px) !important;
    max-height: 94vh;
    margin-top: 3vh !important;
  }

  :global(.product-picker-dialog .el-dialog__header) {
    padding: 16px 16px 12px;
  }

  :global(.product-picker-dialog .el-dialog__body) {
    padding: 14px 16px 16px;
  }

  .product-picker-intro {
    align-items: flex-start;
    flex-direction: column;
  }

  .product-picker-toolbar {
    grid-template-columns: 1fr 1fr;
  }

  .product-search {
    grid-column: span 2;
  }

  .product-card-grid {
    grid-template-columns: 1fr;
  }

  .product-card {
    min-height: 166px;
  }

  .product-picker-footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .product-toolbar {
    flex-wrap: wrap;
    gap: 10px;
  }

  .timeline-header-controls .toolbar-meta,
  .performance-header-controls .toolbar-meta {
    width: 100%;
    justify-content: space-between;
  }

  .timeline-header-controls .channel-select,
  .performance-header-controls .channel-select {
    width: min(100%, 240px);
  }

  .timeline-header-controls .range-control,
  .performance-header-controls .range-control {
    width: 100%;
    overflow-x: auto;
  }

  .range-control :deep(.el-button) {
    padding-right: 8px;
    padding-left: 8px;
  }

  .analysis-note {
    align-items: flex-start;
  }

  .analysis-period {
    display: none;
  }

  .ai-recommendation {
    flex-direction: column;
  }

  .timeline-grid {
    padding-right: 12px;
    padding-left: 12px;
  }

  .metric-breakdown-controls {
    padding-right: 12px;
    padding-left: 12px;
  }

  .metric-breakdown-controls > span {
    display: none;
  }

  .metric-breakdown-row {
    padding-right: 12px;
    padding-left: 12px;
  }

  .metric-breakdown-meta {
    padding-right: 7px;
  }

  .metric-breakdown-legend-item {
    grid-template-columns: 6px minmax(0, 1fr) auto;
  }

  .metric-breakdown-chart :deep(.chart-axis-labels) {
    font-size: 8px;
  }

  .timeline-legend {
    padding-right: 12px;
    padding-left: 12px;
    gap: 9px;
  }

  .timeline-legend-item {
    font-size: 9px;
  }

  .legend-dot.red {
    background: #df626a;
  }

  .legend-help {
    display: none;
  }

  .timeline-gutter {
    padding-right: 7px;
    font-size: 9px;
  }

  .timeline-date-axis,
  .timeline-date-axis span {
    font-size: 8px;
  }

  .event-chip {
    padding: 0 4px;
    font-size: 8px;
  }

  .timeline-footnote {
    padding-right: 12px;
    padding-left: 12px;
    font-size: 8px;
    gap: 10px;
  }

  .bottom-grid,
  .performance-grid {
    grid-template-columns: 1fr;
  }

  .module-intro {
    align-items: flex-start;
    flex-direction: column;
  }

  .module-intro-actions {
    width: 100%;
    flex-wrap: wrap;
  }

  .stability-intro .module-intro-actions {
    justify-content: flex-start;
  }

  .stability-filter-select {
    width: min(150px, calc(50vw - 30px));
  }

  .stability-platform-select {
    width: min(125px, calc(50vw - 30px));
  }

  .issue-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .issue-toolbar-filters {
    width: 100%;
  }

  .issue-search {
    flex: 1;
    width: auto;
  }

  .work-queue-panel {
    min-height: unset;
  }

  .stability-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stability-kpis .metric-card:last-child {
    grid-column: span 2;
  }

  .issue-table {
    min-width: 900px;
  }

  .bottleneck-row {
    grid-template-columns: 22px minmax(155px, 1fr) 62px;
    gap: 8px;
  }

  .bottleneck-bar,
  .priority-pill {
    display: none;
  }

  .bottleneck-row > b {
    font-size: 8px;
  }

  .bottleneck-info strong {
    font-size: 9px;
  }

  .bottleneck-info small {
    font-size: 8px;
  }

  .table-footer {
    font-size: 8px;
  }

  .source-integrity-note {
    align-items: flex-start;
    line-height: 1.5;
  }
}

.bugly-filter-bar {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  margin-bottom: 12px;
  padding: 12px 14px;
  border: 1px solid #e5ebf5;
  border-radius: 8px;
  background: #fff;
  gap: 12px;
}

.bugly-filter-field {
  display: grid;
  min-width: 130px;
  gap: 5px;
}

.bugly-filter-field--period {
  min-width: 160px;
}

.bugly-filter-field--time {
  min-width: 110px;
}

.bugly-filter-field--version {
  min-width: 148px;
}

.bugly-filter-field label {
  color: #53647e;
  font-size: 10px;
  font-weight: 600;
}

.bugly-filter-field :deep(.el-select__wrapper),
.bugly-filter-field :deep(.el-input__wrapper),
.bugly-group-select :deep(.el-select__wrapper) {
  min-height: 34px;
  background: #f1f5fb;
  box-shadow: none;
}

.bugly-compare {
  display: flex;
  align-items: center;
  min-height: 34px;
  padding-left: 4px;
  color: #42536f;
  gap: 9px;
}

.bugly-compare > span {
  font-size: 11px;
  font-weight: 650;
}

.bugly-compare :deep(.el-checkbox) {
  margin-right: 0;
}

.bugly-compare :deep(.el-checkbox__label) {
  padding-left: 5px;
  color: #42536f;
  font-size: 10px;
}

.bugly-filter-actions {
  display: flex;
  align-items: center;
  margin-left: auto;
  gap: 7px;
}

.bugly-metrics {
  display: grid;
  margin-bottom: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.bugly-metric-card {
  display: flex;
  min-width: 0;
  min-height: 94px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 13px 16px;
  border: 1px solid transparent;
  border-radius: 6px;
  color: #263852;
  text-align: left;
  background: #eff5ff;
  cursor: pointer;
  transition:
    border-color var(--duration-fast),
    background var(--duration-fast);
}

.bugly-metric-card:hover {
  background: #eaf2ff;
}

.bugly-metric-card.is-selected {
  border-color: #3982ff;
  background: #f3f7ff;
  box-shadow: 0 0 0 1px #3982ff inset;
}

.bugly-metric-card > span {
  display: flex;
  align-items: center;
  color: #52647f;
  font-size: 11px;
  gap: 5px;
}

.bugly-help {
  display: inline-grid;
  width: 13px;
  height: 13px;
  place-items: center;
  border: 1px solid #8292aa;
  border-radius: 50%;
  color: #71819a;
  font-size: 9px;
  font-style: normal;
  font-weight: 700;
}

.bugly-metric-card > strong {
  margin-top: 5px;
  color: #233651;
  font-size: 23px;
  font-weight: 680;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.035em;
}

.bugly-metric-card > small {
  margin-top: 2px;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.bugly-metric-change--good {
  color: #10b981;
}

.bugly-metric-change--bad {
  color: #ee5960;
}

.bugly-metric-change--neutral {
  color: #8794a8;
}

.bugly-trend-panel,
.bugly-rankings-panel,
.bugly-issues-panel {
  margin-bottom: 12px;
  border-color: #e5eaf2;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(38 58 89 / 4%);
}

.bugly-current-metric,
.bugly-ticket-summary {
  color: #53647e;
  font-size: 10px;
}

.bugly-chart-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px 13px;
  gap: 10px;
}

.bugly-chart-modes {
  display: inline-flex;
  flex: 0 0 auto;
  border: 1px solid #d9e2ef;
  border-radius: 5px;
  background: #fff;
}

.bugly-chart-modes button {
  min-width: 64px;
  padding: 6px 10px;
  border: 0;
  border-right: 1px solid #e2e8f1;
  color: #52647e;
  font-size: 10px;
  background: transparent;
  cursor: pointer;
}

.bugly-chart-modes button:last-child {
  border-right: 0;
}

.bugly-chart-modes button.is-selected {
  color: #1769ff;
  background: #f2f7ff;
  box-shadow: 0 0 0 1px #3c82ff inset;
}

.bugly-chart-hint {
  display: flex;
  align-items: center;
  padding: 7px 12px;
  border-radius: 5px;
  color: #42536d;
  font-size: 10px;
  background: #fff5e9;
  gap: 8px;
}

.bugly-chart-hint i {
  display: grid;
  width: 14px;
  height: 14px;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-size: 9px;
  font-style: normal;
  font-weight: 800;
  background: #ed8a27;
}

.bugly-group-select {
  width: 132px;
  flex: 0 0 auto;
}

.bugly-chart-wrap {
  padding: 0 20px 16px;
}

.bugly-chart-wrap :deep(.chart-legend) {
  margin-bottom: 10px;
}

.bugly-chart-wrap :deep(.chart-line) {
  stroke-width: 2.5;
}

.bugly-chart-wrap :deep(.chart-gridline) {
  stroke: #dce5f1;
  stroke-dasharray: 0;
}

.bugly-chart-wrap :deep(.chart-axis-labels) {
  height: 22px;
  margin-top: 8px;
  color: #7787a0;
  font-size: 9px;
}

.bugly-ranking-filters {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  padding: 2px 18px 14px;
  gap: 10px;
}

.bugly-ranking-filter-field {
  display: grid;
  min-width: 190px;
  gap: 5px;
}

.bugly-ranking-filter-field > span {
  color: #5f6f84;
  font-size: 10px;
  font-weight: 600;
}

.bugly-ranking-filter-field--date {
  min-width: 200px;
}

.bugly-ranking-filter-field--version {
  min-width: 230px;
}

.bugly-ranking-filters .bugly-ranking-time-select {
  width: 145px;
}

.bugly-ranking-filters .bugly-ranking-metric-select {
  width: 190px;
  margin-left: auto;
}

.bugly-ranking-filters :deep(.el-select__wrapper),
.bugly-ranking-filters :deep(.el-input__wrapper) {
  min-height: 38px;
  background: #f1f4f8;
  box-shadow: none;
}

.bugly-ranking-grid {
  display: grid;
  padding: 0 16px 16px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.bugly-ranking-card {
  min-width: 0;
  min-height: 228px;
  padding: 14px;
  border: 1px solid #dce5f0;
  border-radius: 6px;
  background: #fff;
}

.bugly-ranking-card > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 15px;
  gap: 8px;
}

.bugly-ranking-card > header strong {
  color: #2c3d57;
  font-size: 12px;
  font-weight: 650;
}

.bugly-ranking-card > header span {
  color: #1769ff;
  font-size: 10px;
  white-space: nowrap;
}

.bugly-ranking-card > header b {
  font-size: 15px;
  font-weight: 500;
}

.bugly-ranking-column-labels {
  display: grid;
  margin-bottom: 7px;
  padding-left: 0;
  color: #8b97aa;
  font-size: 9px;
  grid-template-columns: 18px minmax(76px, 0.9fr) minmax(55px, 1fr) 39px 42px;
  gap: 7px;
  text-align: right;
}

.bugly-ranking-column-labels span:first-child {
  grid-column: 4;
}

.bugly-ranking-column-labels span:last-child {
  grid-column: 5;
}

.bugly-ranking-row {
  display: grid;
  align-items: center;
  min-height: 30px;
  grid-template-columns: 18px minmax(76px, 0.9fr) minmax(55px, 1fr) 39px 42px;
  gap: 7px;
}

.bugly-rank-number {
  display: grid;
  width: 16px;
  height: 16px;
  place-items: center;
  border-radius: 3px;
  color: #728198;
  font-size: 9px;
  background: #f0f3f8;
}

.bugly-rank-number.is-top-three {
  color: #fff;
  background: #4e83dc;
}

.bugly-ranking-name {
  overflow: hidden;
  color: #344660;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bugly-ranking-track {
  overflow: hidden;
  height: 7px;
  border-radius: 999px;
  background: #edf2f8;
}

.bugly-ranking-track i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #57a7f8;
}

.bugly-ranking-row > strong {
  color: #344660;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.bugly-ranking-row > small {
  color: #71819a;
  font-size: 9px;
  text-align: right;
}

.bugly-issue-toolbar {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  padding: 0 18px 12px;
  gap: 10px;
}

.bugly-issue-toolbar .bugly-filter-field {
  min-width: 125px;
}

.bugly-issue-toolbar .issue-status-filter {
  margin-left: auto;
}

.bugly-issue-toolbar .issue-search {
  width: 235px;
}

.bugly-issue-table {
  min-width: 1310px;
}

.bugly-issue-table th {
  padding: 11px 10px;
  color: #66758d;
  font-size: 10px;
  font-weight: 600;
  background: #f6f8fb;
}

.bugly-issue-table td {
  padding: 12px 10px;
  font-size: 10px;
}

.bugly-issue-table .issue-primary-cell {
  min-width: 360px;
}

.bugly-issue-table .issue-title {
  max-width: 390px;
  font-size: 11px;
}

.bugly-rank-cell {
  color: #6e7f99 !important;
  font-weight: 650;
  text-align: center;
}

.bugly-change-up {
  color: #e05259 !important;
  font-weight: 650;
}

.bugly-change-down {
  color: #17a979 !important;
  font-weight: 650;
}

.dashboard-panel {
  --dashboard-axis-gutter: 190px;

  margin-bottom: 14px;
}

.dashboard-timebar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 14px;
  padding: 13px 16px;
  gap: 10px;
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  background: var(--surface-raised);
}

.dashboard-timebar > strong {
  margin-right: 3px;
  color: var(--text-primary);
  font-size: 12px;
}

.dashboard-timebar :deep(.el-date-editor) {
  width: 152px;
}

.dashboard-timebar-separator {
  color: var(--text-tertiary);
  font-size: 12px;
}

.dashboard-timebar-quick-ranges {
  display: flex;
  align-items: center;
  margin-left: auto;
  padding: 3px;
  gap: 2px;
  border-radius: 8px;
  background: #f4f5f8;
}

.dashboard-timebar-quick-ranges button {
  padding: 6px 9px;
  border: 0;
  border-radius: 6px;
  color: var(--text-secondary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
  background: transparent;
}

.dashboard-timebar-quick-ranges button.is-active {
  color: var(--primary-color, #5556d8);
  background: #fff;
  box-shadow: 0 1px 3px #18233a14;
}

.dashboard-panel-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-tertiary);
  font-size: 11px;
}

.dashboard-panel-actions > span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dashboard-chart {
  display: grid;
  min-width: 0;
  padding: 2px 20px 16px;
  grid-template-columns: var(--dashboard-axis-gutter, 190px) minmax(0, 1fr);
}

.dashboard-axis-spacer {
  position: relative;
  border-right: 1px solid var(--border-subtle);
}

.dashboard-axis-spacer > span {
  position: absolute;
  right: 12px;
  transform: translateY(-50%);
  color: var(--text-tertiary);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  white-space: nowrap;
}

.dashboard-metric-selector {
  padding: 0 20px 10px;
}

.metric-breakdown-controls {
  display: flex;
  min-height: 42px;
  align-items: center;
  flex-wrap: wrap;
  padding: 0 20px 10px;
  gap: 7px;
}

.metric-breakdown-controls > strong {
  margin-right: 4px;
  color: var(--text-secondary);
  font-size: 11px;
}

.metric-breakdown-controls > button {
  min-height: 27px;
  padding: 0 10px;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 11px;
  background: var(--surface-panel);
  cursor: pointer;
}

.metric-breakdown-controls > button.is-selected {
  border-color: color-mix(in srgb, var(--brand-primary) 30%, var(--border-subtle));
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 8%, var(--surface-panel));
}

.metric-breakdown-controls > span {
  margin-left: auto;
  color: var(--text-tertiary);
  font-size: 10px;
}

.metric-breakdown-row {
  display: grid;
  min-height: 252px;
  padding: 14px 20px 18px;
  border-top: 1px solid var(--border-subtle);
  grid-template-columns: var(--dashboard-axis-gutter, 190px) minmax(0, 1fr);
}

.metric-breakdown-meta {
  min-width: 0;
  padding: 7px 12px 0 0;
  border-right: 1px solid var(--border-subtle);
}

.metric-breakdown-meta h3 {
  margin: 0;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 700;
}

.metric-breakdown-meta > small {
  display: block;
  margin-top: 4px;
  color: var(--text-tertiary);
  font-size: 10px;
}

.metric-breakdown-legend {
  display: grid;
  max-height: 190px;
  margin-top: 10px;
  overflow: auto;
  gap: 5px;
}

.metric-breakdown-legend-item {
  display: grid;
  min-width: 0;
  align-items: center;
  color: var(--text-secondary);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  gap: 5px;
  grid-template-columns: 7px minmax(0, 1fr) auto;
}

.metric-breakdown-legend-item i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.metric-breakdown-legend-item > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metric-breakdown-legend-item strong {
  color: var(--text-primary);
  font-size: 10px;
  font-weight: 650;
}

.metric-breakdown-empty {
  color: var(--text-tertiary);
  line-height: 1.5;
}

.metric-breakdown-chart {
  min-width: 0;
  padding-top: 8px;
}

.metric-breakdown-chart :deep(.chart-svg) {
  height: 220px;
}

.stability-dashboard-summary {
  display: flex;
  flex-wrap: wrap;
  padding: 0 20px 10px;
  gap: 18px;
}

.stability-dashboard-summary > span {
  display: inline-flex;
  align-items: center;
  color: var(--text-secondary);
  font-size: 11px;
  gap: 7px;
}

.stability-dashboard-summary i,
.sync-status i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.stability-dashboard-summary strong {
  color: var(--text-primary);
}

.attribution-list-panel {
  overflow: hidden;
}

.attribution-list-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  padding: 16px 18px;
  border-bottom: 1px solid var(--border-subtle);
  gap: 10px;
}

.attribution-list-toolbar > .el-input {
  width: min(300px, 100%);
}

.attribution-list-toolbar > .el-select {
  width: 180px;
}

.attribution-result-count {
  margin-left: auto;
  color: var(--text-tertiary);
  font-size: 11px;
}

.attribution-table-wrap {
  overflow: auto;
}

.attribution-table {
  width: 100%;
  min-width: 1080px;
  border-collapse: collapse;
  text-align: left;
}

.attribution-table th {
  padding: 12px 16px;
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 600;
  background: var(--surface-soft);
}

.attribution-table td {
  padding: 14px 16px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: 12px;
  white-space: nowrap;
}

.attribution-table tbody tr:hover {
  background: color-mix(in srgb, var(--surface-soft) 60%, transparent);
}

.attribution-table .attribution-category-row td {
  padding: 0;
  background: var(--surface-soft);
}

.attribution-category-toggle {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 11px 16px;
  border: 0;
  color: var(--text-primary);
  background: transparent;
  cursor: pointer;
  text-align: left;
  gap: 9px;
}

.attribution-category-chevron {
  display: inline-block;
  color: var(--text-tertiary);
  font-size: 15px;
  transition: transform 160ms ease;
}

.attribution-category-chevron.is-expanded {
  transform: rotate(180deg);
}

.attribution-category-toggle > strong {
  font-size: 12px;
}

.attribution-category-count,
.attribution-category-range {
  color: var(--text-tertiary);
  font-size: 11px;
}

.attribution-category-range {
  margin-left: auto;
}

.attribution-table td:first-child {
  min-width: 230px;
  white-space: normal;
}

.attribution-table td:first-child strong,
.attribution-table td:first-child small {
  display: block;
}

.event-date-cell {
  min-width: 82px;
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.attribution-table td:first-child strong {
  color: var(--text-primary);
  font-size: 12px;
}

.attribution-table td:first-child small {
  margin-top: 4px;
  color: var(--text-tertiary);
  font-size: 10px;
  line-height: 1.5;
}

.attribution-table--events {
  min-width: 1840px;
}

.attribution-table--events td {
  vertical-align: top;
  white-space: normal;
}

.attribution-table--events td:first-child {
  min-width: 190px;
}

.event-record-id {
  display: block;
  color: var(--text-tertiary);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.event-description-cell {
  min-width: 240px;
  max-width: 340px;
  line-height: 1.55;
}

.event-owner-cell {
  min-width: 125px;
}

.event-impact-cell {
  min-width: 112px;
  color: #596781;
  font-size: 12px;
}

.event-department-cell {
  min-width: 168px;
}

.event-department-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.event-department-list > span {
  padding: 3px 6px;
  border-radius: 5px;
  color: #596781;
  font-size: 10px;
  line-height: 1.4;
  white-space: nowrap;
  background: #f1f3f8;
}

.core-metric-record-panel {
  margin-top: 14px;
}

.core-metric-record-table-wrap {
  max-height: 520px;
}

.attribution-table--history {
  min-width: 1320px;
}

.attribution-table--history th:first-child,
.attribution-table--history td:first-child {
  position: sticky;
  left: 0;
  z-index: 1;
  background: var(--surface-raised);
}

.attribution-table--history th:first-child {
  background: var(--surface-soft);
}

.attribution-table--history td:nth-child(4) {
  color: var(--text-primary);
  font-weight: 650;
}

.event-description-copy span,
.event-owner-copy span {
  margin-right: 5px;
  color: var(--text-secondary);
  font-weight: 600;
}

.sync-status {
  display: inline-flex;
  align-items: center;
  color: #32946d;
  gap: 6px;
}

.sync-status i {
  background: #38a879;
}

.metric-change-positive {
  color: #25976e !important;
  font-weight: 650;
}

.attribution-empty {
  padding: 36px !important;
  color: var(--text-tertiary) !important;
  text-align: center;
}

.release-counts {
  display: block;
  margin-bottom: 3px;
  color: var(--text-secondary);
  font-size: 10px;
}

.release-empty {
  color: var(--text-tertiary);
}

.release-detail-summary {
  display: grid;
  padding: 14px;
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  background: var(--surface-soft);
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.release-detail-summary > div {
  display: grid;
  gap: 5px;
}

.release-detail-summary small,
.release-project-source > span {
  color: var(--text-tertiary);
  font-size: 11px;
}

.release-detail-summary strong {
  color: var(--text-primary);
  font-size: 13px;
}

.release-project-source {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin: 12px 0 20px;
  gap: 8px;
}

.release-project-source strong {
  color: var(--text-primary);
  font-size: 12px;
}

.release-work-section {
  margin-top: 18px;
}

.release-work-section > header {
  display: flex;
  align-items: center;
  margin-bottom: 9px;
  gap: 8px;
}

.release-work-section h3 {
  margin: 0;
  color: var(--text-primary);
  font-size: 14px;
}

.release-work-list-header,
.release-work-list li {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) 84px 154px;
  gap: 10px;
}

.release-work-group + .release-work-group {
  margin-top: 18px;
}

.release-work-group-heading {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  gap: 7px;
  color: var(--text-secondary);
  font-size: 12px;
}

.release-work-list-header {
  padding: 0 0 8px;
  color: var(--text-tertiary);
  font-size: 11px;
}

.release-work-list {
  display: block;
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--border-subtle);
}

.release-work-list li {
  padding: 13px 0;
  border-bottom: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.5;
}

.release-work-copy {
  min-width: 0;
  overflow-wrap: anywhere;
}

.release-work-owner {
  overflow: hidden;
  color: var(--text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.release-work-type {
  justify-self: start;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  line-height: 1.5;
}

.release-work-type--feature {
  color: #5364c8;
  background: #eff0ff;
}

.release-work-type--defect {
  color: #c45b61;
  background: #fff0f1;
}

.release-work-dates {
  color: var(--text-tertiary);
  white-space: nowrap;
  font-size: 11px;
  line-height: 1.5;
}

.dashboard-filter-form {
  display: grid;
  gap: 9px;
}

.dashboard-filter-form > label {
  margin-top: 8px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.dashboard-filter-checkboxes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px 10px;
}

.dashboard-filter-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@media (width <= 760px) {
  .dashboard-timebar {
    align-items: stretch;
  }

  .dashboard-timebar :deep(.el-date-editor) {
    flex: 1 1 135px;
  }

  .dashboard-timebar-quick-ranges {
    margin-left: 0;
  }

  .dashboard-panel-actions {
    width: 100%;
    justify-content: space-between;
  }

  .dashboard-chart {
    padding-right: 12px;
    padding-left: 12px;
  }

  .metric-breakdown-row {
    padding-right: 12px;
    padding-left: 12px;
  }

  .attribution-list-toolbar > .el-input,
  .attribution-list-toolbar > .el-select {
    width: 100%;
  }

  .attribution-result-count {
    margin-left: 0;
  }
}

@media (width <= 1180px) {
  .bugly-metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .bugly-ranking-grid {
    grid-template-columns: 1fr;
  }
}

@media (width <= 760px) {
  .bugly-ranking-filters {
    align-items: stretch;
  }

  .bugly-ranking-filter-field,
  .bugly-ranking-filters .bugly-ranking-time-select,
  .bugly-ranking-filters .bugly-ranking-metric-select {
    width: calc(50% - 6px);
    min-width: 0;
    margin-left: 0;
    flex: 1 1 calc(50% - 6px);
  }

  .bugly-filter-bar {
    align-items: stretch;
  }

  .bugly-filter-field,
  .bugly-filter-field--period,
  .bugly-filter-field--time,
  .bugly-filter-field--version {
    min-width: calc(50% - 8px);
    flex: 1 1 calc(50% - 8px);
  }

  .bugly-compare {
    flex-wrap: wrap;
  }

  .bugly-filter-actions {
    margin-left: 0;
  }

  .bugly-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .bugly-metric-card {
    min-height: 86px;
    padding: 11px;
  }

  .bugly-metric-card > strong {
    font-size: 20px;
  }

  .bugly-chart-toolbar {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .bugly-chart-hint {
    order: 3;
    width: 100%;
  }

  .bugly-group-select {
    margin-left: auto;
  }

  .bugly-chart-wrap {
    padding-right: 12px;
    padding-left: 12px;
  }

  .bugly-issue-toolbar .issue-status-filter {
    margin-left: 0;
  }

  .bugly-issue-toolbar .issue-search {
    width: 100%;
  }
}

@media (width <= 1120px) {
  .dashboard-panel {
    --dashboard-axis-gutter: 82px;
  }
}

</style>
