<script setup lang="ts">
import Drawer from 'primevue/drawer';

defineProps<{ title: string; closeLabel: string }>();
const open = defineModel<boolean>({ required: true });
</script>

<template>
  <Drawer
    v-model:visible="open"
    position="bottom"
    block-scroll
    :header="title"
    :close-button-props="{ 'aria-label': closeLabel }"
    :pt="{
      mask: { class: 'ui-dialog-mask ui-dialog-mask--bottom' },
      root: { class: 'ui-dialog', 'aria-label': title },
      header: { class: 'ui-dialog-header' },
      content: { class: 'ui-dialog-content' },
      pcCloseButton: { root: { class: 'ui-dialog-close' } },
    }"
  >
    <slot />
  </Drawer>
</template>
