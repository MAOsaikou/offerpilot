import { afterEach, expect, it, vi } from 'vitest'
import { createUuid } from './uuid'

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

afterEach(() => {
  vi.unstubAllGlobals()
})

it('prefers native crypto.randomUUID when available', () => {
  const nativeId = '11111111-2222-4333-8444-555555555555'
  const randomUUID = vi.fn(() => nativeId)
  vi.stubGlobal('crypto', { randomUUID, getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto) })

  expect(createUuid()).toBe(nativeId)
  expect(randomUUID).toHaveBeenCalledOnce()
})

it('falls back to crypto.getRandomValues in non-secure HTTP contexts', () => {
  vi.stubGlobal('crypto', {
    randomUUID: undefined,
    getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto),
  })

  const first = createUuid()
  const second = createUuid()

  expect(first).toMatch(UUID_V4_PATTERN)
  expect(second).toMatch(UUID_V4_PATTERN)
  expect(first).not.toBe(second)
})

it('falls back to Math.random when crypto is completely unavailable', () => {
  vi.stubGlobal('crypto', undefined)

  const id = createUuid()

  expect(id).toMatch(UUID_V4_PATTERN)
})
