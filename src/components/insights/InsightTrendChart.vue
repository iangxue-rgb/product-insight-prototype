<script setup lang="ts">
import { computed, ref } from 'vue'

type ChartSeries = {
  name: string
  color: string
  values: number[]
  dash?: string
  showMarkers?: boolean
}
type ChartPoint = { x: number; y: number }
type DateBand = { left: number; width: number }

const props = withDefaults(
  defineProps<{
    series: ChartSeries[]
    labels?: string[]
    height?: number
    compact?: boolean
    showSingleLegend?: boolean
    denseLabels?: boolean
    hideLegend?: boolean
    verticalGridlines?: boolean
    intervalBands?: DateBand[]
    showValueLabels?: boolean
    valueFormatter?: (value: number) => string
  }>(),
  {
    labels: () => [],
    height: 190,
    compact: false,
    showSingleLegend: false,
    denseLabels: false,
    hideLegend: false,
    verticalGridlines: false,
    intervalBands: () => [],
    showValueLabels: false,
  },
)
const hoveredIndex = ref<number | null>(null)

function axisTickIndexes(count: number): number[] {
  if (count <= 0) return []
  if (!props.denseLabels) {
    return Array.from(
      new Set([
        0,
        Math.floor((count - 1) / 3),
        Math.floor(((count - 1) * 2) / 3),
        count - 1,
      ]),
    )
  }
  const step = Math.max(Math.ceil((count - 1) / 7), 1)
  return Array.from(
    new Set([
      ...Array.from({ length: count }, (_, index) => index).filter((index) => index % step === 0),
      count - 1,
    ]),
  )
}

const chartLines = computed(() => {
  const values = props.series.flatMap((item) => item.values)
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 1
  const spread = max - min || Math.abs(max) || 1
  const lower = min - spread * 0.12
  const upper = max + spread * 0.12
  const count = Math.max(props.series[0]?.values.length ?? 0, 1)
  const innerHeight = Math.max(props.height - 26, 20)

  return props.series.map((item) => {
    const coordinates: ChartPoint[] = item.values.map((value, index) => ({
      x: count === 1 ? 500 : (index / (count - 1)) * 1000,
      y: 8 + ((upper - value) / (upper - lower)) * innerHeight,
    }))
    const path = coordinates.reduce((result, point, index) => {
      if (index === 0) return `M ${point.x},${point.y}`
      const previous = coordinates[index - 1]!
      const beforePrevious = coordinates[Math.max(index - 2, 0)]!
      const next = coordinates[Math.min(index + 1, coordinates.length - 1)]!
      const control1 = {
        x: previous.x + (point.x - beforePrevious.x) / 6,
        y: previous.y + (point.y - beforePrevious.y) / 6,
      }
      const control2 = {
        x: point.x - (next.x - previous.x) / 6,
        y: point.y - (next.y - previous.y) / 6,
      }
      return `${result} C ${control1.x},${control1.y} ${control2.x},${control2.y} ${point.x},${point.y}`
    }, '')
    const markers = item.values
      .map((value, index) => ({ value, index }))
      .filter(({ index }) => index % Math.max(Math.floor(count / 8), 1) === 0 || index === count - 1)
      .map(({ value, index }) => ({
        x: count === 1 ? 500 : (index / (count - 1)) * 1000,
        y: 8 + ((upper - value) / (upper - lower)) * innerHeight,
        value,
      }))
    return { ...item, path, coordinates, markers }
  })
})

const visibleLabels = computed(() => {
  if (!props.labels.length) return []
  const indexes = axisTickIndexes(props.labels.length)
  if (props.showValueLabels && hoveredIndex.value !== null && !indexes.includes(hoveredIndex.value)) {
    const nearestIndex = indexes.reduce(
      (closest, index, currentIndex) =>
        Math.abs(index - hoveredIndex.value!) < Math.abs(indexes[closest]! - hoveredIndex.value!)
          ? currentIndex
          : closest,
      0,
    )
    indexes[nearestIndex] = hoveredIndex.value
    indexes.sort((left, right) => left - right)
  }
  return indexes.map((index) => ({
    index,
    label: props.labels[index],
    left: props.labels.length === 1 ? 50 : (index / (props.labels.length - 1)) * 100,
  }))
})

