<script setup lang="ts">
import { computed } from 'vue'

interface CopyrightLink {
  label: string
  href: string
}

const currentYear = new Date().getFullYear()
const enabled = computed(() => import.meta.env.VITE_COPYRIGHT_ENABLED !== 'false')
const company = computed(() => import.meta.env.VITE_COPYRIGHT_COMPANY?.trim() || import.meta.env.VITE_APP_TITLE || '')
const customText = computed(() => import.meta.env.VITE_COPYRIGHT_TEXT?.trim() || '')
const startYear = computed(() => {
  const value = Number(import.meta.env.VITE_COPYRIGHT_START_YEAR)
  return Number.isInteger(value) && value > 1900 && value <= currentYear ? value : currentYear
})
const yearText = computed(() =>
  startYear.value < currentYear ? `${startYear.value}-${currentYear}` : `${currentYear}`,
)
const links = computed<CopyrightLink[]>(() =>
  [
    {
      label: import.meta.env.VITE_COPYRIGHT_ICP_TEXT?.trim() || '',
      href: import.meta.env.VITE_COPYRIGHT_ICP_URL?.trim() || '',
    },
    {
      label: import.meta.env.VITE_COPYRIGHT_SECURITY_TEXT?.trim() || '',
      href: import.meta.env.VITE_COPYRIGHT_SECURITY_URL?.trim() || '',
    },
  ].filter((item) => item.label && item.href),
)
</script>

<template>
  <footer v-if="enabled" class="footer-copyright">
    <span v-if="customText">{{ customText }}</span>
    <span v-else>
      Copyright &copy; {{ yearText }}
      <template v-if="company">{{ company }}.</template>
      All rights reserved.
    </span>
    <nav v-if="links.length" aria-label="版权链接">
      <template v-for="(link, index) in links" :key="link.href">
        <span v-if="index" class="separator">/</span>
        <a :href="link.href" target="_blank" rel="noreferrer">{{ link.label }}</a>
      </template>
    </nav>
  </footer>
</template>

<style scoped>
.footer-copyright {
  display: flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  padding: 10px 24px 18px;
  color: var(--text-tertiary);
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
  gap: 10px;
}

.footer-copyright nav {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.footer-copyright a {
  color: inherit;
  text-decoration: none;
}

.footer-copyright a:hover {
  color: var(--brand-primary);
}

.separator {
  color: var(--text-tertiary);
}

@media (width <= 720px) {
  .footer-copyright {
    flex-direction: column;
    padding: 8px 16px 14px;
    gap: 4px;
  }
}
</style>
