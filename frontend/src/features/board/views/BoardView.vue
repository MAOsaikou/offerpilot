<script setup lang="ts">
import { formatDisplay, translate as uiText } from '@/shared/utils/language'

import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ApplicationDrawer from '../components/ApplicationDrawer.vue'
import PageHeading from '@/shared/components/PageHeading.vue'
import AppIcon from '@/shared/components/AppIcon.vue'
import HintDisclosure from '@/shared/components/HintDisclosure.vue'
import VisualEmpty from '@/shared/components/VisualEmpty.vue'
import { useBoard } from '@/shared/composables/useBoard'
import {
  APPLICATION_DRAG_TYPE,
  applicationStageLabels as applicationStages,
  type ApplicationStatus,
} from '@/shared/types/board'
import ApplicationCard from '../components/ApplicationCard.vue'
import PendingAgentWrites from '@/shared/components/PendingAgentWrites.vue'
const board = useBoard()
const route = useRoute()
const router = useRouter()
const selected = computed(() =>
  typeof route.query.application === 'string' ? route.query.application : '',
)
const dropTarget = ref<ApplicationStatus | ''>('')
function dragOver(event: DragEvent, status: ApplicationStatus) {
  if (!event.dataTransfer?.types.includes(APPLICATION_DRAG_TYPE) || board.busy.value) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  dropTarget.value = status
}
function dragLeave(event: DragEvent, status: ApplicationStatus) {
  const next = event.relatedTarget as Node | null
  if (dropTarget.value === status && !(event.currentTarget as HTMLElement).contains(next))
    dropTarget.value = ''
}
function drop(event: DragEvent, status: ApplicationStatus) {
  dropTarget.value = ''
  const id = event.dataTransfer?.getData(APPLICATION_DRAG_TYPE)
  if (!id) return
  event.preventDefault()
  void board.move(id, status)
}
function closeDetail() {
  const query = { ...route.query }
  delete query.application
  void router.replace({ query })
}
</script>
<template>
  <section class="page-stack overflow-safe">
    <PageHeading
      :title="uiText('Track every opportunity')"
      :description="uiText('Manage your job search at your own pace.')"
    >
      <RouterLink to="/jobs" class="btn primary">{{ uiText('＋ Find jobs') }}</RouterLink>
    </PageHeading>
    <HintDisclosure
      :summary="uiText('Board guide')"
      icon="board"
      variant="subtle"
      :badges="[
        {
          icon: 'board',
          label: uiText('{0} opportunities', [board.applications.value.length]),
          tone: 'primary',
        },
        { icon: 'sliders', label: uiText('Drag or select stage') },
      ]"
    >
      <p>
        {{
          uiText(
            '{0} opportunities · Drag cards between columns or select a stage on a card. Open an opportunity for materials, history and next steps. Changing a stage does not submit a real application.',
            [board.applications.value.length],
          )
        }}
      </p>
    </HintDisclosure>
    <PendingAgentWrites scope="board" />
    <p v-if="board.query.isPending.value" class="panel" role="status">
      {{ uiText('Loading board…') }}
    </p>
    <div v-else-if="board.query.isError.value" class="error-banner" role="alert">
      {{ formatDisplay(board.query.error.value?.message) }}
      <button class="btn" @click="board.query.refetch()">{{ uiText('Retry loading') }}</button>
    </div>
    <div v-else-if="!board.applications.value.length" class="panel">
      <VisualEmpty
        kind="route"
        :title="uiText('Add your first opportunity')"
        :description="
          uiText('Save a job to track your application, interview and offer progress here.')
        "
      >
        <RouterLink to="/jobs" class="btn primary">{{ uiText('Find jobs') }}</RouterLink>
      </VisualEmpty>
    </div>
    <ApplicationDrawer v-if="selected" :id="selected" :key="selected" @close="closeDetail" />
    <div
      v-if="
        !board.query.isPending.value &&
        !board.query.isError.value &&
        board.applications.value.length
      "
      class="kanban"
    >
      <section
        v-for="(label, status) in applicationStages"
        :key="status"
        class="kanban-column"
        :class="{ 'drop-target': dropTarget === status }"
        :data-stage="status"
        @dragover="dragOver($event, status)"
        @dragleave="dragLeave($event, status)"
        @drop="drop($event, status)"
      >
        <h2>
          {{ label }}
          <span>{{
            formatDisplay(board.applications.value.filter((a) => a.status === status).length)
          }}</span>
        </h2>
        <ApplicationCard
          v-for="app in board.applications.value.filter((a) => a.status === status)"
          :key="app.id"
          :application="app"
        />
        <p v-if="!board.applications.value.some((a) => a.status === status)" class="kanban-empty">
          <AppIcon name="layers" :size="14" />
          <span>{{ uiText('No opportunities yet') }}</span>
        </p>
      </section>
    </div>
    <p v-if="board.error.value" class="error-banner" role="alert">
      {{
        uiText(
          'Could not update stage: {0}. The card has returned to its original column. Please retry.',
          [board.error.value],
        )
      }}
    </p>
  </section>
</template>
<style scoped>
.kanban-column,
.kanban :deep(.application-card) {
  min-width: 0;
  overflow-wrap: anywhere;
}

.kanban-column.drop-target {
  outline: 2px dashed var(--color-primary, #4f46e5);
  outline-offset: -4px;
  background: color-mix(in srgb, var(--color-primary, #4f46e5) 6%, transparent);
}
.kanban-empty {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--muted-foreground);
  font-size: 13px;
  padding: 8px 0;
}
</style>