const valueLabelIndex = computed(() => {
  return hoveredIndex.value
})

const valueLabels = computed(() => {
  const index = valueLabelIndex.value
  if (!props.showValueLabels || index === null) return []
  const labels = chartLines.value.flatMap((line) => {
    const point = line.coordinates[index]
    const value = line.values[index]
    if (!point || value === undefined) return []
    return [{
      name: line.name,
      color: line.color,
      point,
      text: props.valueFormatter?.(value) ?? new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value),
      labelY: point.y,
    }]
  }).sort((left, right) => left.point.y - right.point.y)

  const minY = 15
  const maxY = Math.max(props.height - 17, minY)
  const minGap = 17
  let previousY = minY - minGap
  labels.forEach((label) => {
    label.labelY = Math.max(label.point.y, previousY + minGap)
    previousY = label.labelY
  })
  if (previousY > maxY) {
    const shift = previousY - maxY
    labels.forEach((label) => { label.labelY -= shift })
  }
  if (labels.length && labels[0]!.labelY < minY) {
    const shift = minY - labels[0]!.labelY
    labels.forEach((label) => { label.labelY += shift })
  }

  return labels
})

const valueLabelX = computed(() => {
  const count = Math.max(props.series[0]?.values.length ?? 0, 1)
  if (valueLabelIndex.value === null) return 0
  return count === 1 ? 500 : (valueLabelIndex.value / (count - 1)) * 1000
})

const isValueFocusActive = computed(() => props.showValueLabels && valueLabelIndex.value !== null)

const valueLabelBand = computed(() => {
  const count = Math.max(props.labels.length, 1)
  if (count === 1) return { left: 0, width: 1000 }
  const interval = 1000 / (count - 1)
  const center = valueLabelX.value
  const left = Math.max(0, center - interval / 2)
  const right = Math.min(1000, center + interval / 2)
  return { left, width: right - left }
})

function updateHoveredIndex(event: PointerEvent): void {
  const bounds = (event.currentTarget as SVGSVGElement).getBoundingClientRect()
  const count = props.labels.length || props.series[0]?.values.length || 1
  if (!bounds.width) return
  const ratio = Math.min(Math.max((event.clientX - bounds.left) / bounds.width, 0), 1)
  hoveredIndex.value = count === 1 ? 0 : Math.round(ratio * (count - 1))
}

function clearHoveredIndex(): void {
  hoveredIndex.value = null
}
</script>

