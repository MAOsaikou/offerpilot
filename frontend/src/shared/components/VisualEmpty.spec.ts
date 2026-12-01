import { createApp, h, type App } from 'vue'
import { afterEach, expect, it } from 'vitest'
import VisualEmpty, { type VisualEmptyKind } from './VisualEmpty.vue'

let app: App | undefined
let root: HTMLDivElement | undefined

afterEach(() => {
  app?.unmount()
  app = undefined
  root?.remove()
  root = undefined
})

function mountEmpty(
  props: { kind?: VisualEmptyKind; title: string; description?: string },
  actionText?: string,
) {
  root = document.createElement('div')
  document.body.append(root)
  app = createApp({
    render: () =>
      h(VisualEmpty, props, actionText ? { default: () => h('button', actionText) } : undefined),
  })
  app.mount(root)
  return root
}

it('渲染标题、可选描述、操作插槽与描边动画插画', () => {
  const container = mountEmpty(
    {
      kind: 'search',
      title: '还没有收藏岗位',
      description: '去搜索真实岗位并收藏即可开始追踪。',
    },
    '搜索岗位',
  )

  expect(container.querySelector('.visual-empty')?.getAttribute('data-kind')).toBe('search')
  expect(container.querySelector('.visual-empty__art')?.getAttribute('aria-hidden')).toBe('true')
  expect(container.querySelectorAll('.visual-empty__stroke').length).toBeGreaterThan(0)
  expect(container.querySelector('.visual-empty__title')?.textContent).toBe('还没有收藏岗位')
  expect(container.querySelector('.visual-empty__desc')?.textContent).toBe(
    '去搜索真实岗位并收藏即可开始追踪。',
  )
  expect(container.querySelector('.visual-empty__actions button')?.textContent).toBe('搜索岗位')
})

it('支持全部 7 种插画类型并在缺省 description/slot 时省略对应节点', () => {
  const kinds: VisualEmptyKind[] = [
    'route',
    'document',
    'search',
    'chat',
    'interview',
    'knowledge',
    'inbox',
  ]
  for (const kind of kinds) {
    const container = mountEmpty({ kind, title: `空态-${kind}` })
    expect(container.querySelector('.visual-empty')?.getAttribute('data-kind')).toBe(kind)
    expect(container.querySelector('.visual-empty__art svg, svg.visual-empty__art')).not.toBeNull()
    expect(container.querySelector('.visual-empty__desc')).toBeNull()
    expect(container.querySelector('.visual-empty__actions')).toBeNull()
    app?.unmount()
    root?.remove()
    app = undefined
    root = undefined
  }
})
