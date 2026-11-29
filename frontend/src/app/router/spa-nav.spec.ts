import { createApp, defineComponent, h, nextTick, type App } from 'vue'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, type RouteRecordRaw, type Router } from 'vue-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import AppRoot from '@/app/App.vue'
import { routes, router as productionRouter, waitForHashElement } from './index'
import { registerGuards } from './guards'
import { useAuthStore } from '@/shared/stores/auth'
import { saveGuest, saveLogin } from '@/shared/utils/authSession'

const cssPath = [
  path.resolve(process.cwd(), 'src/shared/styles/workspace.css'),
  path.resolve(process.cwd(), 'frontend/src/shared/styles/workspace.css'),
].find(fs.existsSync)
const workspaceStyles = cssPath ? fs.readFileSync(cssPath, 'utf-8') : ''

vi.mock('@/shared/api/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/api/auth')>()),
  getDemoSandboxStatus: vi.fn(async () => ({
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
    remainingSeconds: 3600,
    dailyTokenLimit: 200000,
    remainingTokens: 123456,
    budgetResetsAt: new Date().toISOString(),
  })),
}))

vi.mock('@/shared/api/generationTasks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/api/generationTasks')>()),
  recentGenerationTasks: vi.fn(async () => []),
  listGenerationTasks: vi.fn(async () => []),
  cancelGenerationTask: vi.fn(async () => null),
}))

// Keep the production route tree, lazy layouts, RouterViews and Transitions.
// Only page bodies are replaced so this regression needs no API servers.
function lightRoutes(records: RouteRecordRaw[]): RouteRecordRaw[] {
  return records.map((record) => {
    if (record.children) return { ...record, children: lightRoutes(record.children) }
    if (!('component' in record)) return record
    const page = defineComponent({
      setup() {
        return () => {
          if (failRender && crashedPages.has(String(record.name)))
            throw new Error('page render failed')
          return h('section', { class: 'page-stack', 'data-page': record.name }, record.meta?.title)
        }
      },
    })
    return {
      path: record.path,
      name: record.name,
      meta: record.meta,
      component: () => Promise.resolve(page),
    }
  })
}

const crashedPages = new Set<string>()
let failRender = false
let app: App | undefined
let root: HTMLDivElement
let router: Router
let pinia: ReturnType<typeof createPinia>

beforeEach(() => {
  crashedPages.clear()
  failRender = false
  localStorage.clear()
  saveGuest('guest-nav-fixture')
  pinia = createPinia()
  setActivePinia(pinia)
  router = createRouter({ history: createMemoryHistory(), routes: lightRoutes(routes) })
  registerGuards(router)
  root = document.createElement('div')
  document.body.append(root)
})

afterEach(() => {
  app?.unmount()
  app = undefined
  root?.remove()
  pinia._s.forEach((store) => store.$dispose())
  vi.restoreAllMocks()
})

async function mount(path = '/') {
  await router.push(path)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  app = createApp(AppRoot).use(pinia).use(router).use(VueQueryPlugin, { queryClient })
  app.mount(root)
  await nextTick()
}

async function expectPage(name: string) {
  await vi.waitFor(() => {
    const main = root.querySelector('#main-content')
    const page = main?.querySelector<HTMLElement>(`[data-page="${name}"]`)
    expect(page).not.toBeNull()
    expect(page?.textContent?.trim()).toBeTruthy()
    expect(page?.style.display).not.toBe('none')
    expect(page?.closest('.page-leave-to')).toBeNull()
  })
  expect(document.title).toBe(`${router.currentRoute.value.meta.title} · OfferPilot`)
}

it('renders every main page on repeated client navigation with real transitions', async () => {
  await mount()
  expect(useAuthStore().isAuthenticated).toBe(true)
  await expectPage('dashboard')
  const dock = root.querySelector('.app-body > .generation-dock')
  const main = root.querySelector('.app-body > #main-content')
  expect(dock).not.toBeNull()
  expect(main).not.toBeNull()
  expect(dock!.compareDocumentPosition(main!) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  )
  for (const path of ['/chat', '/resumes', '/jobs', '/board', '/', '/chat', '/']) {
    await router.push(path)
    await expectPage(String(router.currentRoute.value.name))
  }
})

it('mounts the next page even before the previous leave transition finishes', async () => {
  await mount()
  await expectPage('dashboard')
  const style = document.createElement('style')
  style.textContent = '.page-leave-active { transition: opacity 30s; transition-duration: 30s; }'
  document.head.append(style)
  try {
    await router.push('/chat')
    await nextTick()
    // No transitionend is dispatched; a slow leave must not block the matched page.
    expect(root.querySelector('#main-content [data-page="chat"]')?.textContent).toBe('对话')
    expect(root.querySelector('#main-content [data-page="dashboard"]')).toBeNull()
    await router.push('/resumes')
    await router.push('/jobs')
    await router.push('/board')
    await router.push('/')
    await expectPage('dashboard')
  } finally {
    style.remove()
  }
})

