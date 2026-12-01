<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import MetaBadges, { type MetaBadgeItem } from './MetaBadges.vue'

export type HintDisclosureVariant = 'inline' | 'card' | 'subtle' | 'warn'

withDefaults(
  defineProps<{
    summary: string
    icon?: string
    variant?: HintDisclosureVariant
    defaultOpen?: boolean
    badges?: readonly MetaBadgeItem[]
  }>(),
  {
    icon: 'info',
    variant: 'subtle',
    defaultOpen: false,
    badges: undefined,
  },
)
</script>
<template>
  <details
    class="hint-disclosure"
    :class="`hint-disclosure--${variant}`"
    :open="defaultOpen || undefined"
  >
    <summary class="hint-disclosure__summary">
      <span class="hint-disclosure__lead">
        <AppIcon :name="icon" :size="16" class="hint-disclosure__icon" />
        <span class="hint-disclosure__title">{{ summary }}</span>
      </span>
      <MetaBadges v-if="badges?.length" :items="badges" class="hint-disclosure__badges" />
      <AppIcon name="chevron-down" :size="16" class="hint-disclosure__chevron" />
    </summary>
    <div class="hint-disclosure__body">
      <slot />
    </div>
  </details>
</template>
