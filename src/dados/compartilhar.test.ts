import { compartilharArquivo } from './compartilhar'

const nav = navigator as unknown as Record<string, unknown>
const baixar = vi.fn()
beforeEach(() => {
  baixar.mockClear()
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => {}
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(baixar)
})
afterEach(() => { delete nav.share; delete nav.canShare; vi.restoreAllMocks() })
const enviar = () => compartilharArquivo('a.json', '{}', 'application/json')

it('usa a folha de compartilhamento', async () => {
  nav.canShare = () => true
  nav.share = vi.fn(async () => {})
  expect(await enviar()).toBe('compartilhado')
  expect((nav.share as ReturnType<typeof vi.fn>).mock.calls[0][0].files[0].name).toBe('a.json')
  expect(baixar).not.toHaveBeenCalled()
})
it('fechar a folha é cancelar, não salvar', async () => {
  nav.canShare = () => true
  nav.share = async () => { throw new DOMException('x', 'AbortError') }
  expect(await enviar()).toBe('cancelado')
  expect(baixar).not.toHaveBeenCalled()
})
it('baixa quando o aparelho não aceita o arquivo', async () => {
  nav.canShare = () => false
  expect(await enviar()).toBe('baixado')
  expect(baixar).toHaveBeenCalledOnce()
})
it('informa quando nada funciona', async () => {
  URL.createObjectURL = () => { throw new Error('x') }
  expect(await enviar()).toBe('falhou')
})
