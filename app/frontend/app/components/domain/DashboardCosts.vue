<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import {
  getCostReport,
  reportKeys,
  type CostReportFilters,
} from '~/services/api/expenses';
import { dashboardCostWindow } from '~/utils/cost-reports';
import { formatDecimalCurrency } from '~/utils/formatters';

const props = defineProps<{ vehicleId: string; timezone: string }>();
const { t, locale } = useI18n();
const costWindow = computed(() =>
  dashboardCostWindow(new Date(), props.timezone),
);
const filters = computed<CostReportFilters>(() => ({
  vehicleId: props.vehicleId,
  period: 'monthly',
  from: costWindow.value.from,
  to: costWindow.value.to,
}));
const costs = useQuery({
  queryKey: computed(() => reportKeys.costs(filters.value)),
  queryFn: () => getCostReport(filters.value),
});
const months = computed(() =>
  costWindow.value.periods.map((period) => ({
    period,
    total:
      costs.data.value?.buckets.find((bucket) => bucket.period === period)
        ?.total ?? '0.00',
  })),
);
const money = (value: string) => formatDecimalCurrency(value, locale.value);
</script>

<template>
  <section class="dashboard-panel" aria-labelledby="dashboard-cost-title">
    <h2 id="dashboard-cost-title">{{ t('dashboard.cost.title') }}</h2>
    <AppSkeleton v-if="costs.isPending.value" />
    <AppErrorState
      v-else-if="costs.isError.value"
      :title="t('reports.errorTitle')"
      :description="t('reports.errorDescription')"
      :retry-label="t('actions.tryAgain')"
      @retry="costs.refetch()"
    />
    <template v-else>
      <dl class="dashboard-cost-totals">
        <div>
          <dt>{{ t('dashboard.cost.thisMonth') }}</dt>
          <dd>{{ money(months.at(-1)?.total ?? '0.00') }}</dd>
        </div>
        <div>
          <dt>{{ t('dashboard.cost.previousMonth') }}</dt>
          <dd>{{ money(months.at(-2)?.total ?? '0.00') }}</dd>
        </div>
      </dl>
      <CostBars :buckets="months" />
      <NuxtLink to="/reports" class="text-link">{{
        t('navigation.reports')
      }}</NuxtLink>
    </template>
  </section>
</template>

<style scoped>
.dashboard-cost-totals {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 2rem;
}
.dashboard-cost-totals dt {
  color: var(--text-muted);
}
.dashboard-cost-totals dd {
  margin: 0.25rem 0 0;
  font-size: 1.25rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.text-link {
  display: inline-block;
  margin-top: 1rem;
}
</style>
