<script setup lang="ts">
import { computed } from 'vue'
import { translate as uiText } from '@/shared/utils/language'
import type { PresenceStatus, PresenceValues } from '@/shared/types/presence'
import AppIcon from '@/shared/components/AppIcon.vue'
import HintDisclosure from '@/shared/components/HintDisclosure.vue'
import MetaBadges from '@/shared/components/MetaBadges.vue'
defineProps<{
  status: PresenceStatus
  values?: Partial<PresenceValues> | null
  starting?: boolean
  uploadFailed?: boolean
  note?: string
}>()
const gauges = computed(
  () =>
    [
      { key: 'eyeContact', label: uiText('Eye contact estimate') },
      { key: 'smile', label: uiText('Smile estimate') },
      { key: 'headStability', label: uiText('Head stability') },
      { key: 'postureStability', label: uiText('Posture stability') },
    ] as const,
)
</script>
<template>
  <section class="panel form-stack presence-gauges" :aria-label="uiText('On-device analysis')">
    <h3>{{ uiText('On-device analysis') }}</h3>
    <MetaBadges
      :items="[
        { icon: 'lock', label: uiText('Video stays local'), tone: 'success' },
        { icon: 'camera', label: uiText('On-device analysis') },
      ]"
    />
    <p v-if="starting" role="status" class="presence-status">
      <AppIcon name="camera" anim="pulse" :size="15" />
      {{ uiText('Starting camera analysis…') }}
    </p>
    <p v-else-if="status !== 'running'" role="status">{{ uiText('On-device analysis skipped') }}</p>
    <template v-else>
      <p v-if="!values" role="status" class="presence-status">
        <AppIcon name="camera" anim="bob" :size="15" />
        {{ uiText('Waiting for face and shoulders in view') }}
      </p>
      <div class="presence-grid">
        <div v-for="gauge in gauges" :key="gauge.key">
          <div>
            {{ gauge.label }} ·
            {{
              values?.[gauge.key] === undefined ? '—' : `${Math.round(values[gauge.key]! * 100)}%`
            }}
          </div>
          <progress
            v-if="values?.[gauge.key] !== undefined"
            :value="values[gauge.key]"
            max="1"
            :aria-label="gauge.label"
          />
        </div>
      </div>
    </template>
    <p v-if="uploadFailed" class="helper-note" role="status">
      {{ uiText('Analysis upload failed; retrying with the next window') }}
    </p>
    <HintDisclosure :summary="uiText('Voice & camera notes')" icon="camera" variant="subtle">
      <p>{{ uiText('Video is never uploaded') }}</p>
      <p>{{ note || uiText('Browser estimates are for reference only') }}</p>
    </HintDisclosure>
  </section>
</template>
<style scoped>
.presence-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.presence-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: 12px;
}
progress {
  width: 100%;
  accent-color: var(--primary);
}
.presence-gauges {
  overflow-wrap: anywhere;
}
</style>
