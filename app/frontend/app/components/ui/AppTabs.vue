<script setup lang="ts">
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';

defineProps<{ label: string; links: { to: string; label: string }[] }>();
const route = useRoute();
</script>

<template>
  <Tabs :value="route.path">
    <TabList
      :pt="{
        content: { class: 'app-tabs', role: 'navigation', 'aria-label': label },
      }"
    >
      <Tab v-for="link in links" :key="link.to" :value="link.to" as-child>
        <NuxtLink :to="link.to">{{ link.label }}</NuxtLink>
      </Tab>
    </TabList>
  </Tabs>
</template>

<style>
.app-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  border-bottom: 1px solid var(--border);
}
.app-tabs a {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--primary);
  font-weight: 680;
}
.app-tabs [aria-current='page'] {
  text-decoration-thickness: 0.15rem;
}
</style>
