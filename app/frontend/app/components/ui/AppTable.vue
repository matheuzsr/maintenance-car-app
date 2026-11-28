<script setup lang="ts" generic="Row extends object">
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';

defineProps<{ rows: Row[]; columns: string[]; caption: string }>();
defineSlots<{ cell(props: { row: Row; index: number }): unknown }>();
</script>

<template>
  <DataTable
    :value="rows"
    class="app-table"
    :pt="{ table: { 'aria-label': caption } }"
  >
    <Column v-for="(column, index) in columns" :key="column" :header="column">
      <template #body="{ data }"
        ><slot name="cell" :row="data" :index="index"
      /></template>
    </Column>
  </DataTable>
</template>

<style scoped>
.app-table :deep(table) {
  width: 100%;
  border-collapse: collapse;
  text-align: start;
}
.app-table :deep(th),
.app-table :deep(td) {
  padding: 0.625rem var(--space-2);
  border-bottom: 1px solid var(--border);
  text-align: start;
  overflow-wrap: anywhere;
}
.app-table :deep(th) {
  color: var(--text-muted);
}
</style>
