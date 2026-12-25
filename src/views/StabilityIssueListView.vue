<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Search } from '@element-plus/icons-vue'
import PageContainer from '@/components/page/PageContainer.vue'
import InsightTrendChart from '@/components/insights/InsightTrendChart.vue'

type IssueStatus = '待指派' | '处理中' | '待验证' | '已解决'
type AnrCriterionField = {
  key: string
  label: string
  operatorKey?: string
  operators?: string[]
  options?: string[]
  placeholder?: string
}
type StabilityIssue = {
  id: string
  type: '崩溃' | 'ANR' | '卡顿'
  title: string
  signature: string
  version: string
  platform: 'Android' | 'iOS'
  channel: string
  devices: number
  share: string
  reports: number
  change: string
  firstSeen: string
  lastSeen: string
  owner: string
  status: IssueStatus
  severity: '高' | '中' | '低'
  labels?: string[]
  versionRange?: string
  ticketStatus?: '已提单' | '未提单'
  labelColor?: '红色' | '橙色' | '蓝色' | '绿色'
  queryFields?: Record<string, string>
  averageHangDuration?: number
  p10HangDuration?: number
  p25HangDuration?: number
  reproductionRate?: string
}

const route = useRoute()
const isAnr = computed(() => route.path.startsWith('/anr'))
const isHang = computed(() => route.path.startsWith('/hangs'))
const issueType = computed(() => (isHang.value ? '卡顿' : isAnr.value ? 'ANR' : '崩溃'))
const pageTitle = computed(() => `${issueType.value}问题列表`)
const hangCriteriaExpanded = ref(true)
const hangTrendExpanded = ref(true)
const hangAdvancedFieldsVisible = ref(false)
const hangAggregation = ref('5分钟聚合')
const hangDateRange = ref<[string, string] | null>(['2026-12-01 00:00:00', '2026-12-01 23:59:59'])
const hangTimeField = ref('上报时间')
const hangVersionOperator = ref('是')
const hangVersionFilter = ref('')
const hangExtraFilters = ref({ scene: '', systemVersion: '', channel: '' })
const hangSelectedMetric = ref('卡顿率')
const hangTrendValueType = ref('百分比')
const hangStatDimension = ref('5分钟')
const hangIssueTab = ref('问题列表')
const hangQueryNotice = ref('')
const hangMetricOptions = ['卡顿率', '卡顿次数', '启动次数', '卡顿用户占比', '卡顿用户数', '活跃用户数', '卡顿设备占比', '卡顿设备数', '活跃设备数', '卡顿耗时']
const hangTrendLabels = Array.from({ length: 48 }, (_, index) => `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`)
const hangTrendSeries = computed(() => {
  const metricIndex = Math.max(hangMetricOptions.indexOf(hangSelectedMetric.value), 0)
  const unitIsDuration = hangSelectedMetric.value === '卡顿耗时' || hangTrendValueType.value === '耗时'
  const unitIsCount = hangTrendValueType.value === '数量'
  const values = hangTrendLabels.map((_, index) => {
    const baseline = unitIsDuration ? 220 + metricIndex * 12 : unitIsCount ? 28 + metricIndex * 9 : 0.12 + metricIndex * 0.035
    const wave = (Math.sin(index * 0.63) + Math.cos(index * 0.21)) * (unitIsDuration ? 34 : unitIsCount ? 8 : 0.05)
    const spike = index === 36 ? (unitIsDuration ? 1480 : unitIsCount ? 360 : 4.15) : 0
    return Number(Math.max(0, baseline + wave + spike).toFixed(2))
  })
  return [{ name: hangSelectedMetric.value, values, color: '#1677ff' }]
})
const searchText = ref('')
const selectedVersion = ref('全部版本')
const selectedPlatform = ref('全部平台')
const selectedStatus = ref('全部状态')
const selectedPeriod = ref('近 7 天')
const selectedOwner = ref('全部负责人')
const selectedAnrTopCount = ref('Top 10')
const selectedWorkOrderStatus = ref('全部状态')
const anrCriteriaExpanded = ref(true)
const anrAggregation = ref('5分钟聚合')
const anrDateRange = ref<[string, string] | null>(['2026-12-01 00:00:00', '2026-12-01 23:59:59'])
const anrTimeField = ref('上报时间')
const anrCriteriaFieldsRowOne: AnrCriterionField[] = [
  { key: 'appVersion', label: 'APP版本', operatorKey: 'appVersionOperator', operators: ['是', '否'], options: ['1.8.2', '1.8.1', '1.7.9'] },
  { key: 'scene', label: '场景', operatorKey: 'sceneOperator', operators: ['是', '否'], options: ['启动', '大厅', '战斗', '活动'] },
  { key: 'systemVersion', label: '系统版本', operatorKey: 'systemVersionOperator', operators: ['是', '否'], options: ['Android 14', 'Android 13', 'Android 12'] },
  { key: 'sdkVersion', label: 'SDK版本', operatorKey: 'sdkVersionOperator', operators: ['是', '否'], options: ['4.2.0', '4.1.0', '4.0.0'] },
  { key: 'model', label: '机型', operatorKey: 'modelOperator', operators: ['是', '否'], placeholder: '请选择' },
]
const anrCriteriaFieldsRowTwo: AnrCriterionField[] = [
  { key: 'userId', label: '用户ID', operatorKey: 'userIdOperator', operators: ['是', '否'], placeholder: '请选择' },
  { key: 'deviceId', label: '设备ID', operatorKey: 'deviceIdOperator', operators: ['是', '否'], placeholder: '请选择' },
  { key: 'launchId', label: '启动ID', operatorKey: 'launchIdOperator', operators: ['是', '否'], placeholder: '请选择' },
  { key: 'messageId', label: '消息ID', operatorKey: 'messageIdOperator', operators: ['是', '否'], placeholder: '请选择' },
  { key: 'issueId', label: 'Issue ID', operatorKey: 'issueIdOperator', operators: ['是', '否'], placeholder: '请选择' },
  { key: 'issueFeature', label: '问题特征', operatorKey: 'issueFeatureOperator', operators: ['是', '否'], placeholder: '请选择' },
  { key: 'errorStack', label: '出错堆栈', operatorKey: 'errorStackOperator', operators: ['匹配', '不匹配'], placeholder: '请选择' },
]
const anrCriteriaFieldsRowThree: AnrCriterionField[] = [
  { key: 'buildType', label: '构建类型', options: ['Debug', 'Release', 'Beta'], placeholder: '请选择' },
  { key: 'bundleId', label: 'Bundle ID', operatorKey: 'bundleIdOperator', operators: ['是', '否'], placeholder: '请选择' },
  { key: 'businessDrilldown', label: '业务下钻', operatorKey: 'businessDrilldownOperator', operators: ['包含', '不包含'], placeholder: '请选择' },
  { key: 'sampleTag', label: '个例标签', operatorKey: 'sampleTagOperator', operators: ['包含', '不包含'], placeholder: '请选择' },
  { key: 'dataMarker', label: '数据标记', operatorKey: 'dataMarkerOperator', operators: ['包含', '不包含'], placeholder: '请选择' },
  { key: 'buildNumber', label: '构建号', operatorKey: 'buildNumberOperator', operators: ['是', '否'], placeholder: '请选择' },
  { key: 'duration', label: '使用时长（秒）', operatorKey: 'durationOperator', operators: ['大于', '小于', '等于'], placeholder: '请输入' },
]
const anrCriteriaFieldsRowFour: AnrCriterionField[] = [
  { key: 'region', label: '地域', options: ['中国大陆', '华东', '华北', '华南', '海外'], placeholder: '请选择' },
  { key: 'customDimension', label: '自定义维度', placeholder: '多个值通过按回车分隔' },
  { key: 'customField', label: '自定义字段', placeholder: '多个值通过按回车分隔' },
]
const allAnrCriteriaFields = [
  ...anrCriteriaFieldsRowOne,
  ...anrCriteriaFieldsRowTwo,
  ...anrCriteriaFieldsRowThree,
  ...anrCriteriaFieldsRowFour,
]
function createAnrCriteriaValues(): Record<string, string> {
  const values: Record<string, string> = {}
  allAnrCriteriaFields.forEach((field) => {
    values[field.key] = ''
    if (field.operatorKey) values[field.operatorKey] = field.operators?.[0] ?? ''
  })
  return values
}
const anrCriteriaDraft = ref<Record<string, string>>(createAnrCriteriaValues())
const anrCriteriaApplied = ref<Record<string, string>>({})
const drawerVisible = ref(false)
const selectedIssue = ref<StabilityIssue | null>(null)
const owners = ['陈宇', '周洋', '林溪', '赵可']
const selectedIssueIds = ref<string[]>([])
const expandedIssueId = ref('')
const tagDistributionVisible = ref(false)
const settingsVisible = ref(false)
const showVersionColumn = ref(true)
const showOwnerColumn = ref(true)
const showStatusColumn = ref(true)
const anrQueryMetadata: Record<string, Record<string, string>> = {
  'ANR-2478': {
    scene: '战斗', systemVersion: 'Android 14', sdkVersion: '4.2.0', model: 'Pixel 8',
    userId: '10086', deviceId: 'dev-a84d2', launchId: 'launch-2478', messageId: 'msg-2481',
    buildType: 'Release', bundleId: 'com.starsea.client', businessDrilldown: '战斗 / 场景加载',
    dataMarker: '线上', buildNumber: '1082', duration: '4.8', region: '华东',
    customDimension: '渠道=TapTap', customField: 'scene=BattleScene',
  },
  'ANR-2394': {
    scene: '启动', systemVersion: 'Android 13', sdkVersion: '4.2.0', model: 'Xiaomi 13',
    userId: '10042', deviceId: 'dev-77cc1', launchId: 'launch-2394', messageId: 'msg-2394',
    buildType: 'Release', bundleId: 'com.starsea.client', businessDrilldown: '启动 / 场景加载',
    dataMarker: '线上', buildNumber: '1082', duration: '4.8', region: '华北',
    customDimension: '渠道=Google Play', customField: 'scene=SceneLoader',
  },
  'ANR-2381': {
    scene: '大厅', systemVersion: 'Android 12', sdkVersion: '4.1.0', model: 'OnePlus 11',
    userId: '10021', deviceId: 'dev-50ba8', launchId: 'launch-2381', messageId: 'msg-2381',
    buildType: 'Release', bundleId: 'com.starsea.client', businessDrilldown: '大厅 / 数据库连接',
    dataMarker: '线上', buildNumber: '1081', duration: '2.1', region: '华南',
    customDimension: '渠道=官方服', customField: 'component=SQLiteConnectionPool',
  },
}

