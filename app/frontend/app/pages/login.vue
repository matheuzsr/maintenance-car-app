<script setup lang="ts">
definePageMeta({ layout: 'public', middleware: 'guest' });
const { t } = useI18n();
const route = useRoute();
useHead({ title: computed(() => t('login.metaTitle')) });
const email = ref('');
const password = ref('');
const error = ref('');
const submitting = ref(false);
async function submit(): Promise<void> {
  submitting.value = true;
  error.value = '';
  try {
    await useSessionStore().establish('login', {
      email: email.value,
      password: password.value,
    });
    await navigateTo('/');
  } catch {
    error.value = t('login.error');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="auth-panel" aria-labelledby="login-title">
    <div class="auth-intro">
      <h1 id="login-title">{{ t('login.title') }}</h1>
      <p>{{ t('login.description') }}</p>
    </div>
    <form class="entity-form" @submit.prevent="submit">
      <p
        v-if="route.query.pushCleanup === 'failed'"
        class="login-warning"
        role="status"
      >
        {{ t('login.pushCleanupWarning') }}
      </p>
      <AppInput
        id="email"
        v-model="email"
        type="email"
        autocomplete="email"
        :label="t('login.email')"
        :placeholder="t('login.emailPlaceholder')"
      />
      <AppInput
        id="password"
        v-model="password"
        type="password"
        autocomplete="current-password"
        :label="t('login.password')"
      />
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <AppButton block :loading="submitting" type="submit">{{
        t('login.action')
      }}</AppButton>
      <p>
        {{ t('login.noAccount') }}
        <NuxtLink to="/register">{{ t('login.register') }}</NuxtLink>
      </p>
    </form>
  </section>
</template>

<style scoped>
.login-warning {
  padding: 0.75rem;
  color: var(--warning);
  background: var(--warning-soft);
  border-left: 0.1875rem solid var(--warning);
}
</style>
