<script setup lang="ts">
const { t } = useI18n();
const preferences = usePreferencesStore();
onMounted(preferences.initialize);
onUnmounted(preferences.dispose);
</script>

<template>
  <div class="public-shell">
    <a class="skip-link" href="#main-content">{{ t('a11y.skipToContent') }}</a>
    <header class="public-header">
      <NuxtLink to="/" class="public-brand"
        ><span aria-hidden="true">G</span>{{ t('app.name') }}</NuxtLink
      >
      <ThemeControl />
    </header>
    <main id="main-content" class="public-main"><slot /></main>
  </div>
</template>

<style scoped>
.public-shell {
  min-height: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr;
  width: min(100% - 2 * var(--page-padding), 72rem);
  margin-inline: auto;
}
.public-header {
  min-height: 5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  border-bottom: 1px solid var(--border);
}
.public-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  font-weight: 780;
  text-decoration: none;
}
.public-brand span {
  width: 2rem;
  height: 2rem;
  display: grid;
  place-items: center;
  color: var(--on-primary);
  background: var(--primary);
  border-radius: var(--radius-sm);
}
.public-header :deep(.ui-select-field) {
  width: min(10rem, 40vw);
}
.public-main {
  display: grid;
  place-items: center;
  padding-block: var(--section-gap);
}
</style>
