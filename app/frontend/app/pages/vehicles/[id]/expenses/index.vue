<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  deleteExpense,
  expenseKeys,
  listExpenses,
  reportKeys,
} from '~/services/api/expenses';
import type { ExpenseCategory } from '~/types/api';
import { zonedLocalDateTimeToIso } from '~/utils/date-time';
import { formatDecimalCurrency } from '~/utils/formatters';

definePageMeta({ middleware: 'auth' });
const session = useSessionStore();
const route = useRoute();
const { t, locale } = useI18n();
const client = useQueryClient();
const { isOnline } = useOnlineStatus();
const id = computed(() => String(route.params.id));
const page = ref(1);
const category = ref('');
const from = ref('');
const to = ref('');
const deleteError = ref('');
const timezone = computed(() => session.user?.timezone ?? 'America/Sao_Paulo');
const filters = computed(() => ({
  page: page.value,
  limit: 20,
  ...(category.value ? { category: category.value as ExpenseCategory } : {}),
  ...(from.value
    ? { incurredFrom: zonedLocalDateTimeToIso(from.value, timezone.value) }
    : {}),
  ...(to.value
    ? { incurredTo: zonedLocalDateTimeToIso(to.value, timezone.value) }
    : {}),
}));
const query = useQuery({
  queryKey: computed(() => expenseKeys.list(id.value, filters.value)),
  queryFn: () => listExpenses(id.value, filters.value),
});
const categoryOptions = computed(() => [
  { value: '', label: t('expenses.filters.allCategories') },
  ...(
    ['LABOR', 'PARTS', 'DIAGNOSTICS', 'TOWING', 'OTHER'] as ExpenseCategory[]
  ).map((value) => ({ value, label: t(`expenses.categories.${value}`) })),
]);
watch([id, category, from, to], () => (page.value = 1));
watch(
  () => query.data.value?.meta.totalPages,
  (totalPages) => {
    if (totalPages !== undefined)
      page.value = Math.min(page.value, Math.max(1, totalPages));
  },
);
const remove = useMutation({
  mutationFn: ({ vehicleId, itemId }: { vehicleId: string; itemId: string }) =>
    deleteExpense(vehicleId, itemId),
  onSuccess: async (_, { vehicleId }) => {
    await Promise.all([
      client.invalidateQueries({ queryKey: expenseKeys.vehicle(vehicleId) }),
      client.invalidateQueries({ queryKey: reportKeys.vehicle(vehicleId) }),
    ]);
  },
});
const deleteOpen = ref(false);
const deleteTarget = ref<string>();
watch(id, () => {
  deleteOpen.value = false;
  deleteTarget.value = undefined;
  deleteError.value = '';
});
function confirmDelete(expenseId: string): void {
  if (!isOnline.value) return;
  deleteError.value = '';
  remove.mutate(
    { vehicleId: id.value, itemId: expenseId },
    {
      onError: (error) => {
        const status = (error as { response?: { status?: number } }).response
          ?.status;
        deleteError.value = t(
          status === 409 ? 'expenses.delete.conflict' : 'expenses.delete.error',
        );
      },
    },
  );
}
const formatDate = (value: string) =>
  new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeZone: session.user?.timezone,
  }).format(new Date(value));
useHead({ title: computed(() => t('expenses.list.metaTitle')) });
</script>

