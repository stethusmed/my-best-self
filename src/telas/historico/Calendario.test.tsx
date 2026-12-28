import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '../../dados/banco'
import { somar } from '../../dados/operacoes'
import { intervalo } from '../../regras/datas'
import { criar, limparBanco, relogio, renderizar } from '../../testes/tela'
import { TelaHistorico } from './TelaHistorico'

beforeEach(async () => { await limparBanco(); relogio('2026-12-27T14:00:00') })
afterEach(() => vi.useRealTimers())
const dia = (nome: string | RegExp) => screen.findByRole('button', { name: nome })

/** 10 hábitos desde 10/12: meta até 16, falha em 17 (protegida), volta em 18, um só registro em 19. */
async function preparar() {
  for (let i = 0; i < 10; i++) {
    const h = await criar(`H${i}`, '2026-12-10')
    if (i < 7) for (const d of intervalo('2026-12-10', '2026-12-16')) await somar(h, d, 1)
    if (i < 3) await somar(h, '2026-12-18', 1)
    if (i < 1) await somar(h, '2026-12-19', 1)
  }
}

it('cada estado do dia tem nome próprio', async () => {
  await preparar()
  renderizar(<TelaHistorico />)
  expect(await dia('10 de dezembro, meta batida')).toBeEnabled()
  await dia('17 de dezembro, protegido')
  await dia('18 de dezembro, dia de volta')
  await dia('19 de dezembro, parcial')
  await dia('20 de dezembro, sem registro')
  expect(await dia(/^9 de dezembro/)).toBeDisabled()
  expect(await dia(/^28 de dezembro/)).toBeDisabled()
  expect(await dia(/^27 de dezembro/)).toHaveAttribute('aria-current', 'date')
})
it('tocar em um dia passado permite corrigir', async () => {
  await preparar()
  renderizar(<TelaHistorico />)
  await userEvent.click(await dia('20 de dezembro, sem registro'))
  const folha = within(await screen.findByRole('dialog'))
  await userEvent.click(folha.getByRole('button', { name: 'Concluir H0' }))
  await waitFor(async () => expect(await db.registros.where({ data: '2026-12-20' }).count()).toBe(1))
})
it('não passa do mês atual nem do primeiro mês de uso', async () => {
  await preparar()
  renderizar(<TelaHistorico />)
  expect(await dia('Próximo mês')).toBeDisabled()
  expect(await dia('Mês anterior')).toBeDisabled()
})
