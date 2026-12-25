<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useSystemSettingsStore } from '@/stores/settings'
import { useThemeStore } from '@/stores/theme'

const props = withDefaults(
  defineProps<{
    enabled?: boolean
  }>(),
  {
    enabled: true,
  },
)

const auth = useAuthStore()
const settings = useSystemSettingsStore()
const theme = useThemeStore()
const watermarkEnabled = computed(
  () => props.enabled && settings.getBoolean('ui.watermark.enabled', import.meta.env.VITE_WATERMARK_ENABLED === 'true'),
)
const showUser = computed(() =>
  settings.getBoolean('ui.watermark.showUser', import.meta.env.VITE_WATERMARK_SHOW_USER !== 'false'),
)
const showRole = computed(() =>
  settings.getBoolean('ui.watermark.showRole', import.meta.env.VITE_WATERMARK_SHOW_ROLE !== 'false'),
)
const showTime = computed(() =>
  settings.getBoolean('ui.watermark.showTime', import.meta.env.VITE_WATERMARK_SHOW_TIME === 'true'),
)
const opacity = computed(() =>
  normalizeNumber(settings.getString('ui.watermark.opacity', import.meta.env.VITE_WATERMARK_OPACITY), 0.12, 0.02, 0.28),
)
const rotate = computed(() =>
  normalizeNumber(settings.getString('ui.watermark.rotate', import.meta.env.VITE_WATERMARK_ROTATE), -22, -45, 0),
)
const gapX = computed(() =>
  normalizeNumber(settings.getString('ui.watermark.gapX', import.meta.env.VITE_WATERMARK_GAP_X), 260, 180, 420),
)
const gapY = computed(() =>
  normalizeNumber(settings.getString('ui.watermark.gapY', import.meta.env.VITE_WATERMARK_GAP_Y), 150, 100, 280),
)

const lines = computed(() => {
  const customText = settings.getString('ui.watermark.text', import.meta.env.VITE_WATERMARK_TEXT)?.trim()
  const result: string[] = []
  if (customText) result.push(customText)
  if (showUser.value && auth.profile) {
    result.push(
      showRole.value
        ? `${auth.profile.displayName || auth.profile.username} / ${auth.profile.username}`
        : auth.profile.username,
    )
  }
  if (showTime.value) result.push(formatTime(new Date()))
  if (!result.length) result.push(import.meta.env.VITE_APP_TITLE ?? 'Admin Console')
  return result
})

const watermarkStyle = computed(() => ({
  backgroundImage: `url("${createWatermark(lines.value)}")`,
}))

function normalizeNumber(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

function formatTime(value: Date): string {
  const pad = (item: number) => String(item).padStart(2, '0')
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(
    value.getMinutes(),
  )}`
}

function createWatermark(textLines: string[]): string {
  if (typeof globalThis.document === 'undefined') return ''
  const ratio = globalThis.devicePixelRatio || 1
  const canvas = globalThis.document.createElement('canvas')
  canvas.width = Math.floor(gapX.value * ratio)
  canvas.height = Math.floor(gapY.value * ratio)
  const context = canvas.getContext('2d')
  if (!context) return ''

  context.scale(ratio, ratio)
  context.clearRect(0, 0, gapX.value, gapY.value)
  context.translate(gapX.value / 2, gapY.value / 2)
  context.rotate((rotate.value * Math.PI) / 180)
  context.font = '13px Inter, "PingFang SC", "Microsoft YaHei", sans-serif'
  context.fillStyle = theme.isDark ? `rgba(255, 255, 255, ${opacity.value})` : `rgba(15, 23, 42, ${opacity.value})`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  textLines.forEach((line, index) => {
    context.fillText(line, 0, (index - (textLines.length - 1) / 2) * 22)
  })
  return canvas.toDataURL('image/png')
}

onMounted(() => {
  void settings.ensureRuntimeLoaded()
})
</script>

<template>
  <div v-if="watermarkEnabled" class="app-watermark" :style="watermarkStyle" aria-hidden="true" />
</template>

<style scoped>
.app-watermark {
  position: fixed;
  z-index: 3000;
  pointer-events: none;
  inset: 0;
}
</style>