const issues = ref<StabilityIssue[]>([
  {
    id: 'CR-2481',
    type: '崩溃',
    title: 'NullPointerException · LobbyView.refresh()',
    signature: 'com.starsea.client.ui.LobbyView.refresh(LobbyView.kt:218)',
    version: '1.8.2',
    platform: 'Android',
    channel: 'Google Play',
    devices: 86,
    share: '6.7%',
    reports: 231,
    change: '+23.1%',
    firstSeen: '11/24 10:12',
    lastSeen: '11/27 09:42',
    owner: '陈宇',
    status: '处理中',
    severity: '高',
    labels: ['123456'],
  },
  {
    id: 'ANR-2478',
    type: 'ANR',
    title: 'Input dispatching timed out · BattleScene',
    signature: 'com.starsea.engine.SceneLoader.load(SceneLoader.cpp:482)',
    version: '1.8.2',
    platform: 'Android',
    channel: 'TapTap',
    versionRange: '1.0.1 ~ 1.3.7.137',
    ticketStatus: '已提单',
    labelColor: '橙色',
    devices: 54,
    share: '4.2%',
    reports: 98,
    change: '+18.4%',
    firstSeen: '11/23 16:51',
    lastSeen: '11/27 08:17',
    owner: '未分配',
    status: '待指派',
    severity: '高',
    labels: ['主线程阻塞'],
    queryFields: anrQueryMetadata['ANR-2478'],
  },
  {
    id: 'CR-2469',
    type: '崩溃',
    title: 'IllegalStateException · RewardVideo.onClose()',
    signature: 'com.starsea.ads.RewardVideo.onClose(RewardVideo.kt:166)',
    version: '1.8.1',
    platform: 'Android',
    channel: 'Google Play',
    devices: 39,
    share: '3.0%',
    reports: 72,
    change: '−5.6%',
    firstSeen: '11/20 12:10',
    lastSeen: '11/26 21:08',
    owner: '未分配',
    status: '待指派',
    severity: '中',
  },
  {
    id: 'CR-2422',
    type: '崩溃',
    title: 'Native crash · libgame.so / SIGSEGV',
    signature: 'signal 11 (SIGSEGV), Player::Update+92',
    version: '1.7.9',
    platform: 'iOS',
    channel: 'App Store',
    devices: 28,
    share: '2.2%',
    reports: 41,
    change: '−31.0%',
    firstSeen: '11/17 09:36',
    lastSeen: '11/24 16:30',
    owner: '周洋',
    status: '已解决',
    severity: '中',
  },
  {
    id: 'CR-2416',
    type: '崩溃',
    title: 'OutOfMemoryError · AssetBundle.load()',
    signature: 'com.starsea.assets.AssetBundle.load(AssetBundle.kt:204)',
    version: '1.8.1',
    platform: 'Android',
    channel: '官方服',
    devices: 22,
    share: '1.7%',
    reports: 58,
    change: '+14.3%',
    firstSeen: '11/18 13:26',
    lastSeen: '11/25 18:20',
    owner: '林溪',
    status: '处理中',
    severity: '中',
  },
  {
    id: 'CR-2388',
    type: '崩溃',
    title: 'IndexOutOfBoundsException · RewardPanel.render()',
    signature: 'com.starsea.ui.RewardPanel.render(RewardPanel.kt:95)',
    version: '1.7.9',
    platform: 'Android',
    channel: '小米游戏',
    devices: 14,
    share: '1.1%',
    reports: 27,
    change: '−8.4%',
    firstSeen: '11/15 18:11',
    lastSeen: '11/24 10:43',
    owner: '赵可',
    status: '待验证',
    severity: '低',
  },
  {
    id: 'ANR-2394',
    type: 'ANR',
    title: 'Main thread blocked · SceneLoader.load()',
    signature: 'main thread blocked for 4.8s at SceneLoader.load(SceneLoader.cpp:482)',
    version: '1.8.2',
    platform: 'Android',
    channel: 'Google Play',
    versionRange: '1.0.1 ~ 1.3.7.137',
    ticketStatus: '未提单',
    labelColor: '红色',
    devices: 31,
    share: '2.4%',
    reports: 68,
    change: '+8.2%',
    firstSeen: '11/23 09:32',
    lastSeen: '11/27 07:51',
    owner: '未分配',
    status: '待指派',
    severity: '高',
    labels: ['超时告警'],
    queryFields: anrQueryMetadata['ANR-2394'],
  },
  {
    id: 'ANR-2381',
    type: 'ANR',
    title: 'SQLiteConnectionPool.waitForConnection()',
    signature: 'main thread waiting for database connection',
    version: '1.8.1',
    platform: 'Android',
    channel: '官方服',
    versionRange: '1.0.1 ~ 1.3.7.137',
    ticketStatus: '已提单',
    labelColor: '蓝色',
    devices: 19,
    share: '1.5%',
    reports: 43,
    change: '−11.2%',
    firstSeen: '11/21 10:06',
    lastSeen: '11/25 14:06',
    owner: '周洋',
    status: '处理中',
    severity: '中',
    labels: ['数据库等待'],
    queryFields: anrQueryMetadata['ANR-2381'],
  },
  {
    id: 'HG-1806',
    type: '卡顿',
    title: '战斗结算界面主线程等待资源加载',
    signature: 'com.starsea.battle.ResultPanel.bind(ResultPanel.kt:146) · 平均卡顿 486 ms',
    version: '1.8.2',
    platform: 'Android',
    channel: 'Google Play',
    queryFields: { scene: '战斗', systemVersion: 'Android 14' },
    devices: 186,
    averageHangDuration: 486,
    p10HangDuration: 192,
    p25HangDuration: 286,
    reproductionRate: '38.6%',
    share: '6.4%',
    reports: 1240,
    change: '+23.1%',
    firstSeen: '11/24 11:12',
    lastSeen: '11/27 09:42',
    owner: '陈宇',
    status: '处理中',
    severity: '高',
  },
  {
    id: 'HG-1792',
    type: '卡顿',
    title: '大厅列表快速滚动掉帧',
    signature: 'LobbyRecyclerView.onBindViewHolder · 严重卡顿率 12.8%',
    version: '1.8.2',
    platform: 'Android',
    channel: 'TapTap',
    queryFields: { scene: '大厅', systemVersion: 'Android 13' },
    devices: 142,
    averageHangDuration: 238,
    p10HangDuration: 104,
    p25HangDuration: 146,
    reproductionRate: '22.4%',
    share: '4.9%',
    reports: 986,
    change: '+18.4%',
    firstSeen: '11/23 16:51',
    lastSeen: '11/27 08:17',
    owner: '未分配',
    status: '待指派',
    severity: '高',
  },
  {
    id: 'HG-1746',
    type: '卡顿',
    title: '活动页面图片解码阻塞主线程',
    signature: 'EventBanner.decodeBitmap · 平均卡顿 312 ms',
    version: '1.8.1',
    platform: 'Android',
    channel: '官方服',
    queryFields: { scene: '活动', systemVersion: 'Android 14' },
    devices: 96,
    averageHangDuration: 312,
    p10HangDuration: 128,
    p25HangDuration: 204,
    reproductionRate: '16.8%',
    share: '3.3%',
    reports: 540,
    change: '−5.6%',
    firstSeen: '11/20 12:10',
    lastSeen: '11/26 21:08',
    owner: '林溪',
    status: '处理中',
    severity: '中',
  },
])

