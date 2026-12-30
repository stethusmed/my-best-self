import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '../dados/banco'
import { limparDia, somar } from '../dados/operacoes'
import { criar, limparBanco, relogio, renderizar } from '../testes/tela'
import { Comemoracao } from '../ui/Comemoracao'
import { Acompanhar } from './Acompanhar'

beforeEach(async () => { await limparBanco(); relogio('2026-12-23T10:00:00') })
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

it('gera os desafios da semana uma vez só', async () => {
  for (const n of ['A', 'B', 'C', 'D']) await criar(n, '2026-12-23')
  const um = renderizar(<><Acompanhar /><Acompanhar /></>)
  await waitFor(async () => expect(await db.desafios.count()).toBe(3))
  const antes = await db.desafios.toArray()
  um.unmount()
  await criar('E', '2026-12-23')
  renderizar(<Acompanhar />)
  await new Promise((r) => setTimeout(r, 80))
  expect(await db.desafios.toArray()).toEqual(antes)
  expect(antes.every((d) => d.semana === '2026-12-21')).toBe(true)
})
it('comemora tudo em um aviso só, e corrigir não tira a conquista', async () => {
  const h = await criar('A', '2026-12-23')
  renderizar(<Acompanhar />)
  await waitFor(async () => expect(await db.desafios.count()).toBe(1))
  await somar(h, '2026-12-23', 1)
  await userEvent.click(await screen.findByRole('button', { name: 'Colher XP' }))
  expect(await screen.findByText('Primeiro registro')).toBeVisible()
  expect(screen.getByText('Primeira meta')).toBeVisible()
  expect(screen.getAllByRole('img', { name: 'Lumi comemorando' })).toHaveLength(1)
  await limparDia(h, '2026-12-23')
  await new Promise((r) => setTimeout(r, 50))
  expect((await db.conquistas.toArray()).map((c) => c.id)).toContain('primeira-meta')
  await userEvent.click(screen.getByRole('button', { name: 'Fechar comemoração' }))
  expect(screen.queryByText('Primeiro registro')).toBeNull()
})
it('com movimento reduzido, a comemoração é estática', () => {
  const props = { itens: [{ titulo: 'Nível 2', texto: 'x' }], aoFechar() {} }
  const com = renderizar(<Comemoracao {...props} />)
  expect(com.container.querySelectorAll('.faisca').length).toBeGreaterThan(0)
  com.unmount()
  vi.spyOn(window, 'matchMedia').mockImplementation((m) => ({ matches: m.includes('reduced-motion') }) as MediaQueryList)
  expect(renderizar(<Comemoracao {...props} />).container.querySelectorAll('.faisca')).toHaveLength(0)
})

describe('celebração do dia', () => {
  const HOJE = '2026-12-23'
  /** Hábitos criados em `desde`, com os `feitos` primeiros cumpridos hoje. */
  async function preparar(total: number, feitos: number, desde = HOJE) {
    const ids: string[] = []
    for (let i = 0; i < total; i++) ids.push(await criar(`H${i}`, desde))
    for (const h of ids.slice(0, feitos)) await somar(h, HOJE, 1)
    return ids
  }
  it('aparece ao bater a meta, de novo ao completar tudo, e não mais no dia', async () => {
    const ids = await preparar(4, 2)
    const um = renderizar(<Acompanhar />)
    await waitFor(async () => expect(await db.desafios.count()).toBe(3))
    expect(screen.queryByRole('dialog')).toBeNull()
    await somar(ids[2], HOJE, 1)
    expect(await screen.findByRole('dialog', { name: 'Dia florescido!' })).toBeVisible()
    expect(screen.getByText('Hábitos: 3 de 4')).toBeVisible()
    await waitFor(() => expect(screen.getByText('+30 XP')).toBeVisible(), { timeout: 3000 })
    await userEvent.click(screen.getByRole('button', { name: 'Colher XP' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    await somar(ids[3], HOJE, 1)
    expect(await screen.findByRole('dialog', { name: 'Jardim completo!' })).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Colher XP' }))
    await limparDia(ids[3], HOJE)
    await somar(ids[3], HOJE, 1)
    um.unmount()
    renderizar(<Acompanhar />)
    await new Promise((r) => setTimeout(r, 80))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('com todos os hábitos, o jardim está completo', async () => {
    await preparar(3, 3)
    renderizar(<Acompanhar />)
    expect(await screen.findByRole('dialog', { name: 'Jardim completo!' })).toBeVisible()
  })
  it('na volta depois de uma pausa, recebe de novo', async () => {
    const ids = await preparar(3, 3, '2026-12-20')
    await somar(ids[0], '2026-12-20', 1)
    renderizar(<Acompanhar />)
    expect(await screen.findByRole('dialog', { name: 'Que bom te ver brotar de novo!' })).toBeVisible()
  })
  it('no dia de volta, completar tudo depois mostra o jardim', async () => {
    const ids = await preparar(4, 3, '2026-12-20')
    await somar(ids[0], '2026-12-20', 1)
    renderizar(<Acompanhar />)
    await screen.findByRole('dialog', { name: 'Que bom te ver brotar de novo!' })
    await userEvent.click(screen.getByRole('button', { name: 'Colher XP' }))
    await somar(ids[3], HOJE, 1)
    expect(await screen.findByRole('dialog', { name: 'Jardim completo!' })).toBeVisible()
  })
  it('sai se o registro for desfeito', async () => {
    const ids = await preparar(1, 1)
    renderizar(<Acompanhar />)
    await screen.findByRole('dialog')
    await limparDia(ids[0], HOJE)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
  it('com movimento reduzido, o XP já aparece inteiro', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((m) => ({ matches: m.includes('reduced-motion') }) as MediaQueryList)
    const quadros = vi.spyOn(window, 'requestAnimationFrame')
    await preparar(1, 1)
    renderizar(<Acompanhar />)
    await screen.findByRole('dialog')
    expect(screen.getByText('+10 XP')).toBeVisible()
    expect(quadros).not.toHaveBeenCalled()
  })
})
