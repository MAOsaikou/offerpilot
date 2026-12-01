import { afterEach, expect, it } from 'vitest'
import { mountForTest } from '@/shared/utils/mountForTest'
import MetaBadges from './MetaBadges.vue'

let view: ReturnType<typeof mountForTest> | undefined
afterEach(() => {
  view?.unmount()
  view = undefined
})

it('空列表时不渲染任何胶囊，非空时渲染图标、文案与语调类名', () => {
  view = mountForTest(MetaBadges, { items: [] })
  expect(view.root.querySelector('.meta-badges')).toBeNull()
  view.unmount()

  view = mountForTest(MetaBadges, {
    items: [
      { icon: 'laptop', label: '本地草稿' },
      { icon: 'cloud', label: '云端同步', tone: 'primary' },
      { icon: 'check-circle', label: '已保存', tone: 'success' },
      { icon: 'shield', label: '注意脱敏', tone: 'warn' },
    ],
  })

  const badges = [...view.root.querySelectorAll('.meta-badge')]
  expect(badges).toHaveLength(4)
  expect(badges[0]!.classList.contains('meta-badge--neutral')).toBe(true)
  expect(badges[0]!.querySelector('svg.app-icon')).not.toBeNull()
  expect(badges[1]!.classList.contains('meta-badge--primary')).toBe(true)
  expect(badges[2]!.classList.contains('meta-badge--success')).toBe(true)
  expect(badges[3]!.classList.contains('meta-badge--warn')).toBe(true)
  expect(view.root.textContent).toContain('本地草稿')
  expect(view.root.textContent).toContain('注意脱敏')
})

it('未传 icon 时仅渲染标签文字', () => {
  view = mountForTest(MetaBadges, {
    items: [{ label: '30 题 · 约 5 分钟' }],
  })
  const badge = view.root.querySelector('.meta-badge')!
  expect(badge.querySelector('svg')).toBeNull()
  expect(badge.textContent).toBe('30 题 · 约 5 分钟')
})