const activeIssues = computed(() => issues.value.filter((issue) => issue.type === issueType.value))
const versionOptions = computed(() => ['全部版本', ...new Set(activeIssues.value.map((issue) => issue.version))])
function anrCriterionText(issue: StabilityIssue, key: string): string {
  if (key === 'appVersion') return issue.version
  if (key === 'issueId') return issue.id
  if (key === 'issueFeature') return issue.title
  if (key === 'errorStack') return issue.signature
  if (key === 'sampleTag') return (issue.labels ?? []).join(' ')
  return issue.queryFields?.[key] ?? ''
}

function matchesAnrCriteria(issue: StabilityIssue): boolean {
  return allAnrCriteriaFields.every((field) => {
    const query = anrCriteriaApplied.value[field.key]?.trim()
    if (!query) return true
    const actual = anrCriterionText(issue, field.key).toLocaleLowerCase()
    const matched = actual.includes(query.toLocaleLowerCase())
    const operator = field.operatorKey ? anrCriteriaApplied.value[field.operatorKey] : ''
    return ['否', '不匹配', '不包含'].includes(operator ?? '') ? !matched : matched
  })
}

function applyAnrCriteria(): void {
  anrCriteriaApplied.value = { ...anrCriteriaDraft.value }
}

const filteredIssues = computed(() => {
  const keyword = searchText.value.trim().toLocaleLowerCase()
  const rankedIssues = activeIssues.value.filter((issue) => {
    const matchesKeyword =
      isAnr.value ||
      !keyword ||
      `${issue.id} ${issue.title} ${issue.signature} ${issue.owner}`.toLocaleLowerCase().includes(keyword)
    const matchesVersion =
      isAnr.value || selectedVersion.value === '全部版本' || issue.version === selectedVersion.value
    const matchesPlatform =
      isAnr.value || selectedPlatform.value === '全部平台' || issue.platform === selectedPlatform.value
    const matchesStatus =
      isAnr.value || selectedStatus.value === '全部状态' || issue.status === selectedStatus.value
    const matchesOwner = selectedOwner.value === '全部负责人' || issue.owner === selectedOwner.value
    const matchesWorkOrderStatus =
      !isAnr.value ||
      selectedWorkOrderStatus.value === '全部状态' ||
      issue.ticketStatus === selectedWorkOrderStatus.value ||
      issue.status === selectedWorkOrderStatus.value
    const matchesAnrQuery = !isAnr.value || matchesAnrCriteria(issue)
    const matchesHangVersion =
      !isHang.value ||
      !hangVersionFilter.value ||
      (hangVersionOperator.value === '否' ? issue.version !== hangVersionFilter.value : issue.version === hangVersionFilter.value)
    const matchesHangFields =
      !isHang.value ||
      ((!hangExtraFilters.value.scene || issue.queryFields?.scene === hangExtraFilters.value.scene) &&
        (!hangExtraFilters.value.systemVersion || issue.queryFields?.systemVersion === hangExtraFilters.value.systemVersion) &&
        (!hangExtraFilters.value.channel || issue.channel === hangExtraFilters.value.channel))
    return (
      matchesKeyword &&
      matchesVersion &&
      matchesPlatform &&
      matchesStatus &&
      matchesOwner &&
      matchesWorkOrderStatus &&
      matchesAnrQuery &&
      matchesHangVersion &&
      matchesHangFields
    )
  }).sort((first, second) => second.devices - first.devices)
  if (!isAnr.value || selectedAnrTopCount.value === '全部') return rankedIssues
  const topCount = Number(selectedAnrTopCount.value.replace('Top ', ''))
  return rankedIssues.slice(0, topCount || rankedIssues.length)
})
const totalReports = computed(() =>
  filteredIssues.value.reduce((total, issue) => total + issue.reports, 0),
)
const topReportShare = computed(() => {
  const topReports = Math.max(0, ...filteredIssues.value.map((issue) => issue.reports))
  if (!totalReports.value) return '0%'
  const share = (topReports / totalReports.value) * 100
  return (Number.isInteger(share) ? String(share) : share.toFixed(1)) + '%'
})
const listSummary = computed(
  () =>
    '满足条件的问题共 ' +
    filteredIssues.value.length +
    ' 个，上报量 Top1 的问题包含 ' +
    topReportShare.value +
    ' 的上报个例',
)
const allFilteredSelected = computed({
  get: () =>
    filteredIssues.value.length > 0 &&
    filteredIssues.value.every((issue) => selectedIssueIds.value.includes(issue.id)),
  set: (checked: boolean) => {
    const selected = new Set(selectedIssueIds.value)
    filteredIssues.value.forEach((issue) => {
      if (checked) selected.add(issue.id)
      else selected.delete(issue.id)
    })
    selectedIssueIds.value = [...selected]
  },
})
const selectedVisibleCount = computed(
  () => filteredIssues.value.filter((issue) => selectedIssueIds.value.includes(issue.id)).length,
)
const visibleColumnCount = computed(
  () =>
    (isHang.value ? 11 + Number(showVersionColumn.value) : isAnr.value ? 5 : 6) +
    (isHang.value ? 0 : Number(showOwnerColumn.value) + Number(showStatusColumn.value)),
)
const labelDistribution = computed(() => {
  const counts = new Map<string, number>()
  activeIssues.value.forEach((issue) =>
    (issue.labels ?? []).forEach((label) => counts.set(label, (counts.get(label) ?? 0) + 1)),
  )
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((first, second) => second.count - first.count)
})

function issueReportShare(issue: StabilityIssue): string {
  if (!totalReports.value) return '0%'
  return (issue.reports / totalReports.value * 100).toFixed(1) + '%'
}

function isExpanded(issue: StabilityIssue): boolean {
  return expandedIssueId.value
    ? expandedIssueId.value === issue.id
    : filteredIssues.value[0]?.id === issue.id
}

function toggleExpanded(issue: StabilityIssue): void {
  expandedIssueId.value = isExpanded(issue) ? '__collapsed__' : issue.id
}

function toggleIssueSelection(issue: StabilityIssue, checked: boolean | string | number): void {
  const selected = new Set(selectedIssueIds.value)
  if (Boolean(checked)) selected.add(issue.id)
  else selected.delete(issue.id)
  selectedIssueIds.value = [...selected]
}

