<script setup lang="ts">
defineProps<{ message: string; disabled?: boolean }>();
const open = defineModel<boolean>({ required: true });
const emit = defineEmits<{ confirm: [] }>();
const { t } = useI18n();
</script>

<template>
  <AppDialog
    v-model="open"
    :title="t('actions.delete')"
    :close-label="t('actions.close')"
  >
    <p>{{ message }}</p>
    <template #footer>
      <div class="row-actions">
        <AppButton variant="secondary" autofocus @click="open = false">{{
          t('actions.cancel')
        }}</AppButton>
        <AppButton
          variant="danger"
          :disabled="disabled"
          @click="
            open = false;
            emit('confirm');
          "
          >{{ t('actions.delete') }}</AppButton
        >
      </div>
    </template>
  </AppDialog>
</template>
