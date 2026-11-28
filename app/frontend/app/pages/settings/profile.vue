<script setup lang="ts">
definePageMeta({ middleware: 'auth' });
const { t } = useI18n();
const session = useSessionStore();
useHead({ title: computed(() => t('settings.profile.title')) });
</script>

<template>
  <div class="entity-page">
    <header class="entity-heading">
      <div>
        <h1>{{ t('settings.profile.title') }}</h1>
      </div>
    </header>
    <dl v-if="session.user" class="profile-details">
      <div>
        <dt>{{ t('settings.profile.name') }}</dt>
        <dd>{{ session.user.name }}</dd>
      </div>
      <div>
        <dt>{{ t('settings.profile.email') }}</dt>
        <dd>{{ session.user.email }}</dd>
      </div>
      <div>
        <dt>{{ t('settings.profile.timezone') }}</dt>
        <dd>{{ session.user.timezone }}</dd>
      </div>
      <div>
        <dt>{{ t('settings.profile.language') }}</dt>
        <dd>{{ t('settings.profile.portuguese') }}</dd>
      </div>
    </dl>
    <ThemeControl id="profile-theme" />
    <nav class="profile-links" :aria-label="t('settings.navigation')">
      <NuxtLink class="text-link" to="/settings/notifications">{{
        t('notifications.inbox.settings')
      }}</NuxtLink>
      <NuxtLink class="text-link" to="/settings/attachments">{{
        t('settings.attachments.link')
      }}</NuxtLink>
    </nav>
  </div>
</template>

<style scoped>
.profile-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 1rem;
  margin: 0;
}
.profile-details dt {
  color: var(--text-muted);
}
.profile-details dd {
  margin: 0.25rem 0 0;
  overflow-wrap: anywhere;
}
.profile-links {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}
</style>
