<script setup lang="ts">
import DatePicker from 'primevue/datepicker';
import { toLocalDateTimeInput } from '~/utils/date-time';

const props = defineProps<{
  id: string;
  label: string;
  min?: string;
  max?: string;
  showTime?: boolean;
  disabled?: boolean;
}>();
const value = defineModel<string>({ required: true });

function parse(input?: string): Date | undefined {
  if (!input) return undefined;
  const date = new Date(input.length === 10 ? `${input}T00:00` : input);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

const selected = computed(() => parse(value.value));
function update(date: Date | Date[] | (Date | null)[] | null | undefined) {
  if (date instanceof Date) {
    const local = toLocalDateTimeInput(date);
    value.value = props.showTime ? local : local.slice(0, 10);
  } else if (date == null) {
    value.value = '';
  }
}
</script>

<template>
  <div class="ui-native-field">
    <label :for="id">{{ label }}</label>
    <DatePicker
      :input-id="id"
      :model-value="selected"
      :min-date="parse(min)"
      :max-date="parse(max)"
      :disabled="disabled"
      :show-time="showTime"
      date-format="dd/mm/yy"
      hour-format="24"
      show-icon
      show-button-bar
      class="ui-datepicker"
      :pt="{ panel: { class: 'ui-datepicker-panel' } }"
      @update:model-value="update"
    />
  </div>
</template>

<style>
.ui-datepicker {
  display: flex;
  min-width: 0;
}
.ui-datepicker input {
  min-width: 0;
  flex: 1;
}
.ui-datepicker button,
.ui-datepicker-panel button {
  display: inline-grid;
  min-width: 2rem;
  min-height: 2rem;
  place-items: center;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.ui-datepicker > button {
  flex: 0 0 2.75rem;
}
.ui-datepicker-panel {
  max-width: calc(100vw - 1rem);
  padding: var(--space-2);
  color: var(--text);
  background: var(--surface-raised);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow);
}
.ui-datepicker-panel [data-pc-section='header'],
.ui-datepicker-panel [data-pc-section='buttonbar'],
.ui-datepicker-panel [data-pc-section='timepicker'] {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-1);
}
.ui-datepicker-panel table {
  width: 100%;
  text-align: center;
}
.ui-datepicker-panel [data-pc-section='day'] {
  display: grid;
  min-width: 1.875rem;
  min-height: 1.875rem;
  place-items: center;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.ui-datepicker-panel [data-pc-section='hourpicker'],
.ui-datepicker-panel [data-pc-section='minutepicker'] {
  display: grid;
  justify-items: center;
}
.ui-datepicker-panel [data-pc-section='timepicker'] {
  justify-content: center;
}
.ui-datepicker-panel button:hover,
.ui-datepicker-panel [data-pc-section='day']:hover,
.ui-datepicker-panel [aria-selected='true'] {
  background: var(--primary-soft);
}
.ui-datepicker-panel [data-p-disabled='true'] {
  opacity: 0.55;
  cursor: default;
}
.ui-datepicker-panel [data-p-hidden-accessible='true'] {
  position: absolute;
  clip-path: inset(50%);
}
</style>
