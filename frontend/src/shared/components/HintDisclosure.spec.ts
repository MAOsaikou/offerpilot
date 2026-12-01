import { createApp, h, nextTick, type App } from 'vue'
import { afterEach, expect, it } from 'vitest'
import HintDisclosure, { type HintDisclosureVariant } from './HintDisclosure.vue'
import type { MetaBadgeItem } from './MetaBadges.vue'

let app: App | undefined
let root: HTMLDivElement | undefined

afterEach(() => {
  app?.unmount()
  app = undefined
  root?.remove()
  root = undefined
})

function mountDisclosure(
  props: {
    summary: string
    icon?: string
    variant?: HintDisclosureVariant
    defaultOpen?: boolean
    badges?: readonly MetaBadgeItem[]
  },
  slotText = '完整说明内容保留在 DOM 中',
) {
  root = document.createElement('div')
  document.body.append(root)
  app = createApp({
    render: () => h(HintDisclosure, props, { default: () => slotText }),
  })
  app.mount(root)
  return root
}

it('默认折叠但保留插槽文本在 DOM 中，点击 summary 可展开收起', async () => {
  const container = mountDisclosure(
    {
      summary: '存储与隐私',
      icon: 'shield',
      badges: [{ icon: 'laptop', label: '本地草稿' }],
    },
    '草稿保存在当前浏览器，重要记录保存在服务端。',
  )

  const details = container.querySelector('details')!
  const summary = container.querySelector('summary')!
  expect(details.open).toBe(false)
  expect(details.classList.contains('hint-disclosure--subtle')).toBe(true)
  expect(container.textContent).toContain('存储与隐私')
  expect(container.textContent).toContain('本地草稿')
  expect(container.textContent).toContain('草稿保存在当前浏览器，重要记录保存在服务端。')
  expect(summary.querySelector('.hint-disclosure__chevron')).not.toBeNull()

  summary.click()
  await nextTick()
  expect(details.open).toBe(true)

  summary.click()
  await nextTick()
  expect(details.open).toBe(false)
})

it('支持 defaultOpen 与 inline/card/warn 等变体', () => {
  const container = mountDisclosure({
    summary: '重要提示',
    variant: 'warn',
    defaultOpen: true,
  })
  const details = container.querySelector('details')!
  expect(details.open).toBe(true)
  expect(details.classList.contains('hint-disclosure--warn')).toBe(true)
})
