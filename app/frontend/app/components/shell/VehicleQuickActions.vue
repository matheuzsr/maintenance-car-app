<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next';

const props = defineProps<{
  vehicleId?: string;
  loading: boolean;
  online: boolean;
}>();
const open = defineModel<boolean>({ required: true });
const { t } = useI18n();
const quickActions = [
  { id: 'odometer', path: 'odometer' },
  { id: 'maintenance', path: 'history/new' },
  { id: 'expense', path: 'expenses/new' },
];

async function selectAction(path: string): Promise<void> {
  if (!props.vehicleId || !props.online) return;
  open.value = false;
  await navigateTo(`/vehicles/${props.vehicleId}/${path}`);
}
</script>

<template>
  <AppDialog
    v-model="open"
    :title="t('quickAction.title')"
    :close-label="t('actions.close')"
  >
    <AppSkeleton v-if="loading" />
    <NuxtLink
      v-else-if="!vehicleId && online"
      class="button-link"
      to="/vehicles/new"
      @click="open = false"
      >{{ t('vehicles.list.create') }}</NuxtLink
    >
    <div v-else-if="vehicleId" class="quick-action-list">
      <button
        v-for="action in quickActions"
        :key="action.id"
        type="button"
        :disabled="!online"
        @click="selectAction(action.path)"
      >
        <span>{{ t(`quickAction.${action.id}`) }}</span>
        <ChevronRight :size="18" aria-hidden="true" />
      </button>
    </div>
    <p v-else>{{ t('states.offline.description') }}</p>
  </AppDialog>
</template>

<style scoped>
.quick-action-list {
  display: grid;
  border-block: 1px solid var(--border);
}
.quick-action-list button {
  min-height: 3.25rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-block: var(--space-3);
  color: var(--text-muted);
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--border);
}
.quick-action-list button:last-child {
  border-bottom: 0;
}
.quick-action-list button:enabled {
  color: var(--text);
  cursor: pointer;
}
.quick-action-list button:enabled:hover {
  color: var(--primary);
}
</style>