function setAssignee(issue: StabilityIssue): void {
  if (issue.owner !== '未分配' && issue.status === '待指派') issue.status = '处理中'
  if (issue.owner === '未分配' && issue.status !== '已解决') issue.status = '待指派'
}
function markSelectedInProgress(): void {
  const selected = new Set(
    filteredIssues.value
      .filter((issue) => selectedIssueIds.value.includes(issue.id))
      .map((issue) => issue.id),
  )
  issues.value.forEach((issue) => {
    if (selected.has(issue.id) && issue.status !== '已解决') issue.status = '处理中'
  })
  selectedIssueIds.value = selectedIssueIds.value.filter((id) => !selected.has(id))
}
</script>

<template>
  <PageContainer
    :class="{ 'anr-issue-page': isAnr, 'hang-issue-page': isHang }"
    :title="pageTitle"
    :eyebrow="isAnr ? undefined : 'STABILITY · ISSUE TRACKING'"
    :description="isAnr ? undefined : listSummary"
  >
    <template #actions>
      <div v-if="!isAnr && !isHang" class="issue-page-actions">
        <ElButton plain @click="tagDistributionVisible = true">问题标签分布</ElButton>
        <ElButton plain :disabled="selectedVisibleCount === 0" @click="markSelectedInProgress">
          批量操作
        </ElButton>
        <ElButton plain @click="settingsVisible = true">⚙ 设置</ElButton>
      </div>
    </template>

    <section v-if="isHang" class="panel hang-query-panel" aria-label="卡顿筛选条件">
      <div v-if="hangCriteriaExpanded" class="hang-query-fields">
        <label class="hang-query-field hang-query-field--time">
          <span>时间范围</span>
          <div class="hang-time-controls">
            <ElSelect v-model="hangAggregation" aria-label="选择时间聚合">
              <ElOption v-for="item in ['1分钟聚合', '5分钟聚合', '15分钟聚合', '1小时聚合']" :key="item" :label="item" :value="item" />
            </ElSelect>
            <ElDatePicker v-model="hangDateRange" type="datetimerange" range-separator="-" start-placeholder="开始时间" end-placeholder="结束时间" format="MM/DD HH:mm" value-format="YYYY-MM-DD HH:mm:ss" />
            <ElSelect v-model="hangTimeField" aria-label="统计时间字段"><ElOption label="上报时间" value="上报时间" /><ElOption label="发生时间" value="发生时间" /></ElSelect>
          </div>
        </label>
        <label class="hang-query-field hang-version-field">
          <span>APP版本</span>
          <div class="hang-version-controls">
            <ElSelect v-model="hangVersionOperator" aria-label="版本匹配方式"><ElOption label="是" value="是" /><ElOption label="否" value="否" /></ElSelect>
            <ElSelect v-model="hangVersionFilter" clearable placeholder="请选择"><ElOption v-for="item in versionOptions.slice(1)" :key="item" :label="item" :value="item" /></ElSelect>
          </div>
        </label>
        <ElButton class="hang-edit-fields" plain @click="hangAdvancedFieldsVisible = !hangAdvancedFieldsVisible">✎ 编辑字段</ElButton>
        <template v-if="hangAdvancedFieldsVisible">
          <label class="hang-query-field"><span>场景</span><ElSelect v-model="hangExtraFilters.scene" clearable placeholder="请选择"><ElOption v-for="item in ['启动', '大厅', '战斗', '活动']" :key="item" :label="item" :value="item" /></ElSelect></label>
          <label class="hang-query-field"><span>系统版本</span><ElSelect v-model="hangExtraFilters.systemVersion" clearable placeholder="请选择"><ElOption v-for="item in ['Android 14', 'Android 13', 'iOS 18']" :key="item" :label="item" :value="item" /></ElSelect></label>
          <label class="hang-query-field"><span>渠道</span><ElSelect v-model="hangExtraFilters.channel" clearable placeholder="请选择"><ElOption v-for="item in ['Google Play', 'TapTap', '官方服', 'App Store']" :key="item" :label="item" :value="item" /></ElSelect></label>
        </template>
      </div>
      <footer class="hang-query-footer">
        <ElButton plain @click="hangQueryNotice = '当前筛选条件已保存'">＋ 保存记录</ElButton>
        <span v-if="hangQueryNotice" class="hang-query-notice">{{ hangQueryNotice }}</span>
        <div>
          <ElButton plain @click="hangQueryNotice = '条件对比已加入'">条件对比</ElButton>
          <ElButton type="primary" @click="hangQueryNotice = '已按当前筛选条件查询'">查询</ElButton>
          <ElButton link type="primary" @click="hangCriteriaExpanded = !hangCriteriaExpanded">{{ hangCriteriaExpanded ? '收起⌃' : '展开⌄' }}</ElButton>
        </div>
      </footer>
    </section>

    <section v-if="isHang" class="panel hang-trend-panel" aria-label="卡顿趋势分析">
      <header class="hang-trend-heading">
        <strong>趋势分析</strong>
        <button type="button" class="hang-collapse-button" @click="hangTrendExpanded = !hangTrendExpanded">{{ hangTrendExpanded ? '收起⌃' : '展开⌄' }}</button>
      </header>
      <div v-if="hangTrendExpanded" class="hang-chart-toolbar">
        <div class="hang-chart-controls">
          <ElSelect v-model="hangTrendValueType" aria-label="选择指标统计口径">
            <ElOption v-for="item in ['百分比', '数量', '耗时']" :key="item" :label="item" :value="item" />
          </ElSelect>
          <span class="hang-dimension-label">统计维度：</span>
          <button type="button" :class="{ 'is-active': hangStatDimension === '5分钟' }" @click="hangStatDimension = '5分钟'">5分钟</button>
          <button type="button" :class="{ 'is-active': hangStatDimension === '累计' }" @click="hangStatDimension = '累计'">累计</button>
        </div>
        <div class="hang-metric-tabs" role="tablist" aria-label="趋势指标">
          <button v-for="item in hangMetricOptions" :key="item" type="button" role="tab" :aria-selected="hangSelectedMetric === item" :class="{ 'is-active': hangSelectedMetric === item }" @click="hangSelectedMetric = item">{{ item }} <small>ⓘ</small></button>
        </div>
      </div>
      <div v-if="hangTrendExpanded" class="hang-chart-area">
        <InsightTrendChart :series="hangTrendSeries" :labels="hangTrendLabels" :height="280" dense-labels />
      </div>
    </section>

    <section v-if="isAnr" class="panel anr-query-panel" aria-label="ANR筛选条件">
      <div v-if="anrCriteriaExpanded" class="anr-criteria-grid">
        <label class="anr-criteria-field anr-criteria-field--time">
          <span>时间范围</span>
          <div class="anr-criteria-time-controls">
            <ElSelect v-model="anrAggregation" class="anr-time-aggregation" aria-label="选择时间聚合">
              <ElOption v-for="value in ['1分钟聚合', '5分钟聚合', '15分钟聚合', '1小时聚合']" :key="value" :label="value" :value="value" />
            </ElSelect>
            <ElDatePicker
              v-model="anrDateRange"
              class="anr-date-range"
              type="datetimerange"
              range-separator="-"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              format="MM/DD HH:mm"
              value-format="YYYY-MM-DD HH:mm:ss"
            />
            <ElSelect v-model="anrTimeField" class="anr-time-field-select" aria-label="选择时间字段">
              <ElOption v-for="value in ['上报时间', '发生时间']" :key="value" :label="value" :value="value" />
            </ElSelect>
          </div>
        </label>

        <label v-for="field in anrCriteriaFieldsRowOne" :key="field.key" class="anr-criteria-field">
          <span>{{ field.label }}</span>
          <div class="anr-criteria-control">
            <ElSelect v-model="anrCriteriaDraft[field.operatorKey || '']" class="anr-criteria-operator" :aria-label="`${field.label}匹配方式`">
              <ElOption v-for="operator in field.operators" :key="operator" :label="operator" :value="operator" />
            </ElSelect>
            <ElSelect v-if="field.options" v-model="anrCriteriaDraft[field.key]" class="anr-criteria-value" clearable :placeholder="field.placeholder">
              <ElOption v-for="option in field.key === 'appVersion' ? versionOptions.slice(1) : field.options" :key="option" :label="option" :value="option" />
            </ElSelect>
            <ElInput v-else v-model="anrCriteriaDraft[field.key]" class="anr-criteria-value" clearable :placeholder="field.placeholder" />
          </div>
        </label>

        <label v-for="field in anrCriteriaFieldsRowTwo" :key="field.key" class="anr-criteria-field">
          <span>{{ field.label }}</span>
          <div class="anr-criteria-control">
            <ElSelect v-model="anrCriteriaDraft[field.operatorKey || '']" class="anr-criteria-operator" :aria-label="`${field.label}匹配方式`">
              <ElOption v-for="operator in field.operators" :key="operator" :label="operator" :value="operator" />
            </ElSelect>
            <ElInput v-model="anrCriteriaDraft[field.key]" class="anr-criteria-value" clearable :placeholder="field.placeholder" />
          </div>
        </label>

        <label v-for="field in anrCriteriaFieldsRowThree" :key="field.key" class="anr-criteria-field">
          <span>{{ field.label }}</span>
          <div class="anr-criteria-control">
            <ElSelect v-if="field.operatorKey" v-model="anrCriteriaDraft[field.operatorKey || '']" class="anr-criteria-operator" :aria-label="`${field.label}匹配方式`">
              <ElOption v-for="operator in field.operators" :key="operator" :label="operator" :value="operator" />
            </ElSelect>
            <ElSelect v-if="field.options" v-model="anrCriteriaDraft[field.key]" class="anr-criteria-value" clearable :placeholder="field.placeholder">
              <ElOption v-for="option in field.options" :key="option" :label="option" :value="option" />
            </ElSelect>
            <ElInput v-else v-model="anrCriteriaDraft[field.key]" class="anr-criteria-value" clearable :placeholder="field.placeholder" />
          </div>
        </label>

        <label v-for="field in anrCriteriaFieldsRowFour" :key="field.key" class="anr-criteria-field">
          <span>{{ field.label }}</span>
          <ElSelect v-if="field.options" v-model="anrCriteriaDraft[field.key]" clearable :placeholder="field.placeholder">
            <ElOption v-for="option in field.options" :key="option" :label="option" :value="option" />
          </ElSelect>
          <ElInput v-else v-model="anrCriteriaDraft[field.key]" clearable :placeholder="field.placeholder" />
        </label>
        <div class="anr-criteria-edit-field">
          <ElButton plain>✎ 编辑字段</ElButton>
        </div>
      </div>

      <footer class="anr-query-actions">
        <ElButton plain>＋ 保存记录</ElButton>
        <div>
          <ElButton plain>条件对比</ElButton>
          <ElButton type="primary" @click="applyAnrCriteria">查询</ElButton>
          <ElButton link type="primary" @click="anrCriteriaExpanded = !anrCriteriaExpanded">
            {{ anrCriteriaExpanded ? '收起⌃' : '展开⌄' }}
          </ElButton>
        </div>
      </footer>
    </section>

    <section class="panel issue-list-panel" aria-label="问题列表">
      <div v-if="isAnr" class="issue-filter-toolbar anr-filter-toolbar">
        <label class="filter-field">
          <span>Top问题数</span>
          <ElSelect v-model="selectedAnrTopCount" aria-label="选择 Top 问题数">
            <ElOption v-for="count in ['Top 10', 'Top 20', 'Top 50', '全部']" :key="count" :label="count" :value="count" />
          </ElSelect>
        </label>
        <label class="filter-field">
          <span>工单状态</span>
          <ElSelect v-model="selectedWorkOrderStatus" aria-label="按工单状态筛选">
            <ElOption
              v-for="status in ['全部状态', '未提单', '已提单', '待指派', '处理中', '待验证', '已解决']"
              :key="status"
              :label="status"
              :value="status"
            />
          </ElSelect>
        </label>
        <label class="filter-field">
          <span>处理人</span>
          <ElSelect v-model="selectedOwner" aria-label="按处理人筛选">
            <ElOption label="全部处理人" value="全部负责人" />
            <ElOption label="待指派" value="未分配" />
            <ElOption v-for="owner in owners" :key="owner" :label="owner" :value="owner" />
          </ElSelect>
        </label>
      </div>

      <div v-else-if="!isAnr && !isHang" class="issue-filter-toolbar">
        <label class="filter-field">
          <span>统计周期</span>
          <ElSelect v-model="selectedPeriod" aria-label="选择统计周期">
            <ElOption
              v-for="period in ['近 24 小时', '近 7 天', '近 14 天', '近 30 天']"
              :key="period"
              :label="period"
              :value="period"
            />
          </ElSelect>
        </label>
        <label class="filter-field">
          <span>App 版本</span>
          <ElSelect v-model="selectedVersion" aria-label="按版本筛选">
            <ElOption v-for="version in versionOptions" :key="version" :label="version" :value="version" />
          </ElSelect>
        </label>
        <label class="filter-field">
          <span>平台</span>
          <ElSelect v-model="selectedPlatform" aria-label="按平台筛选">
            <ElOption
              v-for="platform in ['全部平台', 'Android', 'iOS']"
              :key="platform"
              :label="platform"
              :value="platform"
            />
          </ElSelect>
        </label>
        <label class="filter-field">
          <span>负责人</span>
          <ElSelect v-model="selectedOwner" aria-label="按负责人筛选">
            <ElOption label="全部负责人" value="全部负责人" />
            <ElOption label="待指派" value="未分配" />
            <ElOption v-for="owner in owners" :key="owner" :label="owner" :value="owner" />
          </ElSelect>
        </label>
        <label class="filter-field">
          <span>处理状态</span>
          <ElSelect v-model="selectedStatus" aria-label="按处理状态筛选">
            <ElOption
              v-for="status in ['全部状态', '待指派', '处理中', '待验证', '已解决']"
              :key="status"
              :label="status"
              :value="status"
            />
          </ElSelect>
        </label>
        <ElInput
          v-model="searchText"
          class="issue-search"
          :prefix-icon="Search"
          placeholder="搜索问题、工单或负责人"
          clearable
        />
      </div>

      <div v-if="isAnr" class="anr-list-heading">
        <div class="anr-list-heading-copy">
          <strong>ANR问题列表</strong>
          <span>{{ listSummary }}</span>
        </div>
        <div class="anr-list-heading-actions">
          <ElButton plain :disabled="selectedVisibleCount === 0" @click="markSelectedInProgress">
            批量操作
          </ElButton>
          <ElButton plain @click="settingsVisible = true">⚙ 设置</ElButton>
        </div>
      </div>

      <div v-else-if="isHang" class="hang-list-heading">
        <div class="hang-list-tabs" role="tablist" aria-label="卡顿列表展示方式">
          <button type="button" role="tab" :aria-selected="hangIssueTab === '问题列表'" :class="{ 'is-active': hangIssueTab === '问题列表' }" @click="hangIssueTab = '问题列表'">问题列表</button>
          <button type="button" role="tab" :aria-selected="hangIssueTab === '统计分布'" :class="{ 'is-active': hangIssueTab === '统计分布' }" @click="hangIssueTab = '统计分布'">统计分布</button>
        </div>
        <button type="button" class="hang-collapse-button" @click="hangCriteriaExpanded = !hangCriteriaExpanded">{{ hangCriteriaExpanded ? '收起筛选项⌃' : '展开筛选项⌄' }}</button>
      </div>

      <div v-if="isHang && hangIssueTab === '问题列表'" class="hang-list-fields-row">
        <ElButton plain>✎ 编辑字段</ElButton>
        <span class="hang-list-summary">卡顿问题列表　{{ listSummary }}</span>
        <div><ElButton plain :disabled="selectedVisibleCount === 0" @click="markSelectedInProgress">批量操作</ElButton><ElButton plain @click="settingsVisible = true">⚙ 设置</ElButton></div>
      </div>

      <div v-if="isHang && hangIssueTab === '统计分布'" class="hang-distribution-view">
        <strong>卡顿问题特征分布</strong>
        <div v-for="(issue, index) in filteredIssues" :key="issue.id" class="hang-distribution-row"><span>{{ index + 1 }}</span><b>{{ issue.title }}</b><i><em :style="{ width: Math.max(18, issue.reports / 13) + '%' }" /></i><small>{{ issue.reports.toLocaleString() }} 次</small></div>
      </div>

      <div v-if="hangIssueTab === '问题列表' || !isHang" class="issue-table-scroll">
        <table class="issue-table">
          <thead>
            <tr>
              <th class="issue-checkbox-cell">
                <ElCheckbox v-model="allFilteredSelected" aria-label="全选当前筛选结果" @click.stop />
              </th>
              <th>序号</th>
              <th>问题特征</th>
              <th>{{ isHang ? '最近上报时间' : '最近上报' }}</th>
              <th v-if="!isAnr">发生次数（占比）</th>
              <th>影响设备数（占比）</th>
              <th v-if="showVersionColumn">{{ isAnr || isHang ? '版本范围' : '版本 / 平台' }}</th>
              <th v-if="isHang">个例标签</th>
              <th v-if="isHang">复现率</th>
              <th v-if="isHang">卡顿平均耗时</th>
              <th v-if="isHang">卡顿耗时 P10</th>
              <th v-if="isHang">卡顿耗时 P25</th>
              <th v-if="showOwnerColumn && !isHang">负责人</th>
              <th v-if="showStatusColumn && !isHang">工单状态</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="(issue, index) in filteredIssues" :key="issue.id">
              <tr class="issue-row" :class="{ 'is-expanded': isExpanded(issue) }">
                <td class="issue-checkbox-cell" @click.stop>
                  <ElCheckbox
                    :model-value="selectedIssueIds.includes(issue.id)"
                    aria-label="选择问题"
                    @change="toggleIssueSelection(issue, $event)"
                  />
                </td>
                <td class="issue-index-cell">{{ index + 1 }}</td>
                <td class="issue-feature-cell">
                  <div class="issue-feature-main">
                    <span
                      class="issue-type-icon"
                      :class="{
                        'issue-type-icon--anr': isAnr,
                        'issue-type-icon--crash': !isAnr && !isHang,
                        'issue-type-icon--hang': isHang,
                      }"
                      >{{ isHang ? '卡顿' : isAnr ? 'ANR' : 'CR' }}</span
                    >
                    <div class="issue-feature-copy">
                      <button type="button" class="issue-title-button" @click="toggleExpanded(issue)">
                        {{ issue.title }}
                      </button>
                      <small>
                        <code>{{ issue.id }}</code>
                        <span>{{ issue.signature }}</span>
                      </small>
                      <div v-if="issue.labels?.length" class="issue-label-list">
                        <span
                          v-for="label in issue.labels"
                          :key="label"
                          class="issue-label-pill"
                          :class="{
                            'issue-label-pill--red': isAnr && issue.labelColor === '红色',
                            'issue-label-pill--orange': isAnr && issue.labelColor === '橙色',
                            'issue-label-pill--blue': isAnr && issue.labelColor === '蓝色',
                            'issue-label-pill--green': isAnr && issue.labelColor === '绿色',
                          }"
                          >{{ label }}</span
                        >
                      </div>
                    </div>
                    <button type="button" class="issue-expand-button" @click="toggleExpanded(issue)">
                      {{ isExpanded(issue) ? '收起⌃' : '展开⌄' }}
                    </button>
                  </div>
                </td>
                <td class="issue-time-cell">{{ issue.lastSeen }}</td>
                <td v-if="!isAnr" class="issue-metric-cell">
                  <strong>{{ issue.reports.toLocaleString() }}</strong>
                  <small>({{ issueReportShare(issue) }})</small>
                  <div class="issue-rate-meter"><i :style="{ width: issueReportShare(issue) }" /></div>
                </td>
                <td class="issue-metric-cell">
                  <strong>{{ issue.devices.toLocaleString() }}</strong>
                  <small>({{ issue.share }})</small>
                  <div class="issue-rate-meter issue-rate-meter--devices">
                    <i :style="{ width: issue.share }" />
                  </div>
                </td>
                <td v-if="showVersionColumn">
                  <span class="issue-version-pill">{{ isAnr ? issue.versionRange ?? issue.version : issue.version }}</span>
                  <small v-if="!isAnr && !isHang" class="issue-platform-label">{{ issue.platform }}</small>
                </td>
                <td v-if="isHang" class="hang-readonly-tags">
                  <span v-for="label in issue.labels ?? []" :key="label">{{ label }}</span><span v-if="!issue.labels?.length">—</span>
                </td>
                <td v-if="isHang">{{ issue.reproductionRate ?? '—' }}</td>
                <td v-if="isHang">{{ issue.averageHangDuration?.toLocaleString() ?? '—' }}<small v-if="issue.averageHangDuration"> ms</small></td>
                <td v-if="isHang">{{ issue.p10HangDuration?.toLocaleString() ?? '—' }}<small v-if="issue.p10HangDuration"> ms</small></td>
                <td v-if="isHang">{{ issue.p25HangDuration?.toLocaleString() ?? '—' }}<small v-if="issue.p25HangDuration"> ms</small></td>
                <td v-if="showOwnerColumn && !isHang" class="select-cell" @click.stop>
                  <ElSelect
                    v-model="issue.owner"
                    class="assignee-select"
                    size="small"
                    aria-label="指派工单负责人"
                    @change="setAssignee(issue)"
                  >
                    <ElOption label="待指派" value="未分配" />
                    <ElOption v-for="owner in owners" :key="owner" :label="owner" :value="owner" />
                  </ElSelect>
                </td>
                <td v-if="showStatusColumn && !isHang">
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
              <tr v-if="isExpanded(issue)" class="issue-expanded-row">
                <td :colspan="visibleColumnCount">
                  <div class="issue-expanded-content">
                    <section class="issue-stack-card">
                      <header>
                        <strong>错误堆栈</strong>
                      </header>
                      <strong class="issue-stack-title">{{ issue.title }}</strong>
                      <pre>{{ issue.signature }}</pre>
                    </section>
                  </div>
                </td>
              </tr>
            </template>
            <tr v-if="!filteredIssues.length">
              <td :colspan="visibleColumnCount" class="empty-row">没有匹配的问题，请调整筛选条件。</td>
            </tr>
          </tbody>
        </table>
      </div>
      <footer class="issue-list-footer">
        <span>显示 {{ filteredIssues.length }} 条问题 · 按影响设备数排序</span>
        <span>{{ selectedVisibleCount }} 条已选 · 演示数据</span>
      </footer>
    </section>

    <ElDialog v-model="tagDistributionVisible" title="问题标签分布" width="420px">
      <div v-if="labelDistribution.length" class="tag-distribution-list">
        <div v-for="item in labelDistribution" :key="item.label">
          <span class="issue-label-pill">{{ item.label }}</span>
          <strong>{{ item.count }} 个问题</strong>
        </div>
      </div>
      <ElEmpty v-else description="当前问题还没有标签" />
    </ElDialog>


    <ElDialog v-model="settingsVisible" title="问题列表设置" width="420px">
      <div class="issue-settings-list">
        <ElCheckbox v-model="showVersionColumn">显示版本 / 平台</ElCheckbox>
        <ElCheckbox v-model="showOwnerColumn">显示负责人</ElCheckbox>
        <ElCheckbox v-model="showStatusColumn">显示工单状态</ElCheckbox>
      </div>
    </ElDialog>
  </PageContainer>