<template>
  <div class="insight-chart" :class="{ 'is-compact': compact }">
    <div v-if="!hideLegend && !compact && (chartLines.length > 1 || showSingleLegend)" class="chart-legend">
      <span v-for="line in chartLines" :key="line.name"><i :style="{ background: line.color }" />{{ line.name }}</span>
    </div>
    <svg
      class="chart-svg"
      :viewBox="'0 0 1000 ' + height"
      preserveAspectRatio="none"
      role="img"
      aria-label="指标趋势图"
      @pointermove="updateHoveredIndex"
      @pointerleave="clearHoveredIndex"
    >
      <rect
        v-for="(band, index) in intervalBands"
        :key="'date-band-' + index"
        class="chart-interval-band"
        :x="band.left * 10"
        y="0"
        :width="band.width * 10"
        :height="height"
      />
      <rect
        v-if="isValueFocusActive"
        class="chart-value-band"
        :x="valueLabelBand.left"
        y="0"
        :width="valueLabelBand.width"
        :height="height"
      />
      <line
        v-for="line in 4"
        :key="line"
        class="chart-gridline"
        x1="0"
        x2="1000"
        :y1="line * ((height - 20) / 4)"
        :y2="line * ((height - 20) / 4)"
      />
      <line
        v-for="(label, index) in verticalGridlines ? labels : []"
        :key="'date-grid-' + label + '-' + index"
        class="chart-vertical-gridline"
        :x1="labels.length === 1 ? 500 : (index / (labels.length - 1)) * 1000"
        :x2="labels.length === 1 ? 500 : (index / (labels.length - 1)) * 1000"
        y1="8"
        :y2="height - 18"
      />
      <line
        v-if="isValueFocusActive"
        class="chart-value-guide"
        :x1="valueLabelX"
        :x2="valueLabelX"
        y1="8"
        :y2="height - 18"
      />
      <g v-for="line in chartLines" :key="line.name">
        <path class="chart-line" :d="line.path" :stroke="line.color" :stroke-dasharray="line.dash" />
        <template v-if="line.showMarkers !== false">
          <circle
            v-for="(marker, index) in line.markers"
            :key="line.name + '-' + index"
            class="chart-marker"
            :cx="marker.x"
            :cy="marker.y"
            r="3.5"
            :fill="line.color"
          />
        </template>
      </g>
    </svg>
    <div
      v-if="valueLabels.length"
      class="chart-value-label-layer"
      :style="{ height: `${height}px` }"
      aria-hidden="true"
    >
      <span
        v-for="item in valueLabels"
        :key="'value-' + item.name"
        :style="{ left: `${item.point.x / 10}%`, top: `${(item.labelY / height) * 100}%`, color: item.color }"
      >{{ item.text }}</span>
    </div>
    <div v-if="!compact && visibleLabels.length" class="chart-axis-labels">
      <span
        v-for="(tick, index) in visibleLabels"
        :key="tick.label + '-' + index"
        :class="{ 'is-focus-date': isValueFocusActive && tick.index === valueLabelIndex }"
        :style="{ left: String(tick.left) + '%' }"
        >{{ tick.label }}</span
      >
    </div>
  </div>
</template>

<style scoped>
.insight-chart {
  position: relative;
  width: 100%;
  min-width: 0;
}

.chart-legend {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 12px;
  gap: 16px;
}

.chart-legend span {
  display: inline-flex;
  align-items: center;
  color: var(--text-secondary);
  font-size: 12px;
  gap: 7px;
}

.chart-legend i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.chart-svg {
  display: block;
  overflow: visible;
  width: 100%;
}

.chart-gridline {
  stroke: var(--border-subtle);
  stroke-dasharray: 3 5;
  stroke-width: 1;
}

.chart-interval-band {
  fill: rgb(91 92 226 / 4%);
}

.chart-value-band {
  fill: rgb(91 92 226 / 6%);
}

.chart-vertical-gridline {
  stroke: var(--border-subtle);
  stroke-dasharray: 2 5;
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}

.chart-value-guide {
  stroke: var(--brand-primary);
  stroke-dasharray: 3 4;
  stroke-opacity: 0.42;
  stroke-width: 1.2;
  vector-effect: non-scaling-stroke;
}

.chart-line {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 3;
  vector-effect: non-scaling-stroke;
}

.chart-value-label-layer {
  position: absolute;
  z-index: 2;
  top: 0;
  left: 0;
  width: 100%;
  pointer-events: none;
}

.chart-value-label-layer span {
  position: absolute;
  padding: 1px 3px;
  transform: translate(7px, -50%);
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  background: color-mix(in srgb, var(--surface-raised) 94%, transparent);
  box-shadow: 0 1px 3px rgb(31 41 55 / 10%);
}

.chart-marker {
  stroke: var(--surface-raised);
  stroke-width: 2;
  vector-effect: non-scaling-stroke;
}

.chart-axis-labels {
  position: relative;
  height: 21px;
  margin-top: 5px;
  color: var(--text-tertiary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.chart-axis-labels span {
  position: absolute;
  transform: translateX(-50%);
  white-space: nowrap;
}

.chart-axis-labels span:first-child {
  transform: none;
}

.chart-axis-labels span:last-child {
  transform: translateX(-100%);
}

.chart-axis-labels span.is-focus-date {
  color: var(--brand-primary);
  font-weight: 700;
}

.is-compact .chart-svg {
  height: 52px;
}
</style>