it('shows a recoverable page crash, retries it, and allows navigation away', async () => {
  crashedPages.add('chat')
  failRender = true
  await mount('/chat')
  await vi.waitFor(() => {
    expect(root.querySelector('#main-content [role="alert"]')?.textContent).toContain(
      '页面暂时无法显示',
    )
  })
  expect(root.querySelector('.nav-list')).not.toBeNull()
  const retry = () =>
    root.querySelector<HTMLButtonElement>('#main-content [role="alert"] button')!.click()
  retry()
  await nextTick()
  expect(root.querySelector('#main-content [role="alert"]')).not.toBeNull()
  failRender = false
  retry()
  await expectPage('chat')
  await router.push('/resumes')
  await expectPage('resumes')
  failRender = true
  await router.push('/chat')
  await vi.waitFor(() => expect(root.querySelector('#main-content [role="alert"]')).not.toBeNull())
  await router.push('/jobs')
  await expectPage('jobs')
  await router.push('/')
  await expectPage('dashboard')
})

it('recovers a failed page on navigation within the same named route', async () => {
  crashedPages.add('chat')
  failRender = true
  await mount('/chat/old-conversation')
  await vi.waitFor(() => expect(root.querySelector('#main-content [role="alert"]')).not.toBeNull())
  failRender = false
  await router.push('/chat/new-conversation')
  await expectPage('chat')
})

it('closes the mobile sidebar after navigation and keeps the active link accessible', async () => {
  await mount()
  root.querySelector<HTMLButtonElement>('[aria-label="打开导航"]')!.click()
  await nextTick()
  expect(root.querySelector('.sidebar.is-open')).not.toBeNull()
  expect(root.querySelector('.storage-note')?.textContent?.trim()).toBe(
    '草稿保存在当前浏览器；求职看板、面试练习、上传的简历、对话和匹配报告保存在服务端。岗位来自企业官网。',
  )
  expect(
    Array.from(root.querySelectorAll('.storage-note .storage-note-nowrap'), (el) => el.textContent),
  ).toEqual(['求职看板', '面试练习', '匹配报告', '来自'])
  root.querySelector<HTMLAnchorElement>('.nav-list a[href="/chat"]')!.click()
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('chat'))
  await expectPage('chat')
  expect(root.querySelector('.sidebar.is-open')).toBeNull()
  expect(root.querySelector('.nav-backdrop')).toBeNull()
  expect(root.querySelector('[aria-label="打开导航"]')?.getAttribute('aria-expanded')).toBe('false')
  expect(root.querySelector('.nav-list a[aria-current="page"]')?.getAttribute('href')).toBe('/chat')
})

it('preserves the logout guard and remounts pages when identity changes', async () => {
  await mount()
  await expectPage('dashboard')
  const oldShell = root.querySelector('.app-shell')
  saveLogin({
    accessToken: `e30.${btoa(JSON.stringify({ sub: 'nav-user', exp: Date.now() / 1000 + 43200 }))}.fixture`,
    expiresIn: 43200,
    user: {
      id: 'nav-user',
      email: 'nav@example.com',
      nickname: '导航测试',
      roles: ['USER'],
      isDemo: true,
      demoExpiresAt: new Date(Date.now() + 3600000).toISOString(),
    },
  })
  await nextTick()
  await expectPage('dashboard')
  await vi.waitFor(() => expect(root.querySelector('.app-shell')).not.toBe(oldShell))
  await vi.waitFor(() => {
    expect(root.querySelector('.demo-banner')?.textContent).toContain('独立体验沙箱')
    expect(root.querySelector('.demo-banner')?.textContent).toContain('123,456')
  })
  await router.push('/board')
  await expectPage('board')
  useAuthStore().logout()
  await router.push('/jobs')
  await vi.waitFor(() => expect(root.querySelector('[data-page="login"]')).not.toBeNull())
  expect(router.currentRoute.value.query.redirect).toBe('/jobs')
  expect(root.querySelector('#main-content')).toBeNull()
  expect(document.title).toBe('登录 · OfferPilot')
  saveGuest('guest-return-fixture')
  await router.push('/')
  await expectPage('dashboard')
  expect(root.querySelector('.demo-banner')).toBeNull()
})

it('skips initial scroll layout but preserves navigation and history restoration', async () => {
  const scroll = productionRouter.options.scrollBehavior!
  const initial = router.currentRoute.value
  await router.push('/')
  const dashboard = router.currentRoute.value
  await router.push('/resumes')
  const resumes = router.currentRoute.value
  expect(scroll(dashboard, initial, null)).toBe(false)
  expect(scroll(resumes, dashboard, null)).toEqual({ top: 0 })
  const saved = { left: 0, top: 640 }
  expect(scroll(dashboard, initial, saved)).toBe(saved)
  expect(scroll(dashboard, resumes, saved)).toBe(saved)
})

