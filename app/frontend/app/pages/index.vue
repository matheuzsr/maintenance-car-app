<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { CarFront, CircleGauge } from 'lucide-vue-next';
import {
  getMaintenanceAgenda,
  listMaintenanceRecords,
  maintenanceKeys,
} from '~/services/api/maintenance';
import { listVehicles, vehicleKeys } from '~/services/api/vehicles';
import { sortAgendaByUrgency } from '~/utils/maintenance';

definePageMeta({ middleware: 'auth' });
const { t, n, locale } = useI18n();
const session = useSessionStore();
const timezone = computed(() => session.user?.timezone ?? 'America/Sao_Paulo');
const canOfferPush = ref(false);
onMounted(() => {
  canOfferPush.value =
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window &&
    Notification.permission === 'default';
});
const selection = useVehicleSelectionStore();
useHead({ title: computed(() => t('dashboard.metaTitle')) });
const query = useQuery({ queryKey: vehicleKeys.all, queryFn: listVehicles });
const vehicle = computed(
  () =>
    query.data.value?.find(({ id }) => id === selection.selectedId) ??
    query.data.value?.[0],
);
const agenda = useQuery({
  queryKey: computed(() => maintenanceKeys.agenda(vehicle.value?.id ?? 'none')),
  queryFn: () => getMaintenanceAgenda(vehicle.value!.id),
  enabled: computed(() => Boolean(vehicle.value)),
});
const recentFilters = { page: 1, limit: 3 };
const recent = useQuery({
  queryKey: computed(() =>
    maintenanceKeys.records(vehicle.value?.id ?? 'none', recentFilters),
  ),
  queryFn: () => listMaintenanceRecords(vehicle.value!.id, recentFilters),
  enabled: computed(() => Boolean(vehicle.value)),
});
const recentDate = computed(
  () =>
    new Intl.DateTimeFormat(locale.value, {
      dateStyle: 'medium',
      timeZone: timezone.value,
    }),
);
const urgent = computed(() =>
  sortAgendaByUrgency(agenda.data.value ?? []).slice(0, 3),
);
const overdueCount = computed(
  () =>
    (agenda.data.value ?? []).filter(
      (entry) => entry.status.overallStatus === 'OVERDUE',
    ).length,
);
</script>
<template>
  <div class="entity-page">
    <header class="entity-heading">
      <div>
        <h1>{{ t('dashboard.title') }}</h1>
      </div>
    </header>
    <AppSkeleton v-if="query.isPending.value" />
    <AppErrorState
      v-else-if="query.isError.value"
      :title="t('dashboard.loadErrorTitle')"
      :description="t('dashboard.loadErrorDescription')"
      :retry-label="t('actions.tryAgain')"
      @retry="query.refetch()"
    />
    <AppEmptyState
      v-else-if="!vehicle"
      :title="t('vehicles.list.emptyTitle')"
      :description="t('vehicles.list.emptyDescription')"
      ><NuxtLink class="button-link" to="/vehicles/new">{{
        t('vehicles.list.create')
      }}</NuxtLink></AppEmptyState
    >
    <div v-else class="dashboard-grid">
      <div class="dashboard-vehicle">
        <section class="vehicle-summary">
          <CarFront :size="26" aria-hidden="true" />
          <div>
            <h2>{{ vehicle.nickname }}</h2>
            <span
              >{{ vehicle.brand }} {{ vehicle.model }} ·
              {{ vehicle.year }}</span
            >
          </div>
          <div class="summary-odometer">
            <CircleGauge :size="20" aria-hidden="true" /><strong class="tabular"
              >{{ n(vehicle.currentOdometerKm) }} km</strong
            >
          </div>
        </section>
        <div class="dashboard-actions">
          <NuxtLink
            class="button-link"
            :to="`/vehicles/${vehicle.id}/odometer`"
            >{{ t('dashboard.odometer.action') }}</NuxtLink
          ><NuxtLink
            class="button-link secondary"
            :to="`/vehicles/${vehicle.id}`"
            >{{ t('actions.seeDetails') }}</NuxtLink
          >
        </div>
      </div>
      <section class="dashboard-panel maintenance-panel">
        <h2>{{ t('dashboard.timeline.title') }}</h2>
        <p v-if="overdueCount" class="attention">
          {{ t('dashboard.timeline.attention', overdueCount) }}
        </p>
        <AppSkeleton v-if="agenda.isPending.value" />
        <AppErrorState
          v-else-if="agenda.isError.value"
          :title="t('maintenance.agenda.errorTitle')"
          :description="t('maintenance.agenda.errorDescription')"
          :retry-label="t('actions.tryAgain')"
          @retry="agenda.refetch()"
        />
        <AppEmptyState
          v-else-if="!urgent.length"
          :title="t('maintenance.agenda.emptyTitle')"
          :description="t('maintenance.agenda.emptyDescription')"
        />
        <div v-else>
          <MaintenanceStatus
            v-for="entry in urgent"
            :key="entry.plan.id"
            :entry="entry"
            compact
          />
        </div>
        <NuxtLink class="text-link" :to="`/vehicles/${vehicle.id}/agenda`">{{
          t('dashboard.timeline.openAgenda')
        }}</NuxtLink>
      </section>
      <DashboardCosts
        class="dashboard-costs"
        :vehicle-id="vehicle.id"
        :timezone="timezone"
      />
      <section
        class="dashboard-panel dashboard-recent"
        aria-labelledby="dashboard-recent-title"
      >
        <h2 id="dashboard-recent-title">{{ t('dashboard.recent.title') }}</h2>
        <AppSkeleton v-if="recent.isPending.value" />
        <AppErrorState
          v-else-if="recent.isError.value"
          :title="t('dashboard.recent.error')"
          :description="t('dashboard.loadErrorDescription')"
          :retry-label="t('actions.tryAgain')"
          @retry="recent.refetch()"
        />
        <p v-else-if="!recent.data.value?.data.length">
          {{ t('dashboard.recent.empty') }}
        </p>
        <ul v-else>
          <li v-for="record in recent.data.value.data" :key="record.id">
            <NuxtLink
              class="text-link"
              :to="`/vehicles/${vehicle.id}/history/${record.id}`"
            >
              {{ record.description }}
            </NuxtLink>
            <time :datetime="record.performedAt">{{
              recentDate.format(new Date(record.performedAt))
            }}</time>
          </li>
        </ul>
        <NuxtLink class="text-link" :to="`/vehicles/${vehicle.id}/history`">
          {{ t('navigation.history') }}
        </NuxtLink>
      </section>
      <section
        v-if="canOfferPush && overdueCount > 0"
        class="dashboard-panel dashboard-recent"
      >
        <h2>{{ t('dashboard.push.title') }}</h2>
        <p>{{ t('dashboard.push.description') }}</p>
        <NuxtLink class="text-link" to="/settings/notifications">{{
          t('notifications.inbox.settings')
        }}</NuxtLink>
      </section>
    </div>
  </div>