</template>

<style scoped lang="scss">
.anr-issue-page :deep(.page-heading) {
  display: none;
}

.anr-query-panel {
  margin-bottom: 12px;
  padding: 18px 20px;
  border-color: #e3eaf3;
}

.anr-criteria-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  align-items: end;
  gap: 14px 16px;
}

.anr-criteria-field {
  display: grid;
  min-width: 0;
  align-content: start;
  gap: 6px;
}

.anr-criteria-field > span {
  overflow: hidden;
  color: #52627a;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.anr-criteria-field--time {
  grid-column: span 2;
}

.anr-criteria-control,
.anr-criteria-time-controls {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 6px;
}

.anr-criteria-operator {
  width: 76px;
  flex: 0 0 76px;
}

.anr-criteria-value {
  min-width: 0;
  flex: 1 1 auto;
}

.anr-time-aggregation {
  width: 126px;
  flex: 0 0 126px;
}

.anr-date-range {
  width: 100%;
  min-width: 0;
  flex: 1 1 auto;
}

.anr-time-field-select {
  width: 112px;
  flex: 0 0 112px;
}

.anr-criteria-field :deep(.el-select__wrapper),
.anr-criteria-field :deep(.el-input__wrapper),
.anr-criteria-field :deep(.el-date-editor),
.anr-criteria-field :deep(.el-range-editor.el-input__wrapper) {
  min-height: 36px;
  border-radius: 4px;
  background: #eef2f8;
  box-shadow: none;
}

