<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import {
  listMaintenancePlans,
  listMaintenanceRecords,
  maintenanceKeys,
} from '~/services/api/maintenance';
import { maintenanceRecordQuery } from '~/utils/maintenance-records';
import { formatDecimalCurrency } from '~/utils/formatters';

definePageMeta({ middleware: 'auth' });
const session = useSessionStore();
const route = useRoute();
const { t, n, locale } = useI18n();
const id = computed(() => String(route.params.id));
const page = ref(1);
const planId = ref('');
const limit = 20;
const filters = computed(() =>
  maintenanceRecordQuery(page.value, limit, planId.value || undefined),
);
const recordsQuery = useQuery({
  queryKey: computed(() => maintenanceKeys.records(id.value, filters.value)),
  queryFn: () => listMaintenanceRecords(id.value, filters.value),
});
const plansQuery = useQuery({
  queryKey: computed(() =>
    maintenanceKeys.plans(id.value, { page: 1, limit: 100 }),
  ),
  queryFn: () => listMaintenancePlans(id.value, { page: 1, limit: 100 }),
});
const planOptions = computed(() => [
  { label: t('maintenance.records.filters.allPlans'), value: '' },
  ...(plansQuery.data.value?.data ?? []).map((plan) => ({
    label: plan.name,
    value: plan.id,
  })),
]);
watch([id, planId], ([vehicleId], [previousVehicleId]) => {
  if (vehicleId !== previousVehicleId) planId.value = '';
  page.value = 1;
});
const formatDate = (value: string) =>
  new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeZone: session.user?.timezone,
  }).format(new Date(value));
const formatMoney = (value: string) =>
  formatDecimalCurrency(value, locale.value);
useHead({ title: computed(() => t('maintenance.records.list.metaTitle')) });
</script>

<template>
  <div class="entity-page">
    <header class="entity-heading">
      <div>
        <h1>{{ t('maintenance.records.list.title') }}</h1>
      </div>
      <NuxtLink class="button-link" :to="`/vehicles/${id}/history/new`">{{
        t('maintenance.records.list.create')
      }}</NuxtLink>
    </header>
    <AppTabs
      :label="t('maintenance.vehicleNavigation')"
      :links="[
        { to: `/vehicles/${id}`, label: t('maintenance.links.vehicle') },
        { to: `/vehicles/${id}/agenda`, label: t('maintenance.links.agenda') },
        { to: `/vehicles/${id}/plans`, label: t('maintenance.links.plans') },
        {
          to: `/vehicles/${id}/expenses`,
          label: t('maintenance.links.expenses'),
        },
      ]"
    />
    <AppSelect
      id="record-plan-filter"
      v-model="planId"
      compact
      :label="t('maintenance.records.filters.plan')"
      :options="planOptions"
    />
    <AppSkeleton v-if="recordsQuery.isPending.value" />
    <AppErrorState
      v-else-if="recordsQuery.isError.value"
      :title="t('maintenance.records.list.errorTitle')"
      :description="t('maintenance.records.list.errorDescription')"
      :retry-label="t('actions.tryAgain')"
      @retry="recordsQuery.refetch()"
    />
    <AppEmptyState
      v-else-if="!recordsQuery.data.value?.data.length"
      :title="t('maintenance.records.list.emptyTitle')"
      :description="t('maintenance.records.list.emptyDescription')"
    >
      <NuxtLink class="button-link" :to="`/vehicles/${id}/history/new`">{{
        t('maintenance.records.list.create')
      }}</NuxtLink>
    </AppEmptyState>
    <ol
      v-else
      class="record-list"
      :aria-label="t('maintenance.records.list.label')"
    >
      <li v-for="record in recordsQuery.data.value.data" :key="record.id">
        <NuxtLink :to="`/vehicles/${id}/history/${record.id}`">
          <div>
            <time :datetime="record.performedAt">{{
              formatDate(record.performedAt)
            }}</time>
            <h2>{{ record.description }}</h2>
            <p>
              {{ n(record.odometerKm) }} km<span v-if="record.workshop">
                · {{ record.workshop }}</span
              >
            </p>
          </div>
          <strong class="tabular">{{ formatMoney(record.totalCost) }}</strong>
        </NuxtLink>
      </li>
    </ol>
    <AppPagination
      v-model="page"
      :total="recordsQuery.data.value?.meta.totalPages ?? 0"
      :label="t('maintenance.records.list.pagination')"
    />
  </div>
</template>

<style scoped>
.record-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--border);
}
.record-list a {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem;
  color: var(--text);
  border-bottom: 1px solid var(--border);
  text-decoration: none;
}
.record-list a:hover {
  background: var(--surface-muted);
}
.record-list h2,
.record-list p {
  margin: 0.2rem 0;
}
.record-list time,
.record-list p {
  color: var(--text-muted);
  font-size: 0.85rem;
}
@media (max-width: 38rem) {
  .record-list a {
    flex-direction: column;
  }
}
</style>
