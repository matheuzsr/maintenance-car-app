<script setup lang="ts">
import { Bell, PanelLeftClose, PanelLeftOpen } from 'lucide-vue-next';
import Drawer from 'primevue/drawer';
import { useQuery } from '@tanstack/vue-query';
import { listVehicles, vehicleKeys } from '~/services/api/vehicles';
import {
  listNotifications,
  notificationKeys,
} from '~/services/api/notifications';
import { vehicleSelectionTarget } from '~/utils/vehicle-navigation';

const { t } = useI18n();
const preferences = usePreferencesStore();
const { isOnline } = useOnlineStatus();
const createOpen = ref(false);
const sidebarOpen = ref(false);
const sidebarToggle = ref<HTMLButtonElement>();
let openCreateAfterSidebar = false;

function openQuickActions(): void {
  if (sidebarOpen.value) {
    openCreateAfterSidebar = true;
    sidebarOpen.value = false;
  } else {
    createOpen.value = true;
  }
}

function afterSidebarHide(): void {
  sidebarToggle.value?.focus();
  if (openCreateAfterSidebar) {
    openCreateAfterSidebar = false;
    createOpen.value = true;
  }
}
const session = useSessionStore();
const selection = useVehicleSelectionStore();
const route = useRoute();
watch(
  () => route.fullPath,
  () => {
    sidebarOpen.value = false;
  },
);
const vehiclesQuery = useQuery({
  queryKey: vehicleKeys.all,
  queryFn: listVehicles,
  enabled: computed(() => session.authenticated),
});
const unreadQuery = useQuery({
  queryKey: notificationKeys.unread(),
  queryFn: () => listNotifications({ page: 1, limit: 1, unreadOnly: true }),
  enabled: computed(() => session.authenticated),
  refetchInterval: 60_000,
});
const unreadTotal = computed(() => unreadQuery.data.value?.meta.total ?? 0);
const vehicles = computed(() =>
  (vehiclesQuery.data.value ?? []).map((vehicle) => ({
    id: vehicle.id,
    label: `${vehicle.nickname} · ${vehicle.brand} ${vehicle.model}`,
  })),
);
const selectedVehicle = computed({
  get: () => selection.selectedId,
  set: async (id) => {
    if (!id || id === selection.selectedId) return;
    selection.select(id);
    const routeId =
      typeof route.params.id === 'string' ? route.params.id : undefined;
    await navigateTo(
      vehicleSelectionTarget(route.path, { ...route.query }, routeId, id),
    );
  },
});
const routeVehicle = computed(() =>
  typeof route.params.id === 'string' ? route.params.id : undefined,
);
const queryVehicle = computed(() =>
  typeof route.query.vehicle === 'string' ? route.query.vehicle : undefined,
);
onMounted(() => {
  preferences.initialize();
  selection.initialize(queryVehicle.value);
  watch(
    [() => vehiclesQuery.data.value, routeVehicle, queryVehicle],
    ([items, routeId, queryId]) => {
      if (!items) return;
      const ids = items.map(({ id }) => id);
      selection.reconcile(ids, routeId ?? queryId);
      if (routeId && !ids.includes(routeId)) {
        const target = selection.selectedId
          ? vehicleSelectionTarget(
              route.path,
              { ...route.query },
              routeId,
              selection.selectedId,
            )
          : '/vehicles';
        void navigateTo(target, { replace: true });
      }
    },
    { immediate: true },
  );
});
onUnmounted(preferences.dispose);
</script>

