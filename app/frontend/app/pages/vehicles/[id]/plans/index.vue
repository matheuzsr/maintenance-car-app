<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  deleteMaintenancePlan,
  listMaintenancePlans,
  maintenanceKeys,
} from '~/services/api/maintenance';
import type { MaintenanceCategory } from '~/types/api';

definePageMeta({ middleware: 'auth' });
const route = useRoute();
const { t, n } = useI18n();
const client = useQueryClient();
const { isOnline } = useOnlineStatus();
const id = computed(() => String(route.params.id));
const category = ref('');
const activity = ref('active');
const page = ref(1);
const limit = 20;
const filters = computed(() => ({
  page: page.value,
  limit,
  ...(category.value
    ? { category: category.value as MaintenanceCategory }
    : {}),
  ...(activity.value === 'all' ? {} : { active: activity.value === 'active' }),
}));
const query = useQuery({
  queryKey: computed(() => maintenanceKeys.plans(id.value, filters.value)),
  queryFn: () => listMaintenancePlans(id.value, filters.value),
});
const plans = computed(() => query.data.value?.data ?? []);
watch([id, category, activity], () => {
  page.value = 1;
});
watch(
  () => query.data.value?.meta.totalPages,
  (totalPages) => {
    if (totalPages !== undefined)
      page.value = Math.min(page.value, Math.max(1, totalPages));
  },
);
const categoryOptions = computed(() => [
  { label: t('maintenance.filters.allCategories'), value: '' },
  ...(
    [
      'ENGINE',
      'FILTERS',
      'BRAKES',
      'TRANSMISSION',
      'SUSPENSION',
      'TIRES',
      'ELECTRICAL',
      'COOLING',
      'OTHER',
    ] as MaintenanceCategory[]
  ).map((value) => ({ label: t(`maintenance.categories.${value}`), value })),
]);
const activityOptions = computed(() => [
  { label: t('maintenance.filters.active'), value: 'active' },
  { label: t('maintenance.filters.inactive'), value: 'inactive' },
  { label: t('maintenance.filters.all'), value: 'all' },
]);
const remove = useMutation({
  mutationFn: ({ vehicleId, itemId }: { vehicleId: string; itemId: string }) =>
    deleteMaintenancePlan(vehicleId, itemId),
  onSuccess: async (_, { vehicleId }) => {
    await Promise.all([
      client.invalidateQueries({ queryKey: maintenanceKeys.plans(vehicleId) }),
      client.invalidateQueries({
        queryKey: maintenanceKeys.agendaBase(vehicleId),
      }),
    ]);
  },
});
const deleteError = ref('');
const deleteOpen = ref(false);
const deleteTarget = ref<string>();
watch(id, () => {
  deleteOpen.value = false;
  deleteTarget.value = undefined;
  deleteError.value = '';
});
function confirmDelete(planId: string): void {
  if (!isOnline.value) return;
  deleteError.value = '';
  remove.mutate(
    { vehicleId: id.value, itemId: planId },
    {
      onError: () => {
        deleteError.value = t('maintenance.plans.deleteError');
      },
    },
  );
}
useHead({ title: computed(() => t('maintenance.plans.metaTitle')) });
</script>

<template>
  <div class="entity-page">
    <header class="entity-heading">
      <div>
        <h1>{{ t('maintenance.plans.title') }}</h1>
        <p>{{ t('maintenance.plans.description') }}</p>
      </div>
      <NuxtLink class="button-link" :to="`/vehicles/${id}/plans/new`">{{
        t('maintenance.plans.create')
      }}</NuxtLink>
    </header>
    <AppTabs
      :label="t('maintenance.vehicleNavigation')"
      :links="[
        { to: `/vehicles/${id}/agenda`, label: t('maintenance.links.agenda') },
        {
          to: `/vehicles/${id}/history`,
          label: t('maintenance.links.history'),
        },
        { to: `/vehicles/${id}`, label: t('maintenance.links.vehicle') },
      ]"
    />
    <div class="plan-filters">
      <AppSelect
        id="plan-filter-category"
        v-model="category"
        compact
        :label="t('maintenance.filters.category')"
        :options="categoryOptions"
      /><AppSelect
        id="plan-filter-active"
        v-model="activity"
        compact
        :label="t('maintenance.filters.activity')"
        :options="activityOptions"
      />
    </div>
    <AppSkeleton v-if="query.isPending.value" /><AppErrorState
      v-else-if="query.isError.value"
      :title="t('maintenance.plans.errorTitle')"
      :description="t('maintenance.plans.errorDescription')"
      :retry-label="t('actions.tryAgain')"
      @retry="query.refetch()"
    />
    <AppEmptyState
      v-else-if="!plans.length"
      :title="t('maintenance.plans.emptyTitle')"
      :description="t('maintenance.plans.emptyDescription')"
      ><NuxtLink class="button-link" :to="`/vehicles/${id}/plans/new`">{{
        t('maintenance.plans.create')
      }}</NuxtLink></AppEmptyState
    >
    <p v-if="deleteError" class="form-error" role="alert">{{ deleteError }}</p>
    <ul v-else class="plan-list">
      <li v-for="plan in plans" :key="plan.id">
        <div>
          <span>{{ t(`maintenance.categories.${plan.category}`) }}</span>
          <h2>{{ plan.name }}</h2>
          <p>
            {{
              t('maintenance.interval.summary', {
                months: Number(plan.intervalMonths) || '—',
                km: Number(plan.intervalKm) ? n(Number(plan.intervalKm)) : '—',
              })
            }}
          </p>
        </div>
        <AppStatusBadge
          :label="
            t(
              plan.active
                ? 'maintenance.plans.active'
                : 'maintenance.plans.inactive',
            )
          "
          :status="plan.active ? 'success' : 'neutral'"
        />
        <div class="row-actions">
          <NuxtLink
            v-if="plan.active"
            class="text-link"
            :to="`/vehicles/${id}/plans/${plan.id}/complete`"
            >{{ t('maintenance.records.complete.shortAction') }}</NuxtLink
          >
          <NuxtLink
            class="text-link"
            :to="`/vehicles/${id}/plans/${plan.id}/edit`"
            >{{ t('actions.edit') }}</NuxtLink
          ><AppButton
            variant="quiet"
            :loading="remove.isPending.value"
            :disabled="!isOnline"
            @click="
              deleteTarget = plan.id;
              deleteOpen = true;
            "
            >{{ t('actions.delete') }}</AppButton
          >
        </div>
      </li>
    </ul>
    <AppPagination
      v-model="page"
      :total="query.data.value?.meta.totalPages ?? 0"
      :label="t('maintenance.plans.pagination')"
    />
    <AppDeleteDialog
      v-model="deleteOpen"
      :message="t('maintenance.plans.deleteConfirm')"
      :disabled="!isOnline || remove.isPending.value"
      @confirm="deleteTarget && confirmDelete(deleteTarget)"
    />
  </div>
</template>

<style scoped>
.plan-filters {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 15rem));
  gap: 1rem;
}
.plan-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--border);
}
.plan-list li {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  border-bottom: 1px solid var(--border);
}
.plan-list h2,
.plan-list p {
  margin: 0.15rem 0;
}
.plan-list span,
.plan-list p {
  color: var(--text-muted);
  font-size: 0.82rem;
}
@media (max-width: 42rem) {
  .plan-filters {
    grid-template-columns: 1fr;
  }
  .plan-list li {
    grid-template-columns: 1fr auto;
  }
  .row-actions {
    grid-column: 1/-1;
    justify-content: flex-end;
  }
}
</style>