it('scrolls to hash element and waits for async elements, with mobile bar offset', async () => {
  const scroll = productionRouter.options.scrollBehavior!
  const initial = router.currentRoute.value
  await router.push('/')
  const dashboard = router.currentRoute.value

  await router.push('/career#skill-gap')
  const careerHash = router.currentRoute.value
  await router.push('/discover#profile-updates')
  const profileHash = router.currentRoute.value

  // 1. Hash with element already in DOM
  const skillGapEl = document.createElement('div')
  skillGapEl.id = 'skill-gap'
  root.append(skillGapEl)

  const immediatePos = await scroll(careerHash, dashboard, null)
  expect(immediatePos).toEqual({
    el: skillGapEl,
    top: 16,
  })

  // 2. Hash with element appearing asynchronously via MutationObserver
  const asyncPosPromise = scroll(profileHash, dashboard, null)

  const profileEl = document.createElement('section')
  profileEl.id = 'profile-updates'
  setTimeout(() => root.append(profileEl), 20)

  const asyncPos = await asyncPosPromise
  expect(asyncPos).toEqual({
    el: profileEl,
    top: 16,
  })

  // 3. Mobile bar offset when sticky header is visible
  const mobileBar = document.createElement('header')
  mobileBar.className = 'mobile-bar'
  Object.defineProperty(mobileBar, 'offsetHeight', { value: 56, configurable: true })
  root.append(mobileBar)

  const mobilePos = await scroll(careerHash, dashboard, null)
  expect(mobilePos).toEqual({
    el: skillGapEl,
    top: 68,
  })

  // 4. History back/forward with savedPosition takes priority over hash
  const saved = { left: 0, top: 400 }
  expect(scroll(careerHash, dashboard, saved)).toBe(saved)

  // 5. Cold start with hash waits for element instead of skipping layout
  const coldPos = await scroll(careerHash, initial, null)
  expect(coldPos).toEqual({
    el: skillGapEl,
    top: 68,
  })

  // 6. Non-existent hash element falls back after timeout
  const missingEl = await waitForHashElement('#never-exists', 40)
  expect(missingEl).toBeNull()
})

it('locks "Application board" on the same line in desktop sidebar storage note', async () => {
  // Stylesheet contracts: desktop sidebar has fixed width, note allows wrapping, nowrap spans prevent breaking
  expect(workspaceStyles).toMatch(/\.sidebar\s*\{[^}]*width:\s*232px/)
  expect(workspaceStyles).toMatch(/\.storage-note\s*\{[^}]*word-break:\s*normal/)
  expect(workspaceStyles).toMatch(/\.storage-note-nowrap\s*\{[^}]*white-space:\s*nowrap/)

  const style = document.createElement('style')
  style.textContent = workspaceStyles
  document.head.append(style)
  try {
    await mount('/')
    const sidebar = root.querySelector('.sidebar')
    expect(sidebar).not.toBeNull()

    const storageNote = sidebar?.querySelector<HTMLParagraphElement>('.sidebar-foot .storage-note')
    expect(storageNote).not.toBeNull()
    expect(storageNote?.textContent?.trim()).toBe(
      '草稿保存在当前浏览器；求职看板、面试练习、上传的简历、对话和匹配报告保存在服务端。岗位来自企业官网。',
    )

    const nowrapSpans = Array.from(
      storageNote!.querySelectorAll<HTMLSpanElement>('.storage-note-nowrap'),
    )
    const boardSpan = nowrapSpans.find((el) => el.textContent === '求职看板')
    expect(boardSpan).toBeDefined()
    expect(boardSpan?.textContent).toBe('求职看板')
    expect(window.getComputedStyle(boardSpan!).whiteSpace).toBe('nowrap')

    const fromSpan = nowrapSpans.find((el) => el.textContent === '来自')
    expect(fromSpan).toBeDefined()
    expect(fromSpan?.textContent).toBe('来自')
    expect(window.getComputedStyle(fromSpan!).whiteSpace).toBe('nowrap')

    // At desktop sidebar width (232px - 28px padding = 204px inner; note padding 20px = 184px content),
    // 4 CJK characters ("求职看板" ~48px at 12px) fit easily without overflow, while white-space: nowrap
    // guarantees all 4 characters remain unbroken on the exact same line instead of splitting (e.g. "求职看" + "板").
    expect(boardSpan?.childNodes).toHaveLength(1)
    expect(boardSpan?.firstChild?.nodeType).toBe(Node.TEXT_NODE)
    expect(nowrapSpans.map((el) => el.textContent)).toEqual([
      '求职看板',
      '面试练习',
      '匹配报告',
      '来自',
    ])
  } finally {
    style.remove()
  }
})
