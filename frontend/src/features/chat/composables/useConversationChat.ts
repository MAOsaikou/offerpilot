import { localizedText, translate as uiText } from '@/shared/utils/language'
import { createUuid } from '@/shared/utils/uuid'
import { normalizeModelTier, type ModelTier } from '@/shared/types/model-tier'
import { computed, onScopeDispose, ref } from 'vue'
import { conversationsApi } from '@/shared/api/conversations'
import { cancelAgentRun, getAgentWorkbench } from '@/shared/api/agent'
import { ApiError } from '@/shared/api/client'
import { useAgentStream } from '@/shared/composables/useAgentStream'
import { useAgentRunStore, type CardView } from '@/shared/stores/agentRun'
import type { Conversation, StoredMessage } from '@/shared/types/conversation'
import type { AgentMode } from '@/shared/types/agent-events'
import type { CardType } from '@/shared/types/cards'
import type { ChatMessageView } from '../types'

interface RunExtras {
  cards?: CardView[]
  reasoning?: string
}

/** 未知 cardType 交给 CardRenderer 的兜底组件处理 */
const storedCards = (m: StoredMessage): CardView[] =>
  (m.parts ?? []).flatMap((part, index) =>
    part.type === 'card' && typeof part.cardType === 'string'
      ? [
          {
            cardId: part.cardId ?? `${m.id}-card-${index}`,
            cardType: part.cardType as CardType,
            payload: part.payload,
          },
        ]
      : [],
  )
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : uiText('Request failed. Please retry.')

