import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'

afterEach(() => cleanup())

// O jsdom não implementa a abertura de <dialog>.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
}
window.scrollTo = () => {}
if (!window.matchMedia) {
  window.matchMedia = ((media: string) => ({ matches: false, media, addEventListener() {}, removeEventListener() {} })) as never
}

// O Recharts mede a área do gráfico, e o jsdom não tem ResizeObserver.
window.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as never
