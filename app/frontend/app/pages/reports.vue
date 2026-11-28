<script setup lang="ts">
import { useQueries, useQuery } from '@tanstack/vue-query';
import { getCostReport, reportKeys } from '~/services/api/expenses';
import { listVehicles, vehicleKeys } from '~/services/api/vehicles';
import type { CostReportPeriod, ExpenseCategory } from '~/types/api';
import { zonedLocalDateTimeToIso } from '~/utils/date-time';
import { combineCostReports } from '~/utils/cost-reports';
import { formatDecimalCurrency } from '~/utils/formatters';
definePageMeta({ middleware: 'auth' });
const { t, locale } = useI18n();
const session = useSessionStore();
const selection = useVehicleSelectionStore();
const period = ref<CostReportPeriod>('monthly');
const from = ref('');
const to = ref('');
const scope = ref('selected');
const vehicles = useQuery({
  queryKey: vehicleKeys.all,
  queryFn: listVehicles,
});
const vehicleIds = computed(() => {
  const items = vehicles.data.value ?? [];
  if (scope.value === 'all') return items.map(({ id }) => id);
  const selected =
    items.find(({ id }) => id === selection.selectedId) ?? items[0];
  return selected ? [selected.id] : [];
});
const timezone = computed(() => session.user?.timezone ?? 'America/Sao_Paulo');
const invalidRange = computed(() =>
  Boolean(from.value && to.value && from.value > to.value),
);
const queries = computed(() => {
  if (invalidRange.value) return [];

  const bounds = {
    period: period.value,
    from: from.value
      ? zonedLocalDateTimeToIso(`${from.value}T00:00:00`, timezone.value)
      : undefined,
    to: to.value
      ? zonedLocalDateTimeToIso(`${to.value}T23:59:59.999`, timezone.value)
      : undefined,
  };

  return vehicleIds.value.map((vehicleId) => {
    const filters = { ...bounds, vehicleId };
    return {
      queryKey: reportKeys.costs(filters),
      queryFn: () => getCostReport(filters),
    };
  });
});
const reports = useQueries({ queries });
const pending = computed(() =>
  reports.value.some((report) => report.isPending),
);
const failed = computed(() => reports.value.some((report) => report.isError));
const result = computed(() =>
  combineCostReports(reports.value.flatMap(({ data }) => (data ? [data] : []))),
);
const scopeOptions = computed(() => [
  { value: 'selected', label: t('reports.filters.selectedVehicle') },
  { value: 'all', label: t('reports.filters.allVehicles') },
]);
function retryReports(): void {
  if (vehicles.isError.value) void vehicles.refetch();
  for (const report of reports.value) {
    if (report.isError) void report.refetch();
  }
}
const periodOptions = computed(() => [
  { value: 'monthly', label: t('reports.filters.monthly') },
  { value: 'yearly', label: t('reports.filters.yearly') },
]);
useHead({ title: computed(() => t('reports.metaTitle')) });
</script>
<template>
  <div class="entity-page">
    <header class="entity-heading">
      <div>
        <h1>{{ t('reports.title') }}</h1>
      </div>
    </header>
    <div class="report-filters">
      <AppSelect
        id="report-scope"
        v-model="scope"
        compact
        :label="t('reports.filters.scope')"
        :options="scopeOptions"
      />
      <AppSelect
        id="report-period"
        v-model="period"
        compact
        :label="t('reports.filters.period')"
        :options="periodOptions"
      />
      <AppDatePicker
        id="report-from"
        v-model="from"
        :label="t('reports.filters.from')"
        :max="to || undefined"
      />
      <AppDatePicker
        id="report-to"
        v-model="to"
        :label="t('reports.filters.to')"
        :min="from || undefined"
      />
    </div>
    <small class="timezone-note">{{
      t('reports.filters.timezone', { timezone })
    }}</small>
    <AppSkeleton v-if="vehicles.isPending.value || pending" /><AppErrorState
      v-else-if="vehicles.isError.value || failed"
      :title="t('reports.errorTitle')"
      :description="t('reports.errorDescription')"
      :retry-label="t('actions.tryAgain')"
      @retry="retryReports"
    />
    <p v-else-if="invalidRange" role="alert" class="form-error">
      {{ t('reports.filters.invalidRange') }}
    </p>
    <AppEmptyState
      v-else-if="!vehicleIds.length"
      :title="t('vehicles.list.emptyTitle')"
      :description="t('vehicles.list.emptyDescription')"
    >
      <NuxtLink to="/vehicles/new" class="button-link">{{
        t('vehicles.list.create')
      }}</NuxtLink>
    </AppEmptyState>
    <template v-else
      ><CostSummary :summary="result.summary" />
      <section class="report-section">
        <h2>{{ t('reports.chart.title') }}</h2>
        <AppEmptyState
          v-if="!result.buckets.length"
          :title="t('reports.emptyTitle')"
          :description="t('reports.emptyDescription')"
        /><CostBars v-else :buckets="result.buckets" />
        <p v-if="result.buckets.length" class="chart-note">
          {{ t('reports.chart.omittedBuckets') }}
        </p>
      </section>
      <section class="report-section">
        <h2>{{ t('reports.categories.title') }}</h2>
        <ul class="category-costs">
          <li
            v-for="item in result.summary.expensesByCategory"
            :key="item.category"
          >
            <span>{{
              t(`expenses.categories.${item.category as ExpenseCategory}`)
            }}</span
            ><strong>{{ formatDecimalCurrency(item.total, locale) }}</strong>
          </li>
        </ul>
        <p>{{ t('reports.categories.disclaimer') }}</p>
      </section></template
    >
  </div>
</template>
<style scoped>
.report-filters {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 15rem));
  gap: var(--space-4);
  align-items: end;
}
.timezone-note,
.chart-note {
  color: var(--text-muted);
  font-size: 0.85rem;
}
.report-section {
  padding-block: var(--section-gap);
  border-top: 1px solid var(--border);
}
.category-costs {
  max-width: 34rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.category-costs li {
  display: flex;
  justify-content: space-between;
  padding-block: var(--space-3);
  border-bottom: 1px solid var(--border);
}
@media (max-width: 54rem) {
  .report-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 32rem) {
  .report-filters {
    grid-template-columns: 1fr;
  }
}
</style>
