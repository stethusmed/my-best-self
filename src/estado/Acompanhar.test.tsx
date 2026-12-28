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
