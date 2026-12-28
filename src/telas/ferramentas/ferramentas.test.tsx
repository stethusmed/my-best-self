import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '../../dados/banco'
import { iniciarTimer } from '../../dados/ferramentas'
import { criar, duracao, limparBanco, relogio, renderizar } from '../../testes/tela'
import { TelaHoje } from '../hoje/TelaHoje'
import { TelaFerramentas } from './TelaFerramentas'

const HOJE = '2026-12-27'
const botao = (n: string | RegExp) => screen.findByRole('button', { name: n })
const abrir = (h: string) => { location.hash = `ferramentas/${h}`; return renderizar(<TelaFerramentas />) }
beforeEach(async () => { await limparBanco(); relogio('2026-12-27T14:00:00') })
afterEach(() => { vi.useRealTimers(); location.hash = '' })

describe('foco', () => {
  it('começa, sobrevive ao app fechado e grava', async () => {
    await criar('Alongar', HOJE, duracao(30, 5))
    const tela = abrir('foco')
    await userEvent.selectOptions(await screen.findByLabelText('Para qual hábito?'), 'Alongar')
    await userEvent.click(await botao('Começar'))
    await botao('Concluir')
    tela.unmount()
    vi.setSystemTime(new Date('2026-12-27T14:25:00'))
    abrir('foco')
    expect(await screen.findByText('25:00')).toBeVisible()
    await userEvent.click(await botao('Concluir'))
    await waitFor(async () => expect(await db.registros.toArray()).toMatchObject([{ valor: 25, origem: 'timer' }]))
  })
  it('pergunta os minutos reais quando ficou esquecido', async () => {
    await iniciarTimer(new Date('2026-12-26T22:00:00').getTime())
    abrir('foco')
    await userEvent.type(await screen.findByLabelText('Quantos minutos foram de verdade?'), '45')
    await userEvent.click(await botao('Concluir'))
    await waitFor(async () => expect(await db.focos.toArray()).toMatchObject([{ dia: '2026-12-26', minutos: 45 }]))
  })
  it('o cartão do hábito abre o timer com o tempo que falta', async () => {
    const h = await criar('Alongar', HOJE, duracao(30, 5))
    renderizar(<TelaHoje />)
    await userEvent.click(await botao(/^Registrar Alongar/))
    await userEvent.click(await botao('Iniciar timer de 30 min'))
    await waitFor(async () => expect(await db.timer.toArray()).toMatchObject([{ habitoId: h, alvoMin: 30 }]))
    expect(location.hash).toBe('#ferramentas/foco')
  })
})

describe('diário', () => {
  it('salva sozinho enquanto escreve', async () => {
    abrir('diario')
    await userEvent.type(await screen.findByLabelText('Texto do dia'), 'Oi')
    await waitFor(async () => expect(await db.diario.toArray()).toEqual([{ dia: HOJE, texto: 'Oi' }]), { timeout: 1500 })
  })
  it('salva ao sair da tela e quando o app vai para o fundo', async () => {
    const tela = abrir('diario')
    await userEvent.type(await screen.findByLabelText('Texto do dia'), 'A')
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    await waitFor(async () => expect((await db.diario.get(HOJE))?.texto).toBe('A'), { timeout: 300 })
    await userEvent.type(screen.getByLabelText('Texto do dia'), 'B')
    tela.unmount()
    await waitFor(async () => expect((await db.diario.get(HOJE))?.texto).toBe('AB'), { timeout: 300 })
  })
})

it('bem-estar grava e desmarca com um toque', async () => {
  abrir('bem-estar')
  const humor = within(await screen.findByRole('group', { name: 'Humor' }))
  await userEvent.click(humor.getByRole('button', { name: /^4/ }))
  await waitFor(async () => expect(await db.bemEstar.get(HOJE)).toEqual({ dia: HOJE, humor: 4 }))
  await userEvent.click(within(screen.getByRole('group', { name: 'Humor' })).getByRole('button', { name: /^4/, pressed: true }))
  await waitFor(async () => expect((await db.bemEstar.get(HOJE))?.humor).toBeUndefined())
})

it('leituras: soma ao hábito em páginas e oferece marcar como lido no fim', async () => {
  const h = await criar('Páginas', HOJE, { tipo: 'quantidade', unidade: 'páginas', meta: 10, metaMinima: 2 })
  await db.livros.add({ id: 'l', titulo: 'Um livro', paginas: 40, paginaAtual: 10, estado: 'lendo', habitoId: h })
  abrir('leituras')
  await userEvent.type(await screen.findByLabelText('Parei na página'), '40')
  expect(screen.getByLabelText('Somar 30 páginas em Páginas')).toBeChecked()
  await userEvent.click(await botao('Salvar página'))
  await waitFor(async () => expect(await db.registros.toArray()).toMatchObject([{ valor: 30 }]))
  await userEvent.click(await botao('Marcar como lido'))
  await waitFor(async () => expect((await db.livros.get('l'))!.estado).toBe('lido'))
})

it('o que foi planejado para hoje aparece na tela Hoje e não dá XP', async () => {
  await criar('Regar', HOJE)
  const nadar = await criar('Nadar', '2026-12-21', { frequencia: 'semanal', vezesPorSemana: 3 })
  const tela = abrir('semana')
  const hoje = within(await screen.findByRole('region', { name: /domingo/ }))
  await userEvent.type(hoje.getByLabelText('Nova tarefa'), 'Comprar vasos')
  await userEvent.click(hoje.getByRole('button', { name: 'Adicionar' }))
  await hoje.findByText('Comprar vasos')
  await userEvent.selectOptions(hoje.getByLabelText('Planejar um hábito'), 'Nadar')
  await waitFor(async () => expect((await db.planos.toArray()).map((p) => p.habitoId)).toContain(nadar))
  tela.unmount()
  renderizar(<TelaHoje />)
  await userEvent.click(await botao(/^Planejado para hoje.*0 de 2/))
  await userEvent.click(await screen.findByLabelText('Comprar vasos'))
  await botao(/^Planejado para hoje.*1 de 2/)
  expect(screen.queryByText(/XP hoje/)).toBeNull()
})
it('humor e energia acompanham a virada do dia', async () => {
  relogio('2026-12-27T22:00:00')
  abrir('bem-estar')
  await screen.findByText('Hoje')
  vi.setSystemTime(new Date('2026-12-28T08:00:00'))
  act(() => { document.dispatchEvent(new Event('visibilitychange')) })
  await userEvent.click(within(await screen.findByRole('group', { name: 'Humor' })).getByRole('button', { name: '4, Bom' }))
  await waitFor(async () => expect(await db.bemEstar.toArray()).toEqual([{ dia: '2026-12-28', humor: 4 }]))
})
