<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { getApiHealth } from '~/services/api/health';

definePageMeta({ layout: 'public' });
const { t } = useI18n();
useHead({ title: computed(() => t('health.title')) });
const health = useQuery({
  queryKey: ['api-health'],
  queryFn: getApiHealth,
  retry: false,
});
</script>

<template>
  <section class="entity-page">
    <h1>{{ t('health.title') }}</h1>
    <AppSkeleton v-if="health.isPending.value" />
    <AppErrorState
      v-else-if="health.isError.value"
      :title="t('health.unavailable')"
      :description="t('health.retryDescription')"
      :retry-label="t('actions.tryAgain')"
      @retry="health.refetch()"
    />
    <p v-else role="status">{{ t('health.available') }}</p>
  </section>
</template>
