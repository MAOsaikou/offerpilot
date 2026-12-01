<script setup lang="ts">
import AppIcon from './AppIcon.vue'

export type MetaBadgeTone = 'neutral' | 'primary' | 'success' | 'warn'

export interface MetaBadgeItem {
  icon?: string
  label: string
  tone?: MetaBadgeTone
}

defineProps<{
  items: readonly MetaBadgeItem[]
}>()
</script>
<template>
  <span v-if="items.length" class="meta-badges" role="list">
    <span
      v-for="(item, index) in items"
      :key="`${item.label}-${index}`"
      role="listitem"
      class="meta-badge"
      :class="`meta-badge--${item.tone ?? 'neutral'}`"
    >
      <AppIcon v-if="item.icon" :name="item.icon" :size="14" class="meta-badge__icon" />
      <span class="meta-badge__label">{{ item.label }}</span>
    </span>
  </span>
</template>
