<script setup lang="ts">
import Message from 'primevue/message';
defineProps<{ message: string }>();
defineEmits<{ close: [] }>();
const { t } = useI18n();
</script>

<template>
  <div>
    <Message
      v-if="message"
      :pt="{
        root: { role: 'status', 'aria-live': 'polite' },
        content: { class: 'app-toast' },
      }"
    >
      <span>{{ message }}</span>
      <AppButton type="button" variant="quiet" @click="$emit('close')">
        {{ t('actions.close') }}
      </AppButton>
    </Message>
  </div>
</template>

<style scoped>
:deep(.app-toast) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border);
  background: var(--surface-raised);
}
</style>