.anr-criteria-edit-field {
  display: flex;
  align-items: end;
  padding-top: 18px;
}

.anr-query-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #edf1f6;
  gap: 12px;
}

.anr-query-actions > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

.anr-filter-toolbar {
  display: flex;
  align-items: end;
  overflow-x: auto;
  flex-wrap: nowrap;
  padding: 14px 18px;
  gap: 14px;
}

.anr-filter-toolbar .filter-field {
  min-width: 180px;
  flex: 0 0 190px;
}

.anr-filter-toolbar .filter-field :deep(.el-select__wrapper) {
  min-height: 38px;
  border-radius: 4px;
  background: #f1f4f9;
  box-shadow: none;
}

.anr-list-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px 15px;
  gap: 16px;
}

.anr-list-heading-copy {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 14px;
}

.anr-list-heading-copy strong {
  color: #252f3d;
  font-size: 17px;
  font-weight: 700;
}

.anr-list-heading-copy span {
  color: #53647a;
  font-size: 13px;
}

.anr-list-heading-actions {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 8px;
}

.issue-page-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}

.issue-list-panel {
  overflow: hidden;
  border-color: #e3eaf3;
  border-radius: 7px;
}

.issue-filter-toolbar {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  padding: 15px 16px 13px;
  border-bottom: 1px solid #e9eef4;
  gap: 10px;
}

