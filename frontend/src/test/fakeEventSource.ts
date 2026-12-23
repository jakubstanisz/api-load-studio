import { act } from '@testing-library/react'
import { vi } from 'vitest'

export class FakeEventSource extends EventTarget {
  static instances: FakeEventSource[] = []

  readonly url: string
  isClosed = false
  onerror: (() => void) | null = null

  constructor(url: string) {
    super()
    this.url = url
    FakeEventSource.instances.push(this)
  }

  static install() {
    FakeEventSource.instances = []
    vi.stubGlobal('EventSource', FakeEventSource)
  }

  static get latest(): FakeEventSource {
    return FakeEventSource.instances.at(-1)!
  }

  close() {
    this.isClosed = true
  }

  emit(name: string, data: unknown) {
    act(() => {
      this.dispatchEvent(new MessageEvent(name, { data: JSON.stringify(data) }))
    })
  }

  fail() {
    act(() => this.onerror?.())
  }
}
