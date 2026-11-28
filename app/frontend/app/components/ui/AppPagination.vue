<script setup lang="ts">
import Paginator from 'primevue/paginator';
defineProps<{ label: string; total: number }>();
const page = defineModel<number>({ required: true });
const { t } = useI18n();
</script>

<template>
  <Paginator
    :first="page - 1"
    :rows="1"
    :total-records="total"
    :always-show="false"
    :pt="{ paginatorContainer: { 'aria-label': label } }"
    @page="page = $event.page + 1"
  >
    <template #container="{ prevPageCallback, nextPageCallback }">
      <div class="app-pagination">
        <AppButton
          variant="secondary"
          :disabled="page <= 1"
          @click="prevPageCallback"
        >
          {{ t('actions.previous') }}
        </AppButton>
        <span class="tabular" aria-live="polite">{{
          t('pagination.page', { page, total })
        }}</span>
        <AppButton
          variant="secondary"
          :disabled="page >= total"
          @click="nextPageCallback"
        >
          {{ t('actions.next') }}
        </AppButton>
      </div>
    </template>
  </Paginator>
</template>

<style scoped>
.app-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
</style>
