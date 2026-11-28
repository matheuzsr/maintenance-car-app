<script setup lang="ts">
import Checkbox from 'primevue/checkbox';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import type { CreateOdometerReadingInput } from '~/types/api';
import {
  createOdometerReading,
  listOdometerReadings,
  vehicleKeys,
} from '~/services/api/vehicles';
import { maintenanceKeys } from '~/services/api/maintenance';
import {
  toZonedDateTimeInput,
  zonedLocalDateTimeToIso,
} from '~/utils/date-time';

definePageMeta({ middleware: 'auth' });
const route = useRoute();
const { t, n, locale } = useI18n();
const client = useQueryClient();
const session = useSessionStore();
const timezone = computed(() => session.user?.timezone ?? 'America/Sao_Paulo');
const { isOnline } = useOnlineStatus();
const id = computed(() => String(route.params.id));
const formatDate = (value: string) =>
  new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: timezone.value,
  }).format(new Date(value));
useHead({ title: computed(() => t('odometer.metaTitle')) });
const query = useQuery({
  queryKey: computed(() => vehicleKeys.odometer(id.value)),
  queryFn: () => listOdometerReadings(id.value),
});
const odometerKm = ref('');
const recordedAt = ref(toZonedDateTimeInput(new Date(), timezone.value));
const confirmLowerReading = ref(false);
const error = ref('');
const saved = ref(false);
const mutation = useMutation({
  mutationFn: (body: CreateOdometerReadingInput) =>
    createOdometerReading(id.value, body),
  onSuccess: async () => {
    saved.value = true;
    odometerKm.value = '';
    confirmLowerReading.value = false;
    await Promise.all([
      client.invalidateQueries({ queryKey: vehicleKeys.odometer(id.value) }),
      client.invalidateQueries({ queryKey: vehicleKeys.all }),
      client.invalidateQueries({ queryKey: vehicleKeys.detail(id.value) }),
      client.invalidateQueries({
        queryKey: maintenanceKeys.agendaBase(id.value),
      }),
    ]);
  },
  onError: () => {
    error.value = t('odometer.createError');
  },
});
function submit(): void {
  if (!isOnline.value || mutation.isPending.value) return;
  saved.value = false;
  const value = Number(odometerKm.value);
  const recordedAtIso = zonedLocalDateTimeToIso(
    recordedAt.value,
    timezone.value,
  );
  if (
    !odometerKm.value.trim() ||
    !Number.isInteger(value) ||
    value < 0 ||
    !recordedAtIso
  ) {
    error.value = t('validation.reviewFields');
    return;
  }
  error.value = '';
  mutation.mutate({
    odometerKm: value,
    recordedAt: recordedAtIso,
    confirmLowerReading: confirmLowerReading.value,
  });
}
</script>
<template>
  <div class="entity-page">
    <header class="entity-heading">
      <div>
        <h1>{{ t('odometer.title') }}</h1>
      </div>
      <NuxtLink class="text-link" :to="`/vehicles/${id}`">{{
        t('odometer.back')
      }}</NuxtLink>
    </header>
    <form class="entity-form compact-form" @submit.prevent="submit">
      <AppOdometerInput
        id="reading"
        v-model="odometerKm"
        :label="t('odometer.fields.value')"
      />
      <AppDatePicker
        id="reading-at"
        v-model="recordedAt"
        :label="t('odometer.fields.recordedAt')"
        show-time
      />
      <label class="checkbox-field"
        ><Checkbox
          v-model="confirmLowerReading"
          binary
          :pt="{ box: { hidden: true } }"
        />{{ t('odometer.fields.confirmLower') }}</label
      >
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <AppButton
        type="submit"
        :loading="mutation.isPending.value"
        :disabled="!isOnline"
        >{{ t('odometer.action') }}</AppButton
      >
      <AppToast
        :message="saved ? t('odometer.saved') : ''"
        @close="saved = false"
      />
    </form>
    <section class="odometer-history">
      <h2>{{ t('odometer.history') }}</h2>
      <AppSkeleton v-if="query.isPending.value" /><AppErrorState
        v-else-if="query.isError.value"
        :title="t('odometer.errorTitle')"
        :description="t('odometer.errorDescription')"
        :retry-label="t('actions.tryAgain')"
        @retry="query.refetch()"
      /><AppEmptyState
        v-else-if="!query.data.value?.data.length"
        :title="t('odometer.emptyTitle')"
        :description="t('odometer.emptyDescription')"
      />
      <AppTable
        v-else
        :caption="t('odometer.history')"
        :rows="query.data.value.data"
        :columns="[
          t('odometer.fields.value'),
          t('odometer.fields.recordedAt'),
          t('odometer.sourceLabel'),
        ]"
      >
        <template #cell="{ row: reading, index }">
          <strong v-if="index === 0" class="tabular"
            >{{ n(reading.odometerKm) }} km</strong
          >
          <time v-else-if="index === 1" :datetime="reading.recordedAt">{{
            formatDate(reading.recordedAt)
          }}</time>
          <template v-else>{{
            t(`odometer.source.${reading.source}`)
          }}</template>
        </template>
      </AppTable>
    </section>
  </div>
</template>

<style scoped>
.odometer-history {
  display: grid;
  gap: var(--space-3);
}
</style>
