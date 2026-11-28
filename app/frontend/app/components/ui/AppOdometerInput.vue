<script setup lang="ts">
import { computed } from 'vue';
import InputNumber from 'primevue/inputnumber';

defineProps<{
  id: string;
  label: string;
  disabled?: boolean;
  min?: number;
  max?: number;
  errorId?: string;
}>();
const reading = defineModel<string>({ required: true });
const number = computed(() =>
  reading.value === '' ? null : Number(reading.value),
);
</script>

<template>
  <div class="ui-native-field">
    <label :for="id">{{ label }}</label>
    <InputNumber
      :input-id="id"
      :model-value="number"
      :disabled="disabled"
      :min="min"
      :max="max"
      :use-grouping="false"
      :max-fraction-digits="0"
      :invalid="Boolean(errorId)"
      :input-props="{ 'aria-describedby': errorId, inputmode: 'numeric' }"
      @update:model-value="reading = $event == null ? '' : String($event)"
    />
  </div>
</template>
