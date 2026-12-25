<script setup lang="ts">
defineProps<{ title: string; description?: string; eyebrow?: string }>()
</script>
<template>
  <section class="page-container">
    <header class="page-heading">
      <div class="heading-copy">
        <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <p v-if="description" class="description">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="actions"><slot name="actions" /></div>
    </header>
    <slot />
  </section>
</template>
<style scoped>
.page-container {
  min-width: 0;
}

.page-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  margin-bottom: 18px;
  gap: 20px;
}

.heading-copy {
  min-width: 0;
}

.eyebrow {
  margin: 0 0 5px;
  color: var(--brand-primary);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: var(--text-primary);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.28;
}

.description {
  max-width: 760px;
  margin: 5px 0 0;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.55;
}

.actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
}

@media (width <= 640px) {
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
    margin-bottom: 16px;
    gap: 12px;
  }

  h1 {
    font-size: 20px;
  }

  .actions {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