.filter-field {
  display: grid;
  min-width: 126px;
  gap: 5px;
}

.filter-field span {
  color: #5f6f84;
  font-size: 10px;
  font-weight: 600;
}

.filter-field :deep(.el-select__wrapper),
.issue-search :deep(.el-input__wrapper) {
  min-height: 34px;
  background: #f4f7fb;
  box-shadow: none;
}

.issue-search {
  width: 230px;
  margin-left: auto;
}

.issue-table-scroll {
  overflow-x: auto;
}

.issue-table {
  width: 100%;
  min-width: 1450px;
  border-collapse: collapse;
  white-space: nowrap;
}

.issue-table th {
  padding: 11px 12px;
  border-bottom: 1px solid #e6ebf1;
  color: #36465d;
  font-size: 11px;
  font-weight: 600;
  text-align: left;
  background: #f6f7f9;
}

.issue-table td {
  padding: 12px;
  border-top: 1px solid #edf1f6;
  color: #475971;
  font-size: 11px;
  vertical-align: middle;
}

.issue-checkbox-cell {
  width: 48px;
  text-align: center !important;
}

.issue-index-cell {
  width: 64px;
  color: #6d7d93 !important;
}

.issue-row {
  background: #fff;
}

.issue-row:hover,
.issue-row.is-expanded {
  background: #fbfcfe;
}

.issue-feature-cell {
  min-width: 600px;
}

.issue-feature-main {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 12px;
}

.issue-type-icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 6px;
  font-size: 9px;
  font-weight: 750;
}

.issue-type-icon--crash {
  color: #d3545d;
  background: #fff0f1;
}

.issue-type-icon--anr {
  color: #ad7326;
  background: #fff5e7;
}

.issue-type-icon--hang {
  color: #3e77bd;
  background: #edf5ff;
}

.issue-feature-copy {
  display: grid;
  min-width: 0;
  gap: 5px;
}

.issue-title-button {
  overflow: hidden;
  max-width: 520px;
  padding: 0;
  border: 0;
  color: #1769e8;
  font-size: 13px;
  font-weight: 700;
  text-align: left;
  text-overflow: ellipsis;
  background: transparent;
  cursor: pointer;
}

.issue-title-button:hover {
  text-decoration: underline;
}

.issue-feature-copy > small {
  display: flex;
  align-items: center;
  overflow: hidden;
  color: #66758a;
  font-size: 10px;
  gap: 9px;
}

.issue-feature-copy code {
  flex: 0 0 auto;
  color: #406995;
  font-family: ui-monospace, Consolas, monospace;
}

.issue-feature-copy > small span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.issue-expand-button {
  flex: 0 0 auto;
  margin-left: auto;
  padding: 5px 7px;
  border: 0;
  color: #1769ff;
  font-size: 10px;
  background: transparent;
  cursor: pointer;
}

.issue-time-cell {
  min-width: 150px;
  color: #34445a !important;
  font-variant-numeric: tabular-nums;
}

.issue-metric-cell {
  min-width: 170px;
  font-variant-numeric: tabular-nums;
}

.issue-metric-cell strong {
  color: #2c3d54;
  font-size: 13px;
}

.issue-metric-cell small {
  margin-left: 5px;
  color: #6f7f94;
  font-size: 10px;
}

.issue-rate-meter {
  overflow: hidden;
  width: 142px;
  height: 5px;
  margin-top: 6px;
  border-radius: 99px;
  background: #e9eef5;
}

.issue-rate-meter i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #527bd0;
}

.issue-version-pill,
.issue-version-range {
  display: inline-flex;
  padding: 4px 7px;
  border: 1px solid #dfe6ef;
  border-radius: 3px;
  color: #647187;
  font-size: 10px;
  background: #f8fafc;
}

.issue-platform-label {
  display: block;
  margin-top: 4px;
  color: #8290a1;
  font-size: 9px;
}

.assignee-select {
  width: 116px;
}

.assignee-select :deep(.el-select__wrapper) {
  min-height: 29px;
  padding: 0 7px;
  box-shadow: 0 0 0 1px #e3eaf3 inset;
}

.status-pill {
  display: inline-flex;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 10px;
}

.status-pill--todo {
  color: #a87318;
  background: #fff5df;
}

.status-pill--working {
  color: #326ec2;
  background: #edf4ff;
}

.status-pill--verification {
  color: #7d5bb2;
  background: #f4effc;
}

.status-pill--fixed {
  color: #27835f;
  background: #eaf7f0;
}

.issue-expanded-row > td {
  padding: 0 14px 14px 124px;
  background: #fbfcfe;
}

.issue-expanded-content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.issue-stack-card {
  display: grid;
  align-content: start;
  padding: 13px 15px;
  border: 1px solid #e5eaf1;
  border-radius: 5px;
  background: #fff;
  gap: 9px;
}

.issue-stack-card > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #475a73;
  font-size: 11px;
}


.issue-stack-title {
  color: #354961;
  font-size: 11px;
}

.issue-stack-card pre {
  overflow: auto;
  max-height: 180px;
  margin: 0;
  padding: 10px 12px;
  border-radius: 4px;
  color: #465970;
  font: 10px/1.65 ui-monospace, Consolas, monospace;
  background: #f4f6f9;
  white-space: pre-wrap;
}

.issue-label-list {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}

.issue-label-pill {
  display: inline-flex;
  padding: 5px 8px;
  border: 1px solid #f1dda8;
  border-radius: 3px;
  color: #bd8a1e;
  font-size: 10px;
  background: #fff8e8;
}

.issue-label-pill--red {
  border-color: #f0c8cb;
  color: #c34d58;
  background: #fff0f1;
}

.issue-label-pill--orange {
  border-color: #f2d1a6;
  color: #af7627;
  background: #fff5e8;
}

.issue-label-pill--blue {
  border-color: #cbdaf5;
  color: #416fc4;
  background: #eff5ff;
}

.issue-label-pill--green {
  border-color: #c9e8d9;
  color: #34815f;
  background: #eef8f3;
}



.empty-row {
  height: 90px;
  color: #8a96a7 !important;
  text-align: center;
}

.issue-list-footer {
  display: flex;
  justify-content: space-between;
  padding: 12px 16px;
  border-top: 1px solid #edf1f6;
  color: #8591a1;
  font-size: 10px;
}

.tag-distribution-list,
.issue-settings-list {
  display: grid;
  gap: 12px;
}

