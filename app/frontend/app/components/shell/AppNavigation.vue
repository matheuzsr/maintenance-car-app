<script setup lang="ts">
import vTooltip from 'primevue/tooltip';
import {
  CalendarClock,
  CirclePlus,
  Gauge,
  History,
  Receipt,
  ChartNoAxesColumnIncreasing,
  Shapes,
  CarFront,
  LogOut,
  Bell,
  Settings,
} from 'lucide-vue-next';

defineProps<{ collapsed?: boolean }>();
defineEmits<{ create: []; navigate: [] }>();
const { t } = useI18n();
const selection = useVehicleSelectionStore();
const route = useRoute();

const links = computed(() => [
  { to: '/', label: t('navigation.dashboard'), icon: Gauge },
  { to: '/vehicles', label: t('navigation.vehicles'), icon: CarFront },
  {
    to: selection.selectedId
      ? `/vehicles/${selection.selectedId}/agenda`
      : '/vehicles',
    label: t('navigation.agenda'),
    icon: CalendarClock,
  },
  {
    to: selection.selectedId
      ? `/vehicles/${selection.selectedId}/history`
      : '/vehicles',
    label: t('navigation.history'),
    icon: History,
  },
  {
    to: selection.selectedId
      ? `/vehicles/${selection.selectedId}/expenses`
      : '/vehicles',
    label: t('navigation.expenses'),
    icon: Receipt,
  },
  {
    to: '/reports',
    label: t('navigation.reports'),
    icon: ChartNoAxesColumnIncreasing,
  },
  { to: '/componentes', label: t('navigation.components'), icon: Shapes },
  { to: '/notifications', label: t('navigation.notifications'), icon: Bell },
  {
    to: '/settings/profile',
    label: t('navigation.settings'),
    icon: Settings,
  },
  { to: '/logout', label: t('navigation.logout'), icon: LogOut },
]);
function isActive(link: (typeof links.value)[number]): boolean {
  if (link.to === '/vehicles') {
    return (
      link.icon === CarFront &&
      /^\/vehicles(?:\/[^/]+(?:\/odometer)?)?\/?$/.test(route.path)
    );
  }
  return route.path === link.to || route.path.startsWith(`${link.to}/`);
}
</script>

<template>
  <nav
    class="desktop-navigation"
    :class="{ 'navigation-collapsed': collapsed }"
    :aria-label="t('navigation.desktopLabel')"
  >
    <button
      v-tooltip.right="{
        value: t('navigation.quickAction'),
        disabled: !collapsed,
        class: 'sidebar-tooltip',
      }"
      class="navigation-link navigation-create"
      type="button"
      @click="$emit('create')"
    >
      <CirclePlus :size="20" aria-hidden="true" />
      <span :class="{ 'sr-only': collapsed }">{{
        t('navigation.quickAction')
      }}</span>
    </button>
    <NuxtLink
      v-for="link in links"
      :key="link.label"
      v-tooltip.right="{
        value: link.label,
        disabled: !collapsed,
        class: 'sidebar-tooltip',
      }"
      :to="link.to"
      class="navigation-link"
      :class="{ 'navigation-active': isActive(link) }"
      :aria-current="
        isActive(link) ? (route.path === link.to ? 'page' : 'location') : false
      "
      @click="$emit('navigate')"
    >
      <component
        :is="link.icon"
        :size="20"
        :stroke-width="1.75"
        aria-hidden="true"
      />
      <span :class="{ 'sr-only': collapsed }">{{ link.label }}</span>
    </NuxtLink>
  </nav>
</template>

<style scoped>
.desktop-navigation {
  display: grid;
  gap: var(--space-1);
}
.navigation-link {
  min-height: 2.75rem;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  color: var(--text-muted);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 640;
  text-align: left;
  text-decoration: none;
}
.navigation-link svg {
  flex-shrink: 0;
}
.navigation-link:hover {
  color: var(--text);
  background: var(--surface-muted);
}
.navigation-link.navigation-active {
  color: var(--text-muted);
  background: var(--primary-soft);
}
.navigation-create {
  color: var(--primary);
  background: var(--primary-soft);
  margin-bottom: var(--space-2);
}
.navigation-collapsed .navigation-link {
  justify-content: center;
  padding-inline: 0;
}
:global(.sidebar-tooltip) {
  position: absolute;
  pointer-events: none;
}
:global(.sidebar-tooltip [data-pc-section='text']) {
  margin-inline-start: var(--space-2);
  padding: var(--space-2) var(--space-3);
  color: var(--text);
  background: var(--surface-raised);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow);
}
</style>
