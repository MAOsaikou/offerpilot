<script setup lang="ts">
import {
  formatNumber,
  formatDisplay,
  localizedText,
  translate as uiText,
} from '@/shared/utils/language'

import { onScopeDispose, ref, watch } from 'vue'
import PageHeading from '@/shared/components/PageHeading.vue'
import AppIcon from '@/shared/components/AppIcon.vue'
import HintDisclosure from '@/shared/components/HintDisclosure.vue'
import VisualEmpty from '@/shared/components/VisualEmpty.vue'
import { RouterLink } from 'vue-router'
import { debugRetrieval, type RetrievalDebugResult } from '@/shared/api/retrieval-debug'
import { identitySignal } from '@/shared/utils/authSession'
const session = identitySignal()
const query = ref('')
const collection = ref<'occupations' | 'staff_docs'>('occupations')
let mounted = true
onScopeDispose(() => {
  mounted = false
})
const limit = ref(10)
const busy = ref(false)
const error = localizedText()
const result = ref<RetrievalDebugResult | null>(null)
watch(collection, () => {
  result.value = null
  error.value = ''
})
const score = (value: number | null) =>
  value === null
    ? uiText('No match')
    : formatNumber(value, { minimumFractionDigits: 6, maximumFractionDigits: 6 })
async function search() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  result.value = null
  try {
    const value = await debugRetrieval(query.value, limit.value, collection.value)
    session.throwIfAborted()
    if (mounted) result.value = value
  } catch {
    if (mounted && !session.aborted)
      error.value = () =>
        uiText(
          'Search failed. Check administrator access, backend connection and query scope, then retry.',
        )
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <main class="retrieval-debug page-stack mx-auto max-w-5xl p-4 sm:p-8">
    <PageHeading :title="uiText('Administrator retrieval diagnostics')">
      <RouterLink to="/staff" class="btn">{{ uiText('Back to staff console') }}</RouterLink>
      <RouterLink to="/staff/knowledge" class="btn">{{
        uiText('Staff knowledge documents')
      }}</RouterLink>
    </PageHeading>
    <HintDisclosure :summary="uiText('Search & scoring note')" icon="database" variant="subtle">
      <p>
        {{
          uiText(
            'Choose the public career catalog or staff documents. Vectors use local bge-m3. Retrieval scores use RRF; reranking measures keyword coverage, not model confidence.',
          )
        }}
      </p>
    </HintDisclosure>
    <form class="panel form-stack" :aria-busy="busy" @submit.prevent="search">
      <label class="field"
        >{{ uiText('Collection') }}
        <select v-model="collection" :disabled="busy">
          <option value="occupations">{{ uiText('Public career catalog') }}</option>
          <option value="staff_docs">{{ uiText('Staff knowledge documents') }}</option>
        </select>
      </label>
      <label class="field"
        >{{ uiText('Query text')
        }}<input v-model="query" required maxlength="2000" :disabled="busy"
      /></label>
      <label class="field"
        >{{ uiText('Result limit')
        }}<input v-model.number="limit" type="number" min="1" max="50" required :disabled="busy"
      /></label>
      <button class="btn primary" :disabled="busy">
        <AppIcon name="search" :size="16" />
        {{ busy ? uiText('Searching…') : uiText('Search #2') }}
      </button>
    </form>
    <p v-if="error" class="error-banner" role="alert">{{ error }}</p>
    <template v-if="result">
      <p role="status">{{ result.notice }}</p>
      <p class="subtle">
        {{
          uiText('Embedding: {0} · Vectors: {1} · Reranking: {2}', [
            result.embedding,
            result.vectorAvailable ? uiText('Available') : uiText('Unavailable'),
            result.reranker,
          ])
        }}
      </p>
      <div v-if="!result.items.length" class="panel">
        <VisualEmpty kind="search" :title="uiText('No retrieved results. Adjust your query.')" />
      </div>
      <article v-for="hit in result.items" :key="hit.id" class="panel form-stack min-w-0">
        <h2>{{ formatDisplay(hit.rank) }}. {{ hit.name }}</h2>
        <dl class="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt>{{ uiText('Retrieval score (RRF)') }}</dt>
            <dd>
              {{ uiText('{0} · Original rank {1}', [score(hit.recallScore), hit.recallRank]) }}
            </dd>
          </div>
          <div>
            <dt>{{ uiText('Reranking score (keyword coverage)') }}</dt>
            <dd>{{ score(hit.rerankScore) }}</dd>
          </div>
          <div>
            <dt>{{ uiText('Full-text score / rank') }}</dt>
            <dd>{{ score(hit.lexicalScore) }} / {{ hit.lexicalRank ?? '—' }}</dd>
          </div>
          <div>
            <dt>{{ uiText('Vector cosine similarity / rank') }}</dt>
            <dd>{{ score(hit.vectorScore) }} / {{ hit.vectorRank ?? '—' }}</dd>
          </div>
        </dl>
        <p class="whitespace-pre-wrap break-words">{{ hit.excerpt }}</p>
      </article>
    </template>
  </main>
</template>

<style scoped>
.retrieval-debug {
  width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