<template>
  <div class="entity-page">
    <header class="entity-heading">
      <div>
        <h1>{{ t('expenses.list.title') }}</h1>
        <p>{{ t('expenses.list.description') }}</p>
      </div>
      <NuxtLink class="button-link" :to="`/vehicles/${id}/expenses/new`">{{
        t('expenses.list.create')
      }}</NuxtLink>
    </header>
    <AppTabs
      :label="t('maintenance.vehicleNavigation')"
      :links="[
        { to: `/vehicles/${id}`, label: t('maintenance.links.vehicle') },
        {
          to: `/vehicles/${id}/history`,
          label: t('maintenance.links.history'),
        },
        { to: '/reports', label: t('navigation.reports') },
      ]"
    />
    <div class="expense-filters">
      <AppSelect
        id="expense-filter-category"
        v-model="category"
        compact
        :label="t('expenses.filters.category')"
        :options="categoryOptions"
      />
      <AppDatePicker
        id="expense-from"
        v-model="from"
        :max="to || undefined"
        :label="t('expenses.filters.from')"
        show-time
      />
      <AppDatePicker
        id="expense-to"
        v-model="to"
        :min="from || undefined"
        :label="t('expenses.filters.to')"
        show-time
      />
    </div>
    <AppSkeleton v-if="query.isPending.value" />
    <AppErrorState
      v-else-if="query.isError.value"
      :title="t('expenses.list.errorTitle')"
      :description="t('expenses.list.errorDescription')"
      :retry-label="t('actions.tryAgain')"
      @retry="query.refetch()"
    />
    <AppEmptyState
      v-else-if="!query.data.value?.data.length"
      :title="t('expenses.list.emptyTitle')"
      :description="t('expenses.list.emptyDescription')"
      ><NuxtLink class="button-link" :to="`/vehicles/${id}/expenses/new`">{{
        t('expenses.list.create')
      }}</NuxtLink></AppEmptyState
    >
    <p v-if="deleteError" class="form-error" role="alert">{{ deleteError }}</p>
    <ol
      v-if="query.data.value?.data.length"
      class="expense-list"
      :aria-label="t('expenses.list.label')"
    >
      <li v-for="expense in query.data.value.data" :key="expense.id">
        <NuxtLink :to="`/vehicles/${id}/expenses/${expense.id}`">
          <div>
            <time :datetime="expense.incurredAt">{{
              formatDate(expense.incurredAt)
            }}</time>
            <h2>{{ expense.description }}</h2>
            <p>
              {{ t(`expenses.categories.${expense.category}`)
              }}<span v-if="expense.maintenanceRecordId">
                · {{ t('expenses.list.linked') }}</span
              ><span v-if="expense.items.length > 1">
                · {{ t('expenses.list.itemCount', expense.items.length) }}</span
              >
            </p>
          </div>
          <strong class="tabular">{{
            formatDecimalCurrency(expense.amount, locale)
          }}</strong>
        </NuxtLink>
        <AppButton
          variant="quiet"
          :disabled="!isOnline"
          :loading="remove.isPending.value"
          @click="
            deleteTarget = expense.id;
            deleteOpen = true;
          "
          >{{ t('actions.delete') }}</AppButton
        >
      </li>
    </ol>
    <AppPagination
      v-model="page"
      :total="query.data.value?.meta.totalPages ?? 0"
      :label="t('expenses.list.pagination')"
    />
    <AppDeleteDialog
      v-model="deleteOpen"
      :message="t('expenses.delete.confirm')"
      :disabled="!isOnline || remove.isPending.value"
      @confirm="deleteTarget && confirmDelete(deleteTarget)"
    />
  </div>
</template>

<style scoped>
.expense-filters {
  display: flex;
  gap: var(--space-4);
  align-items: end;
}
.expense-filters > * {
  flex: 1;
}
.expense-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--border);
}
.expense-list li {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  border-bottom: 1px solid var(--border);
}
.expense-list a {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem;
  color: var(--text);
  text-decoration: none;
}
.expense-list h2,
.expense-list p {
  margin: 0.2rem 0;
}
.expense-list time,
.expense-list p {
  color: var(--text-muted);
  font-size: 0.85rem;
}
@media (max-width: 42rem) {
  .expense-filters {
    display: grid;
  }
  .expense-list li {
    grid-template-columns: 1fr;
  }
  .expense-list a {
    flex-direction: column;
  }
  .expense-list button {
    justify-self: end;
  }
}
</style>
