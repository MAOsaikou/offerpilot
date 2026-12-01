<script setup lang="ts">
export type VisualEmptyKind =
  'route' | 'document' | 'search' | 'chat' | 'interview' | 'knowledge' | 'inbox'

withDefaults(
  defineProps<{
    kind?: VisualEmptyKind
    title: string
    description?: string
  }>(),
  {
    kind: 'route',
    description: undefined,
  },
)
</script>
<template>
  <div class="visual-empty" :data-kind="kind">
    <svg
      class="visual-empty__art"
      width="88"
      height="64"
      viewBox="0 0 88 64"
      fill="none"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <template v-if="kind === 'route'">
        <path class="visual-empty__muted" d="M12 49h64" />
        <path
          class="visual-empty__stroke visual-empty__base"
          pathLength="100"
          d="M18 43c12 0 14-23 28-23 10 0 12 10 24 6"
        />
        <circle class="visual-empty__fill-card visual-empty__base" cx="18" cy="43" r="3.5" />
        <circle class="visual-empty__fill-card visual-empty__muted" cx="46" cy="20" r="3" />
        <circle
          class="visual-empty__accent visual-empty__accent-pop"
          cx="70"
          cy="26"
          r="3.5"
          fill="var(--primary)"
        />
      </template>

      <template v-else-if="kind === 'document'">
        <path class="visual-empty__muted" d="M29 14h26l9 9v29H29z" />
        <path
          class="visual-empty__stroke visual-empty__base visual-empty__fill-card"
          pathLength="100"
          d="M23 10h26l9 9v33H23z M49 10v9h9"
        />
        <path class="visual-empty__muted" d="M31 30h19 M31 37h15 M31 44h10" />
        <path class="visual-empty__accent visual-empty__stroke" pathLength="100" d="M31 22h11" />
      </template>

      <template v-else-if="kind === 'search'">
        <path class="visual-empty__muted" d="M16 20h22 M16 29h16 M16 38h18" />
        <path
          class="visual-empty__stroke visual-empty__base"
          pathLength="100"
          d="M52 16a14 14 0 1 0 0 28 14 14 0 0 0 0-28 M62 40l10 10"
        />
        <circle
          class="visual-empty__accent visual-empty__accent-pop"
          cx="52"
          cy="30"
          r="3"
          fill="var(--primary)"
        />
      </template>

      <template v-else-if="kind === 'chat'">
        <path class="visual-empty__muted" d="M38 15h32v20H56l-7 6v-6H38z" />
        <path
          class="visual-empty__stroke visual-empty__base visual-empty__fill-card"
          pathLength="100"
          d="M18 23h34v20H30l-7 6v-6h-5z"
        />
        <path class="visual-empty__accent visual-empty__stroke" pathLength="100" d="M26 33h15" />
      </template>

      <template v-else-if="kind === 'interview'">
        <path
          class="visual-empty__stroke visual-empty__base"
          pathLength="100"
          d="M44 13a7 7 0 0 0-7 7v11a7 7 0 0 0 14 0V20a7 7 0 0 0-7-7Z M31 29a13 13 0 0 0 26 0 M44 42v9 M36 51h16"
        />
        <path
          class="visual-empty__accent visual-empty__stroke"
          pathLength="100"
          d="M23 23a15 15 0 0 0 0 12 M65 23a15 15 0 0 1 0 12"
        />
      </template>

      <template v-else-if="kind === 'knowledge'">
        <path
          class="visual-empty__stroke visual-empty__base"
          pathLength="100"
          d="M44 18c-8-4-18-3-24 0v29c6-3 16-4 24 0 8-4 18-3 24 0V18c-6-3-16-4-24 0Z M44 18v29"
        />
        <path class="visual-empty__muted" d="M26 27h12 M26 34h10" />
        <path
          class="visual-empty__accent visual-empty__stroke"
          pathLength="100"
          d="M55 17v13l3-2.5 3 2.5V17"
        />
      </template>

      <template v-else>
        <path
          class="visual-empty__stroke visual-empty__base"
          pathLength="100"
          d="M20 29l6-13h36l6 13v22H20z M20 35h15l3 5h12l3-5h15"
        />
        <path
          class="visual-empty__accent visual-empty__stroke"
          pathLength="100"
          d="M44 10v13 M39 18l5 5 5-5"
        />
      </template>
    </svg>

    <h3 class="visual-empty__title">{{ title }}</h3>
    <p v-if="description" class="visual-empty__desc">{{ description }}</p>
    <div v-if="$slots.default" class="visual-empty__actions">
      <slot />
    </div>
  </div>
</template>
