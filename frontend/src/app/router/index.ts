import { translate as uiText } from '@/shared/utils/language'
import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import './meta'
import { registerGuards } from './guards'

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    component: () => import('@/app/layouts/AuthLayout.vue'),
    meta: { public: true },
    children: [
      {
        path: '',
        name: 'login',
        component: () => import('@/features/auth/views/LoginView.vue'),
        meta: { title: uiText('Sign in'), public: true },
      },
    ],
  },
  {
    path: '/',
    component: () => import('@/app/layouts/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/features/dashboard/views/DashboardView.vue'),
        meta: { title: uiText('Dashboard') },
      },
      {
        path: 'chat/:conversationId?',
        name: 'chat',
        component: () => import('@/app/views/ChatPage.vue'),
        meta: { title: uiText('Chat') },
      },
      {
        path: 'discover/:tab?',
        name: 'discover',
        component: () => import('@/features/discovery/views/DiscoverView.vue'),
        meta: { title: uiText('Career discovery') },
      },
      {
        path: 'resumes',
        name: 'resumes',
        component: () => import('@/features/resume/views/ResumeListView.vue'),
        meta: { title: uiText('Resume') },
      },
      {
        path: 'resumes/:id',
        name: 'resume-detail',
        component: () => import('@/app/views/ResumeDetailPage.vue'),
        meta: { title: uiText('Resume details') },
      },
      {
        path: 'jobs',
        name: 'jobs',
        component: () => import('@/features/job/views/JobSearchView.vue'),
        meta: { title: uiText('Jobs') },
      },
      {
        path: 'jobs/:id',
        name: 'job-detail',
        component: () => import('@/features/job/views/JobDetailView.vue'),
        meta: { title: uiText('Job details') },
      },
      {
        path: 'board',
        name: 'board',
        component: () => import('@/features/board/views/BoardView.vue'),
        meta: { title: uiText('Application board') },
      },
      {
        path: 'interviews',
        name: 'interviews',
        component: () => import('@/features/interview/views/InterviewListView.vue'),
        meta: { title: uiText('Mock interview') },
      },
      {
        path: 'interviews/:id',
        name: 'interview-room',
        component: () => import('@/features/interview/views/InterviewRoomView.vue'),
        meta: { title: uiText('Interview room') },
      },
      {
        path: 'career',
        name: 'career',
        component: () => import('@/app/views/CareerPage.vue'),
        meta: { title: uiText('Career planning') },
      },
      {
        path: 'kb/builtin/:occupationId?',
        name: 'builtin-kb',
        component: () => import('@/features/kb/views/BuiltinKnowledgeView.vue'),
        meta: { title: uiText('Built-in knowledge') },
      },
      {
        path: 'kb',
        name: 'kb',
        component: () => import('@/features/kb/views/KnowledgeView.vue'),
        meta: { title: uiText('Knowledge library') },
      },
      {
        path: 'settings/:tab?',
        name: 'settings',
        component: () => import('@/features/settings/views/SettingsView.vue'),
        meta: { title: uiText('Settings') },
      },
      {
        path: 'integrations/mcp',
        name: 'mcp',
        component: () => import('@/features/mcp/views/McpManagementView.vue'),
        meta: { title: uiText('MCP connections') },
      },
      {
        path: 'notifications',
        name: 'notifications',
        component: () => import('@/features/notifications/views/NotificationsView.vue'),
        meta: { title: uiText('Notifications') },
      },
    ],
  },
  {
    path: '/staff/login',
    name: 'staff-login',
    component: () => import('@/features/auth/views/StaffLoginView.vue'),
    meta: { title: uiText('Staff sign-in'), public: true },
  },
  {
    path: '/staff/knowledge',
    name: 'staff-knowledge',
    component: () => import('@/features/kb/views/StaffKnowledgeView.vue'),
    meta: { title: uiText('Staff knowledge documents'), staff: true },
  },
  {
    path: '/staff/retrieval-debug',
    name: 'retrieval-debug',
    component: () => import('@/features/kb/views/RetrievalDebugView.vue'),
    meta: { title: uiText('Retrieval diagnostics'), staff: true },
  },
  {
    path: '/staff',
    name: 'staff-console',
    component: () => import('@/features/auth/views/StaffConsoleView.vue'),
    meta: { title: uiText('Staff console'), staff: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/shared/views/NotFoundView.vue'),
    meta: { title: uiText('Page not found'), public: true },
  },
]

