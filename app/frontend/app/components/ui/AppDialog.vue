<script setup lang="ts">
import Dialog from 'primevue/dialog';

withDefaults(
  defineProps<{
    modelValue: boolean;
    title: string;
    closeLabel: string;
    position?: 'center' | 'bottom';
  }>(),
  { position: 'center' },
);

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  close: [];
}>();
</script>

<template>
  <Dialog
    :visible="modelValue"
    :position="position"
    modal
    dismissable-mask
    :header="title"
    :close-button-props="{ 'aria-label': closeLabel }"
    :pt="{
      mask: {
        class: [
          'ui-dialog-mask',
          { 'ui-dialog-mask--bottom': position === 'bottom' },
        ],
      },
      root: { class: 'ui-dialog' },
      header: { class: 'ui-dialog-header' },
      pcCloseButton: { root: { class: 'ui-dialog-close' } },
      content: { class: 'ui-dialog-content' },
      footer: { class: 'ui-dialog-footer' },
    }"
    @update:visible="emit('update:modelValue', $event)"
    @hide="emit('close')"
  >
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </Dialog>
</template>