<template>
  <div class="app-frame">
    <a class="skip-link" href="#main-content">{{ t('a11y.skipToContent') }}</a>
    <aside class="app-rail">
      <button
        ref="sidebarToggle"
        type="button"
        class="icon-action"
        :aria-label="t('navigation.openSidebar')"
        :aria-expanded="sidebarOpen"
        :aria-controls="sidebarOpen ? 'app-sidebar' : undefined"
        aria-haspopup="dialog"
        :title="t('navigation.openSidebar')"
        @click="sidebarOpen = true"
      >
        <PanelLeftOpen :size="21" aria-hidden="true" />
      </button>
      <AppNavigation
        collapsed
        class="rail-navigation"
        @create="openQuickActions"
      />
    </aside>

    <Drawer
      v-model:visible="sidebarOpen"
      position="left"
      block-scroll
      :show-close-icon="false"
      :pt="{
        mask: { class: 'sidebar-mask' },
        root: {
          id: 'app-sidebar',
          class: 'sidebar-panel',
          'aria-label': t('navigation.desktopLabel'),
        },
        header: { class: 'sidebar-header' },
      }"
      @after-hide="afterSidebarHide"
    >
      <template #header>
        <button
          type="button"
          class="icon-action"
          :aria-label="t('navigation.closeSidebar')"
          autofocus
          @click="sidebarOpen = false"
        >
          <PanelLeftClose :size="21" aria-hidden="true" />
        </button>
        <NuxtLink to="/" class="rail-brand" @click="sidebarOpen = false">
          {{ t('app.name') }}
        </NuxtLink>
      </template>
      <AppNavigation
        @navigate="sidebarOpen = false"
        @create="openQuickActions"
      />
    </Drawer>

    <div class="app-workspace">
      <header class="app-header">
        <VehicleSwitcher
          v-model="selectedVehicle"
          :vehicles="vehicles"
          :label="t('vehicles.switcherLabel')"
        />
        <div class="header-actions">
          <NuxtLink
            to="/notifications"
            class="icon-action"
            :aria-label="t('navigation.notifications')"
          >
            <Bell :size="20" :stroke-width="1.75" aria-hidden="true" />
            <span v-if="unreadTotal > 0" class="notification-dot"
              ><span class="sr-only">{{
                t('navigation.unreadNotifications', unreadTotal)
              }}</span></span
            >
          </NuxtLink>
        </div>
      </header>
      <AppOfflineBanner
        v-if="!isOnline"
        :message="t('states.offline.description')"
      />
      <main id="main-content" class="app-main" tabindex="-1"><slot /></main>
    </div>

    <VehicleQuickActions
      v-model="createOpen"
      :vehicle-id="selection.selectedId"
      :loading="vehiclesQuery.isLoading.value"
      :online="isOnline"
    />
  </div>
</template>

<style scoped>
.app-frame {
  --rail-width: 3.875rem;
  min-height: 100dvh;
}
.app-rail {
  position: fixed;
  z-index: 20;
  inset: 0 auto 0 0;
  width: var(--rail-width);
  display: grid;
  align-content: start;
  gap: var(--space-3);
  padding: var(--space-2);
  overflow-y: auto;
  background: var(--surface);
  border-right: 1px solid var(--border);
}
.app-rail > .icon-action {
  width: 100%;
}
:global(.sidebar-mask) {
  position: fixed;
  z-index: 60;
  inset: 0;
  background: rgb(20 13 15 / 55%);
}
:global(.sidebar-panel) {
  width: min(17rem, calc(100% - 2rem));
  height: 100%;
  padding: var(--space-2);
  overflow: auto;
  overscroll-behavior: contain;
  color: var(--text);
  background: var(--surface);
  border-right: 1px solid var(--border);
  box-shadow: var(--shadow);
  pointer-events: auto;
}
:global(.sidebar-header) {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}
:global(.p-drawer-enter-active),
:global(.p-drawer-leave-active) {
  transition: transform 180ms ease;
}
:global(.p-drawer-enter-from),
:global(.p-drawer-leave-to) {
  transform: translateX(-100%);
}
.rail-brand {
  color: var(--text);
  font-weight: 780;
  text-decoration: none;
}
.app-workspace {
  min-width: 0;
  min-height: 100dvh;
  margin-left: var(--rail-width);
}
.app-header {
  min-height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-2);
  padding: var(--space-2) var(--page-padding);
  border-bottom: 1px solid var(--border);
}
.app-header :deep(.ui-select-field) {
  width: min(18rem, 100%);
  min-width: 0;
}
.header-actions {
  display: flex;
  flex: none;
}
.icon-action {
  position: relative;
  width: 2.75rem;
  height: 2.75rem;
  display: grid;
  place-items: center;
  color: var(--text-muted);
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.icon-action:hover {
  color: var(--text);
  background: var(--surface-muted);
}
.notification-dot {
  position: absolute;
  top: 0.55rem;
  right: 0.55rem;
  width: 0.45rem;
  height: 0.45rem;
  background: var(--danger);
  border: 2px solid var(--canvas);
  border-radius: 50%;
}
.app-main {
  width: min(100%, 88rem);
  margin-inline: auto;
  padding: var(--page-padding);
}
@media (max-width: 40rem) {
  .app-rail {
    position: absolute;
    bottom: auto;
    height: var(--header-height);
    place-content: center;
    background: transparent;
    border: 0;
    overflow: visible;
  }
  .app-rail > .icon-action {
    width: 2.75rem;
  }
  .rail-navigation {
    display: none;
  }
  .app-workspace {
    margin-left: 0;
  }
  .app-header {
    padding-left: var(--rail-width);
  }
}
</style>
