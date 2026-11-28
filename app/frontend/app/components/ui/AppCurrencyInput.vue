<script setup lang="ts">
defineProps<{ id: string; label: string; disabled?: boolean }>();
const amount = defineModel<string>({ required: true });
</script>

<template>
  <AppInput
    :id="id"
    v-model="amount"
    :label="label"
    :disabled="disabled"
    inputmode="decimal"
  />
</template>
