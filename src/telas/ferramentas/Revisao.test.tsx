import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '../../dados/banco'
import { criar, limparBanco, relogio, renderizar } from '../../testes/tela'
import { Revisao } from './Revisao'

const botao = (n: string) => screen.findByRole('button', { name: n })
const previa = async () => (await screen.findByLabelText('Resumo da semana') as HTMLTextAreaElement).value
beforeEach(async () => { await limparBanco(); await criar('Alongar', '2026-12-14') })
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

it('no domingo abre a semana atual; antes disso, a anterior', async () => {
  relogio('2026-12-27T20:00:00')
  const tela = renderizar(<Revisao />)
  expect(await previa()).toContain('21/12 a 27/12')
  tela.unmount()
  relogio('2026-12-26T20:00:00')
  renderizar(<Revisao />)
  expect(await previa()).toContain('14/12 a 20/12')
  expect(screen.getAllByRole('option')).toHaveLength(1)
})
it('na primeira semana, avisa quando a revisão abre', async () => {
  relogio('2026-12-16T20:00:00')
  renderizar(<Revisao />)
  expect(await screen.findByText(/abre no domingo/)).toBeVisible()
})
it('guarda o rascunho e só conta a revisão ao salvar', async () => {
  relogio('2026-12-27T20:00:00')
  const tela = renderizar(<Revisao />)
  await userEvent.type(await screen.findByLabelText('O que funcionou?'), 'Alongar cedo')
  await waitFor(async () => expect(await db.config.count()).toBe(1))
  tela.unmount()
  expect(await db.revisoes.count()).toBe(0)
  renderizar(<Revisao />)
  expect(await screen.findByLabelText('O que funcionou?')).toHaveValue('Alongar cedo')
  await userEvent.click(await botao('Salvar revisão'))
  await waitFor(async () => expect(await db.revisoes.toArray()).toEqual([{ semana: '2026-12-21', funcionou: 'Alongar cedo', travou: '', ajustar: '' }]))
  expect(await db.config.count()).toBe(0)
  expect(await previa()).toContain('Alongar cedo')
})
it('o diário começa sempre fora do resumo', async () => {
  relogio('2026-12-27T20:00:00')
  await db.diario.add({ dia: '2026-12-22', texto: 'Segredo' })
  const tela = renderizar(<Revisao />)
  expect(await previa()).not.toContain('Segredo')
  const opcao = screen.getByLabelText('Incluir o diário desta semana')
  expect(opcao).not.toBeChecked()
  await userEvent.click(opcao)
  await waitFor(async () => expect(await previa()).toContain('Segredo'))
  tela.unmount()
  renderizar(<Revisao />)
  expect(await screen.findByLabelText('Incluir o diário desta semana')).not.toBeChecked()
})
it('se copiar falhar, deixa o texto selecionado', async () => {
  relogio('2026-12-27T20:00:00')
  renderizar(<Revisao />)
  const texto = await previa()
  const user = userEvent.setup()
  const copiar = vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('não')).mockResolvedValueOnce()
  await user.click(await botao('Copiar resumo'))
  expect(await screen.findByText(/Texto selecionado/)).toBeVisible()
  const campo = screen.getByLabelText('Resumo da semana') as HTMLTextAreaElement
  expect(campo.selectionEnd - campo.selectionStart).toBe(texto.length)
  await user.click(await botao('Copiar resumo'))
  expect(await screen.findByText('Copiado')).toBeVisible()
  expect(copiar).toHaveBeenLastCalledWith(texto)
})