.tag-distribution-list > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 10px;
  border-bottom: 1px solid #edf1f6;
}

.tag-distribution-list strong {
  color: #68778c;
  font-size: 12px;
}

@media (width <= 900px) {
  .anr-criteria-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .anr-criteria-field--time {
    grid-column: span 3;
  }

  .issue-search {
    margin-left: 0;
  }

  .issue-expanded-content {
    grid-template-columns: 1fr;
  }
}

@media (width <= 620px) {
  .anr-query-panel {
    padding: 14px;
  }

  .anr-criteria-grid {
    grid-template-columns: 1fr;
  }

  .anr-criteria-field--time {
    grid-column: auto;
  }

  .anr-criteria-time-controls {
    flex-wrap: wrap;
  }

  .anr-time-aggregation,
  .anr-time-field-select {
    flex: 1 1 110px;
  }

  .anr-date-range {
    flex-basis: 100%;
  }

  .anr-query-actions {
    align-items: flex-start;
    flex-direction: column;
  }

  .anr-query-actions > div {
    flex-wrap: wrap;
  }

  .anr-list-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .anr-list-heading-actions {
    width: 100%;
  }

  .issue-page-actions {
    justify-content: flex-start;
  }

  .issue-filter-toolbar {
    align-items: stretch;
  }

  .filter-field,
  .issue-search {
    width: calc(50% - 6px);
    min-width: 0;
    flex: 1 1 calc(50% - 6px);
  }

  .issue-search {
    margin-left: 0;
  }

  .issue-expanded-row > td {
    padding-left: 12px;
  }

  .issue-list-footer {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }
}

.hang-issue-page :deep(.page-heading) {
  display: none;
}

.hang-query-panel,
.hang-trend-panel {
  margin-bottom: 14px;
  padding: 17px 18px;
  border-color: #e3eaf3;
  border-radius: 6px;
}

.hang-query-fields {
  display: grid;
  align-items: end;
  grid-template-columns: minmax(540px, 2.2fr) minmax(270px, 1fr) auto;
  gap: 14px 16px;
}

.hang-query-field {
  display: grid;
  min-width: 0;
  align-content: start;
  gap: 6px;
}

.hang-query-field > span {
  color: #52627a;
  font-size: 12px;
  font-weight: 600;
}

.hang-query-field--time {
  grid-column: span 1;
}

.hang-time-controls,
.hang-version-controls {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 7px;
}

.hang-time-controls > .el-select:first-child {
  width: 124px;
  flex: 0 0 124px;
}

.hang-time-controls > .el-date-editor {
  min-width: 220px;
  flex: 1 1 auto;
}

.hang-time-controls > .el-select:last-child {
  width: 114px;
  flex: 0 0 114px;
}

.hang-version-controls > .el-select:first-child {
  width: 72px;
  flex: 0 0 72px;
}

.hang-version-controls > .el-select:last-child {
  min-width: 0;
  flex: 1 1 auto;
}

.hang-query-field :deep(.el-select__wrapper),
.hang-query-field :deep(.el-input__wrapper),
.hang-query-field :deep(.el-date-editor) {
  min-height: 36px;
  border-radius: 4px;
  background: #eef2f8;
  box-shadow: none;
}

.hang-edit-fields {
  align-self: end;
}

.hang-query-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 15px;
  padding-top: 13px;
  border-top: 1px solid #edf1f6;
  gap: 12px;
}

.hang-query-footer > div {
  display: flex;
  align-items: center;
  margin-left: auto;
  gap: 8px;
}

.hang-query-notice {
  color: #388764;
  font-size: 11px;
}

.hang-trend-panel {
  padding: 0 18px 13px;
}

.hang-trend-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 54px;
  border-bottom: 1px solid #edf1f6;
}

.hang-trend-heading strong {
  color: #2c3a50;
  font-size: 15px;
}

.hang-collapse-button {
  padding: 4px 0;
  border: 0;
  color: #1769ff;
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
}

.hang-chart-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  padding: 12px 0;
  gap: 16px;
}

.hang-chart-controls {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 9px;
}

.hang-chart-controls > .el-select {
  width: 124px;
}

.hang-chart-controls > button {
  padding: 5px 8px;
  border: 1px solid transparent;
  border-radius: 4px;
  color: #69788d;
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
}

.hang-chart-controls > button.is-active {
  border-color: #dce7f7;
  color: #1769ff;
  background: #f2f7ff;
}

.hang-dimension-label {
  color: #69788d;
  font-size: 12px;
  white-space: nowrap;
}

.hang-metric-tabs {
  display: flex;
  align-items: center;
  overflow-x: auto;
  min-width: 0;
  gap: 15px;
  scrollbar-width: thin;
}

.hang-metric-tabs button {
  position: relative;
  min-height: 34px;
  padding: 0 2px;
  border: 0;
  color: #4b5b71;
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  white-space: nowrap;
}

.hang-metric-tabs button small {
  color: #a1a9b4;
  font-size: 10px;
}

.hang-metric-tabs button.is-active {
  color: #1769ff;
}

.hang-metric-tabs button.is-active::after {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2px;
  background: #1769ff;
  content: '';
}

.hang-chart-area {
  padding: 5px 4px 0;
}

.hang-list-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 57px;
  padding: 0 17px;
  border-bottom: 1px solid #e9eef4;
}

.hang-list-tabs {
  display: flex;
  align-self: stretch;
  gap: 22px;
}

.hang-list-tabs button {
  position: relative;
  padding: 0 2px;
  border: 0;
  color: #526178;
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
}

.hang-list-tabs button.is-active {
  color: #1769ff;
  font-weight: 650;
}

.hang-list-tabs button.is-active::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  background: #1769ff;
  content: '';
}

.hang-list-fields-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 58px;
  padding: 8px 17px;
  gap: 12px;
}

.hang-list-fields-row > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hang-list-summary {
  flex: 1 1 auto;
  color: #485a72;
  font-size: 12px;
}

.hang-distribution-view {
  display: grid;
  padding: 20px;
  gap: 16px;
}

.hang-distribution-view > strong {
  color: #34445a;
  font-size: 14px;
}

.hang-distribution-row {
  display: grid;
  align-items: center;
  grid-template-columns: 30px minmax(180px, 1fr) minmax(140px, 2fr) 100px;
  gap: 12px;
  color: #53637a;
  font-size: 12px;
}

.hang-distribution-row > span {
  color: #8a96a7;
}

.hang-distribution-row > i {
  overflow: hidden;
  height: 8px;
  border-radius: 10px;
  background: #edf1f6;
}

.hang-distribution-row > i em {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #4a8ff0;
}

.hang-distribution-row > small {
  color: #69788d;
  text-align: right;
}

.hang-readonly-tags {
  color: #738196 !important;
}

.hang-readonly-tags span {
  display: inline-block;
  margin-right: 4px;
}

.hang-issue-page .issue-table {
  min-width: 1850px;
}

@media (width <= 1100px) {
  .hang-query-fields {
    grid-template-columns: minmax(0, 1fr) minmax(220px, 0.8fr);
  }

  .hang-query-field--time {
    grid-column: span 2;
  }

  .hang-edit-fields {
    grid-column: 2;
  }

  .hang-chart-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (width <= 620px) {
  .hang-query-panel {
    padding: 13px;
  }

  .hang-query-fields {
    grid-template-columns: 1fr;
  }

  .hang-query-field--time,
  .hang-edit-fields {
    grid-column: auto;
  }

  .hang-time-controls {
    flex-wrap: wrap;
  }

  .hang-time-controls > .el-date-editor {
    min-width: 100%;
    flex: 1 1 100%;
  }

  .hang-query-footer,
  .hang-list-fields-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .hang-query-footer > div,
  .hang-list-fields-row > div {
    margin-left: 0;
  }

  .hang-chart-controls {
    flex-wrap: wrap;
  }

  .hang-list-heading {
    padding: 0 12px;
  }

  .hang-list-fields-row {
    padding: 10px 12px;
  }

  .hang-distribution-row {
    grid-template-columns: 22px minmax(120px, 1fr) 90px;
  }

  .hang-distribution-row > i {
    display: none;
  }
}
</style>
