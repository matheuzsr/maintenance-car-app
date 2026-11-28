<script setup lang="ts">
definePageMeta({ layout: 'public', middleware: 'guest' });
const { t } = useI18n();
useHead({ title: computed(() => t('register.metaTitle')) });
const name = ref('');
const email = ref('');
const password = ref('');
const error = ref('');
const submitting = ref(false);
async function submit(): Promise<void> {
  if (password.value.length < 12) {
    error.value = t('register.passwordError');
    return;
  }
  submitting.value = true;
  error.value = '';
  try {
    await useSessionStore().establish('register', {
      name: name.value,
      email: email.value,
      password: password.value,
    });
    await navigateTo('/vehicles/new');
  } catch {
    error.value = t('register.error');
  } finally {
    submitting.value = false;
  }
}
</script>
<template>
  <section class="auth-panel" aria-labelledby="register-title">
    <div class="auth-intro">
      <h1 id="register-title">{{ t('register.title') }}</h1>
      <p>{{ t('register.description') }}</p>
    </div>
    <form class="entity-form" @submit.prevent="submit">
      <AppInput
        id="name"
        v-model="name"
        autocomplete="name"
        :label="t('register.name')"
      />
      <AppInput
        id="register-email"
        v-model="email"
        type="email"
        autocomplete="email"
        :label="t('login.email')"
      />
      <AppInput
        id="register-password"
        v-model="password"
        type="password"
        autocomplete="new-password"
        :label="t('login.password')"
        :hint="t('register.passwordHint')"
      />
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <AppButton block type="submit" :loading="submitting">{{
        t('register.action')
      }}</AppButton>
      <p>
        {{ t('register.hasAccount') }}
        <NuxtLink to="/login">{{ t('register.login') }}</NuxtLink>
      </p>
    </form>
  </section>
</template>