export function useConversationChat() {
  const mock = import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCK === 'true'
  const store = useAgentRunStore()
  const stream = useAgentStream()
  const conversations = ref<Conversation[]>([])
  const current = ref<Conversation>()
  const messages = ref<ChatMessageView[]>([])
  const loading = ref(false)
  const sending = ref(false)
  const listLoading = ref(false)
  const error = localizedText()
  const listError = ref('')
  const needsReload = ref(false)
  const hasMoreConversations = ref(false)
  const hasMoreMessages = ref(false)
  const before = ref<string>()
  const page = ref(1)
  const optimisticId = ref<string>()
  let epoch = 0
  let listEpoch = 0
  let poll: ReturnType<typeof setTimeout> | undefined
  // 服务端记录尚未持久化卡片与思考摘要，本页会话内按 runId 保留已渲染的内容
  const runExtras = new Map<string, RunExtras>()
  function messageView(m: StoredMessage): ChatMessageView {
    const view: ChatMessageView = {
      id: m.id,
      role: m.role === 'USER' ? 'user' : 'assistant',
      text: m.plainText || '',
      status: m.status,
      runId: m.runId,
      model: m.model,
      usage: m.usage,
      citations: (m.parts ?? []).flatMap((part) =>
        part.type === 'citation' ? (part.sources ?? []) : [],
      ),
    }
    if (view.role === 'user') {
      const images = (m.parts ?? []).flatMap((part) =>
        part.type === 'image' && part.fileId
          ? [{ fileId: part.fileId, name: part.name ?? uiText('Image') }]
          : [],
      )
      if (images.length) view.images = images
      return view
    }
    const extras = m.runId ? runExtras.get(m.runId) : undefined
    const cards = storedCards(m)
    if (cards.length) view.cards = cards
    else if (extras?.cards?.length) view.cards = extras.cards
    if (extras?.reasoning) view.reasoning = extras.reasoning
    return view
  }
  const activeRun = computed(() => store.activeRun)
  const remoteRunId = computed(() => messages.value.find((m) => m.status === 'RUNNING')?.runId)
  const busy = computed(
    () => sending.value || loading.value || needsReload.value || Boolean(remoteRunId.value),
  )
  const viewMessages = computed(() =>
    messages.value.map((m) =>
      m.id === optimisticId.value && activeRun.value
        ? {
            ...m,
            text:
              activeRun.value.text ||
              (activeRun.value.status === 'FAILED' ? activeRun.value.error?.message || '' : ''),
            reasoning: activeRun.value.reasoning,
            cards: activeRun.value.cards,
            runId: activeRun.value.runId,
            model: activeRun.value.model ?? undefined,
            usage: activeRun.value.usage,
            citations: activeRun.value.citations,
            durationMs: activeRun.value.durationMs,
            streaming: stream.streaming.value,
          }
        : m,
    ),
  )

  async function refreshList(more = false) {
    if (mock) return
    const version = ++listEpoch
    listLoading.value = true
    listError.value = ''
    try {
      const nextPage = more ? page.value + 1 : 1
      const data = await conversationsApi.list(nextPage)
      if (version !== listEpoch) return
      conversations.value = more
        ? [
            ...conversations.value,
            ...data.items.filter((item) => !conversations.value.some((c) => c.id === item.id)),
          ]
        : data.items
      page.value = nextPage
      hasMoreConversations.value = nextPage * data.size < data.total
      // 首条消息发送后服务端会改写标题，当前会话随列表同步
      const fresh = data.items.find((item) => item.id === current.value?.id)
      if (fresh) current.value = fresh
    } catch (e) {
      if (version === listEpoch) listError.value = errorText(e)
    } finally {
      if (version === listEpoch) listLoading.value = false
    }
  }

  function schedulePoll(id: string, version: number) {
    clearTimeout(poll)
    if (!remoteRunId.value || sending.value) return
    poll = setTimeout(async () => {
      try {
        const data = await conversationsApi.messages(id)
        if (version !== epoch) return
        const ids = new Set(data.items.map((m) => m.id))
        messages.value = [
          ...messages.value.filter((m) => !ids.has(m.id)),
          ...data.items.map(messageView),
        ]
        schedulePoll(id, version)
      } catch (e) {
        if (version === epoch) error.value = errorText(e)
      }
    }, 2000)
  }

  async function open(id?: string) {
    const version = ++epoch
    clearTimeout(poll)
    if (stream.streaming.value) await stream.stop().catch(() => undefined)
    if (version !== epoch) return
    store.reset()
    current.value = undefined
    messages.value = []
    optimisticId.value = undefined
    hasMoreMessages.value = false
    error.value = ''
    needsReload.value = false
    sending.value = false
    loading.value = Boolean(id)
    if (!id) return
    if (mock) {
      loading.value = false
      return
    }
    try {
      const [conversation, data] = await Promise.all([
        conversationsApi.get(id),
        conversationsApi.messages(id),
      ])
      if (version !== epoch) return
      current.value = conversation
      messages.value = data.items.map(messageView)
      before.value = data.nextBefore
      hasMoreMessages.value = data.hasMore
      const running = messages.value.find((m) => m.status === 'RUNNING' && m.runId)
      if (running) {
        loading.value = false
        void follow(id, running, version)
      } else {
        const latest = [...data.items]
          .reverse()
          .find((message) => message.role === 'ASSISTANT' && message.runId)
        if (latest?.runId) {
          try {
            const events = await getAgentWorkbench(latest.runId)
            if (version !== epoch) return
            for (const event of events) store.apply(event)
            const restored = store.getRun(latest.runId)
            if (restored?.status === 'RUNNING' && latest.status !== 'RUNNING')
              store.apply({
                type: 'run.completed',
                id: restored.lastEventId + 1,
                runId: latest.runId,
                ts: latest.createdAt,
                messageId: latest.id,
                status:
                  latest.status === 'FAILED'
                    ? 'FAILED'
                    : latest.status === 'CANCELLED'
                      ? 'CANCELLED'
                      : 'COMPLETED',
                durationMs: 0,
              })
          } catch {
            if (version === epoch)
              error.value = () =>
                uiText('Execution details could not be loaded. Reopen the conversation to retry.')
          }
        }
        if (version !== epoch) return
        schedulePoll(id, version)
      }
    } catch (e) {
      if (version === epoch) error.value = errorText(e)
    } finally {
      if (version === epoch) loading.value = false
    }
  }

  async function older() {
    if (!current.value || !before.value || loading.value) return
    const version = epoch
    loading.value = true
    try {
      const data = await conversationsApi.messages(current.value.id, before.value)
      if (version !== epoch) return
      const existing = new Set(messages.value.map((m) => m.id))
      messages.value = [
        ...data.items.filter((m) => !existing.has(m.id)).map(messageView),
        ...messages.value,
      ]
      before.value = data.nextBefore
      hasMoreMessages.value = data.hasMore
    } catch (e) {
      if (version === epoch) error.value = errorText(e)
    } finally {
      if (version === epoch) loading.value = false
    }
  }

  async function send(
    content: string,
    mode: AgentMode,
    modelTier: ModelTier,
    created: (id: string) => void,
    context?: Record<string, unknown>,
    images: Array<{ fileId: string; name: string }> = [],
  ) {
    if (busy.value) return
    const version = epoch
    sending.value = true
    error.value = ''
    store.reset()
    let id = current.value?.id
    let runId: string | undefined
    try {
      if (!id) {
        const conversation = mock
          ? {
              id: 'conv_mock_01',
              title: uiText('Mock demo'),
              mode,
              pinned: false,
              createdAt: '',
              updatedAt: '',
            }
          : await conversationsApi.create(mode)
        if (version !== epoch) return
        current.value = conversation
        id = conversation.id
        if (!mock) {
          created(id)
          void refreshList()
        }
      }
      optimisticId.value = createUuid()
      messages.value.push(
        {
          id: createUuid(),
          role: 'user',
          text: content,
          ...(images.length ? { images } : {}),
        },
        { id: optimisticId.value, role: 'assistant', text: '', streaming: true },
      )
      runId = await stream.start({
        conversationId: id,
        content,
        mode,
        ...(images.length
          ? {
              attachments: images.map((image) => ({
                fileId: image.fileId,
                kind: 'image' as const,
              })),
            }
          : {}),
        options: { modelTier: normalizeModelTier(modelTier), ...(context ? { context } : {}) },
      })
      if (version === epoch && activeRun.value?.error) error.value = activeRun.value.error.message
    } catch (e) {
      if (version === epoch && !(e instanceof DOMException && e.name === 'AbortError'))
        error.value = errorText(e)
    } finally {
      await settle(id, version, runId)
    }
  }

  /** 一次运行结束（完成、失败、中断或续传失败）后，把流式内容落到消息上并与服务端记录对齐 */
  async function settle(id: string | undefined, version: number, runId?: string) {
    if (version !== epoch) return
    const target = messages.value.find((m) => m.id === optimisticId.value)
    if (target) {
      target.text = activeRun.value?.text || target.text || ''
      target.cards = activeRun.value?.cards ?? target.cards
      target.reasoning = activeRun.value?.reasoning ?? target.reasoning
      target.streaming = false
      runId ||= activeRun.value?.runId
      if (runId && (target.cards?.length || target.reasoning))
        runExtras.set(runId, { cards: target.cards, reasoning: target.reasoning })
      target.status =
        activeRun.value?.status === 'CANCELLED' ? 'CANCELLED' : error.value ? 'FAILED' : 'COMPLETED'
    }
    optimisticId.value = undefined
    if (id && !mock) {
      try {
        const data = await conversationsApi.messages(id)
        if (version === epoch) {
          // Reconcile from the server without retaining optimistic duplicates.
          const ids = new Set(data.items.map((m) => m.id))
          messages.value = [
            ...messages.value.filter((m) => m.runId && !ids.has(m.id)),
            ...data.items.map(messageView),
          ]
          before.value = data.nextBefore
          hasMoreMessages.value = data.hasMore
        }
      } catch (e) {
        if (version === epoch) {
          needsReload.value = true
          error.value = () =>
            uiText(
              'Could not sync records: {0}. Reload the conversation to confirm the result before sending again.',
              [errorText(e)],
            )
        }
      }
    }
    if (version === epoch) {
      sending.value = false
      if (id) schedulePoll(id, version)
      void refreshList()
    }
  }

  /**
   * 刷新页面或重新打开会话时，最后一条回复仍在生成：接上运行的事件流，从头回放已产生的内容（AG-07）。
   * 运行已不在服务端回放缓存中（404）时退回轮询已保存的消息。
   */
  async function follow(id: string, message: ChatMessageView, version: number) {
    if (!message.runId) return
    sending.value = true
    optimisticId.value = message.id
    message.streaming = true
    try {
      await stream.attach(message.runId)
      if (version === epoch && activeRun.value?.error) error.value = activeRun.value.error.message
    } catch (e) {
      const gone = e instanceof ApiError && e.status === 404
      if (version === epoch && !gone && !(e instanceof DOMException && e.name === 'AbortError'))
        error.value = errorText(e)
    } finally {
      await settle(id, version, message.runId)
    }
  }

  async function stop() {
    try {
      if (stream.streaming.value) await stream.stop()
      else if (remoteRunId.value) {
        await cancelAgentRun(remoteRunId.value)
        if (current.value) await open(current.value.id)
      }
    } catch (e) {
      error.value = errorText(e)
    }
  }

  // AG-01: rename / pin / delete apply to the list at once and roll back if the server refuses.
  async function update(id: string, value: { title?: string; pinned?: boolean }) {
    const before = conversations.value
    const beforeCurrent = current.value
    ++listEpoch // a list refresh already in flight must not overwrite the optimistic state
    conversations.value = before.map((c) => (c.id === id ? { ...c, ...value } : c))
    if (current.value?.id === id) current.value = { ...current.value, ...value }
    try {
      const updated = await conversationsApi.update(id, value)
      conversations.value = conversations.value.map((c) => (c.id === id ? updated : c))
      if (current.value?.id === id) current.value = updated
      void refreshList()
      return true
    } catch (e) {
      conversations.value = before
      current.value = beforeCurrent
      listError.value = errorText(e)
      return false
    }
  }
  async function remove(id: string) {
    const before = conversations.value
    ++listEpoch
    conversations.value = before.filter((c) => c.id !== id)
    try {
      await conversationsApi.delete(id)
      void refreshList()
      return true
    } catch (e) {
      conversations.value = before
      listError.value = errorText(e)
      return false
    }
  }

  onScopeDispose(() => {
    ++epoch
    ++listEpoch
    clearTimeout(poll)
    void stream.stop().catch(() => undefined)
  })
  return {
    conversations,
    current,
    messages,
    viewMessages,
    loading,
    sending,
    busy,
    listLoading,
    error,
    listError,
    needsReload,
    hasMoreConversations,
    hasMoreMessages,
    activeRun,
    remoteRunId,
    refreshList,
    open,
    older,
    send,
    stop,
    update,
    remove,
  }
}