</template>
<style scoped>
.dashboard-grid,
.dashboard-vehicle {
  display: grid;
  gap: var(--space-4);
  align-content: start;
}
.dashboard-recent li {
  margin-block: var(--space-2);
}
.dashboard-recent time {
  display: block;
  color: var(--text-muted);
}
@media (min-width: 54rem) {
  .dashboard-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }
  .dashboard-costs {
    grid-column: 1 / -1;
  }
}
@media (min-width: 85rem) {
  .dashboard-grid {
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.15fr) minmax(0, 1fr);
    align-items: start;
  }
  .dashboard-costs {
    grid-column: auto;
  }
}
.vehicle-summary {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--panel-padding);
  background: var(--surface);
  border: 1px solid var(--border);
}
.vehicle-summary h2 {
  margin: 0;
}
.vehicle-summary span {
  color: var(--text-muted);
}
.summary-odometer {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 1.35rem;
}
.dashboard-actions {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.dashboard-grid :deep(.dashboard-panel) {
  padding: var(--panel-padding);
  border: 1px solid var(--border);
  border-top: 0.25rem solid var(--primary);
  background: var(--surface);
}
.maintenance-panel h2 {
  margin: 0.25rem 0;
}
.attention {
  color: var(--danger);
}
@media (max-width: 40rem) {
  .vehicle-summary {
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .summary-odometer {
    width: 100%;
    margin: 0;
  }
}
</style>