export function getScrollOffset(): number {
  if (typeof document === 'undefined') return 0
  const mobileBar = document.querySelector<HTMLElement>('.mobile-bar')
  if (mobileBar && mobileBar.offsetHeight > 0) {
    return mobileBar.offsetHeight + 12
  }
  return 16
}

export function findHashElement(hash: string): HTMLElement | null {
  if (typeof document === 'undefined' || !hash) return null
  const id = hash.startsWith('#') ? hash.slice(1) : hash
  if (!id) return null
  try {
    return document.getElementById(id) ?? document.querySelector<HTMLElement>(hash)
  } catch {
    return document.getElementById(id)
  }
}

export function waitForHashElement(hash: string, timeoutMs = 2000): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const immediate = findHashElement(hash)
    if (immediate) {
      resolve(immediate)
      return
    }

    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') {
      resolve(null)
      return
    }

    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      observer.disconnect()
      resolve(findHashElement(hash))
    }, timeoutMs)

    const observer = new MutationObserver(() => {
      const el = findHashElement(hash)
      if (el) {
        clearTimeout(timer)
        observer.disconnect()
        resolve(el)
      }
    })

    observer.observe(document.documentElement || document.body, {
      childList: true,
      subtree: true,
    })
  })
}

let cancelActiveHashTracking: (() => void) | undefined

export function keepHashInView(el: HTMLElement, offset: number, durationMs = 1200): void {
  if (typeof window === 'undefined') return
  cancelActiveHashTracking?.()

  let active = true
  const timerIds: ReturnType<typeof setTimeout>[] = []
  const startTime = Date.now()
  let previousAbsoluteTop = NaN

  const cancel = () => {
    active = false
    timerIds.forEach(clearTimeout)
    window.removeEventListener('wheel', cancel)
    window.removeEventListener('touchmove', cancel)
    window.removeEventListener('keydown', cancel)
  }
  cancelActiveHashTracking = cancel

  window.addEventListener('wheel', cancel, { passive: true, once: true })
  window.addEventListener('touchmove', cancel, { passive: true, once: true })
  window.addEventListener('keydown', cancel, { passive: true, once: true })

  const adjust = () => {
    if (!active) return
    if (Date.now() - startTime > durationMs) {
      cancel()
      return
    }

    const docRect = document.documentElement.getBoundingClientRect()
    const elRect = el.getBoundingClientRect()
    const currentAbsoluteTop = elRect.top - docRect.top

    if (currentAbsoluteTop !== previousAbsoluteTop) {
      previousAbsoluteTop = currentAbsoluteTop
      const desiredScrollY = Math.max(0, currentAbsoluteTop - offset)
      const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      const targetScrollY = Math.min(desiredScrollY, maxScrollY)
      if (Math.abs(window.scrollY - targetScrollY) > 4) {
        window.scrollTo({ left: window.scrollX, top: targetScrollY })
      }
    }

    const nextId = setTimeout(adjust, 100)
    timerIds.push(nextId)
  }

  const initialId = setTimeout(adjust, 80)
  timerIds.push(initialId)
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (!to.hash) {
      // Fresh documents start at the top. A redundant scrollTo here forces layout
      // before the route and its fonts can paint; keep restoration/navigation below.
      if (!from.matched.length) return false
      return { top: 0 }
    }
    return waitForHashElement(to.hash).then((el) => {
      if (!el) {
        if (!from.matched.length) return false
        return { top: 0 }
      }
      const offset = getScrollOffset()
      keepHashInView(el, offset)
      return {
        el,
        top: offset,
      }
    })
  },
})

registerGuards(router)
