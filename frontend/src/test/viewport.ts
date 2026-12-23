import { vi } from 'vitest'

export function setViewport(viewport: 'desktop' | 'mobile') {
  vi.stubGlobal('matchMedia', () =>
    Object.assign(new EventTarget(), { matches: viewport === 'desktop' }),
  )
}
