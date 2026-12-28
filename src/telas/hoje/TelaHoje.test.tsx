import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '../../dados/banco'
import { registrarSono, somar } from '../../dados/operacoes'
import { intervalo } from '../../regras/datas'
import { criar, duracao, limparBanco, relogio, renderizar } from '../../testes/tela'
import { TelaHoje } from './TelaHoje'

const HOJE = '2026-12-27'
const botao = (name: string | RegExp) => screen.findByRole('button', { name })
const registros = () => db.registros.toArray()

beforeEach(async () => { await limparBanco(); relogio('2026-12-27T14:00:00') })
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

describe('registro rápido', () => {
  it('um toque conclui, outro desfaz', async () => {
    await criar('Regar as plantas', HOJE)
    renderizar(<TelaHoje />)
    await userEvent.click(await botao(/^Concluir Regar as plantas/))
    await userEvent.click(await botao(/^Desmarcar Regar as plantas/))
    await botao(/^Concluir Regar as plantas/)
    expect(await registros()).toHaveLength(0)
  })
  it('quantidade e duração pedem dois toques, com desfazer', async () => {
    const h = await criar('Alongar', HOJE, duracao(20, 5))
    await somar(h, HOJE, 8)
    renderizar(<TelaHoje />)
    await userEvent.click(await botao(/^Registrar Alongar/))
    expect(await registros()).toHaveLength(1)
    await userEvent.click(await botao('Completa'))
    await waitFor(async () => expect((await registros()).map((r) => r.valor).sort()).toEqual([12, 8]))
    await userEvent.click(await botao('Desfazer'))
    await waitFor(async () => expect(await registros()).toHaveLength(1))
  })
  it('aceita um valor exato com vírgula e recusa texto', async () => {
    await criar('Chá', HOJE, { tipo: 'quantidade', unidade: 'xícaras', meta: 10, metaMinima: 5 })
    renderizar(<TelaHoje />)
    await userEvent.click(await botao(/^Registrar Chá/))
    const campo = screen.getByLabelText('Outro valor (xícaras)')
    await userEvent.type(campo, 'abc')
    await userEvent.click(await botao('Somar'))
    expect(await screen.findByText('Digite um número maior que zero.')).toBeVisible()
    await userEvent.clear(campo)
    await userEvent.type(campo, '7,5')
    await userEvent.click(await botao('Somar'))
    await waitFor(async () => expect(await registros()).toMatchObject([{ valor: 7.5 }]))
  })
  it('avisa quando não consegue salvar', async () => {
    await criar('Regar as plantas', HOJE)
    renderizar(<TelaHoje />)
    vi.spyOn(db.registros, 'add').mockRejectedValue(new DOMException('cheio', 'QuotaExceededError'))
    await userEvent.click(await botao(/^Concluir Regar/))
    expect(await screen.findByText('Não consegui salvar. Tente de novo.')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull()
  })
})

describe('organização do dia', () => {
  it('abre só o período atual, e o sono fica na manhã', async () => {
    await criar('Regar as plantas', HOJE)
    await criar('Sono', HOJE, { tipo: 'sono', periodo: 'noite', meta: 420, metaMinima: 360 })
    await criar('Ouvir música', HOJE, { periodo: 'noite' })
    renderizar(<TelaHoje />)
    expect(await botao(/^Tarde/)).toHaveAttribute('aria-expanded', 'true')
    expect(await botao(/^Manhã/)).toHaveAttribute('aria-expanded', 'false')
    expect(await botao(/^Noite.*0 de 1/)).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(await botao(/^Manhã/))
    expect(await botao(/^Registrar Sono/)).toBeVisible()
  })
  it('mostra os semanais à parte, sem contar na meta', async () => {
    await criar('Regar as plantas', HOJE)
    await criar('Nadar', '2026-12-21', { frequencia: 'semanal', vezesPorSemana: 1 })
    renderizar(<TelaHoje />)
    expect(await screen.findByText('0 de 1 para a meta')).toBeVisible()
    expect(await screen.findByText('Hoje conta para fechar a semana')).toBeVisible()
  })
  it('registra a manhã de uma vez, sem nada marcado antes', async () => {
    await criar('Copo da manhã', HOJE, { periodo: 'manhã', tipo: 'quantidade', unidade: 'ml', meta: 300, metaMinima: 100 })
    await criar('Abrir a janela', HOJE, { periodo: 'manhã' })
    await criar('Sono', HOJE, { tipo: 'sono', meta: 420, metaMinima: 360 })
    renderizar(<TelaHoje />)
    await userEvent.click(await botao(/^Manhã/))
    await userEvent.click(await botao('Registrar a manhã'))
    const folha = within(await screen.findByRole('dialog'))
    expect(folha.queryAllByRole('button', { pressed: true })).toHaveLength(0)
    expect(folha.getByRole('button', { name: 'Salvar' })).toBeDisabled()
    await userEvent.click(within(folha.getByRole('group', { name: 'Copo da manhã' })).getByRole('button', { name: 'Mínima' }))
    await userEvent.click(folha.getByRole('button', { name: 'Salvar' }))
    await waitFor(async () => expect(await registros()).toMatchObject([{ valor: 100 }]))
  })
  it('confirma um sono de mais de 16 horas', async () => {
    await criar('Sono', HOJE, { tipo: 'sono', meta: 420, metaMinima: 360 })
    renderizar(<TelaHoje />)
    await userEvent.click(await botao(/^Manhã/))
    await userEvent.click(await botao(/^Registrar Sono/))
    await userEvent.type(screen.getByLabelText('Dormi às'), '14:00')
    await userEvent.type(screen.getByLabelText('Acordei às'), '07:00')
    await userEvent.click(await botao('Salvar'))
    expect(await screen.findByText(/Foram mesmo 17h/)).toBeVisible()
    expect(await registros()).toHaveLength(0)
    await userEvent.click(await botao('Sim, salvar'))
    await waitFor(async () => expect(await registros()).toMatchObject([{ valor: 1020 }]))
  })
})

describe('dia de volta', () => {
  const quatro = ['Alongar', 'Desenhar', 'Regar as plantas', 'Respirar']
  /** Meta batida até `ultimo`; depois, nada. */
  async function ate(ultimo: string) {
    for (const nome of [...quatro, 'Quinto', 'Sexto', 'Sétimo', 'Oitavo', 'Nono', 'Décimo']) {
      const h = await criar(nome, '2026-12-20')
      for (const d of intervalo('2026-12-20', ultimo)) await somar(h, d, 1)
    }
  }
  it('mostra 3 hábitos, permite trocar e comemora no terceiro', async () => {
    await ate('2026-12-25')
    renderizar(<TelaHoje />)
    expect(await screen.findByRole('heading', { name: 'Hoje bastam 3' })).toBeVisible()
    expect(screen.getByText('Ofensiva de 6 em pausa')).toBeVisible()
    expect(screen.getAllByRole('button', { name: /^Feito: / })).toHaveLength(3)
    await userEvent.click(await botao('Trocar Alongar'))
    await botao('Feito: Respirar')
    for (const nome of ['Respirar', 'Desenhar', 'Regar as plantas']) await userEvent.click(await botao(`Feito: ${nome}`))
    expect(await screen.findByRole('heading', { name: 'Você voltou!' })).toBeVisible()
    await userEvent.click(await botao('Continuar o dia'))
    expect(await screen.findByText('3 de 7 para a meta')).toBeVisible()
  })
  it('deixa ver todos os hábitos', async () => {
    await ate('2026-12-25')
    renderizar(<TelaHoje />)
    await userEvent.click(await botao('ver todos os hábitos'))
    expect(await botao(/^Tarde/)).toBeVisible()
  })
  it('depois de 3 dias sem registro, recebe a pessoa antes do plano', async () => {
    await ate('2026-12-23')
    renderizar(<TelaHoje />)
    expect(await screen.findByRole('heading', { name: 'Que bom te ver de novo' })).toBeVisible()
    await userEvent.click(await botao('Ver meu plano de hoje'))
    expect(await screen.findByRole('heading', { name: 'Hoje bastam 3' })).toBeVisible()
  })
  it('permite completar ontem', async () => {
    await ate('2026-12-25')
    renderizar(<TelaHoje />)
    await userEvent.click(await botao('Completar ontem'))
    const folha = within(await screen.findByRole('dialog'))
    await userEvent.click(await folha.findByRole('button', { name: /^Concluir Alongar/ }))
    await waitFor(async () => expect(await db.registros.where({ data: '2026-12-26' }).count()).toBe(1))
  })
})

it('depois da meia-noite, registra no dia novo', async () => {
  await criar('Regar as plantas', HOJE, { periodo: 'dia todo' })
  relogio('2026-12-27T23:59:00')
  renderizar(<TelaHoje />)
  await userEvent.click(await botao(/^Dia todo/))
  await botao(/^Concluir Regar/)
  vi.setSystemTime(new Date('2026-12-28T00:01:00'))
  act(() => { document.dispatchEvent(new Event('visibilitychange')) })
  await userEvent.click(await botao(/^Concluir Regar/))
  await waitFor(async () => expect((await registros()).map((r) => r.data)).toEqual(['2026-12-28']))
})

it('sugere ajustar um hábito difícil e respeita "manter"', async () => {
  await criar('Regar as plantas', '2026-12-01')
  const h = await criar('Alongar', '2026-12-01', duracao(20, 5))
  await db.percentuais.add({ desde: '2026-12-01', percentual: 50 })
  for (const d of intervalo('2026-12-07', '2026-12-26')) await somar((await db.habitos.toArray()).find((x) => x.id !== h)!.id, d, 1)
  renderizar(<TelaHoje />)
  expect(await screen.findByText(/Alongar anda difícil/)).toBeVisible()
  await userEvent.click(await botao('Manter'))
  await waitFor(() => expect(screen.queryByText(/Alongar anda difícil/)).toBeNull())
  expect((await db.config.get('sugestoesAdiadas'))!.valor).toEqual({ [h]: '2027-01-24' })
})

describe('folhas abertas', () => {
  const virarODia = () => {
    vi.setSystemTime(new Date('2026-12-28T08:00:00'))
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
  }
  it('o "Desfazer" fica dentro da folha e continua depois que ela fecha', async () => {
    const h = await criar('Alongar', '2026-12-26', duracao(20, 5))
    await criar('Desenhar', '2026-12-26')
    await somar(h, '2026-12-26', 5)
    renderizar(<TelaHoje />)
    await userEvent.click(await botao('Completar ontem'))
    const folha = await screen.findByRole('dialog')
    await userEvent.click(within(folha).getByRole('button', { name: /^Registrar Alongar/ }))
    await userEvent.click(within(folha).getByRole('button', { name: 'Limpar este dia' }))
    expect(await within(folha).findByRole('button', { name: 'Desfazer' })).toBeVisible()
    await userEvent.click(within(folha).getByRole('button', { name: 'Fechar' }))
    await userEvent.click(await botao('Desfazer'))
    await waitFor(async () => expect(await registros()).toHaveLength(1))
  })
  it('"Registrar a manhã" fecha quando o dia vira, sem levar as escolhas', async () => {
    relogio('2026-12-27T09:00:00')
    await criar('Regar as plantas', HOJE, { periodo: 'manhã' })
    await criar('Abrir a janela', HOJE, { periodo: 'manhã' })
    renderizar(<TelaHoje />)
    await userEvent.click(await botao('Registrar a manhã'))
    await userEvent.click(within(await screen.findByRole('group', { name: 'Regar as plantas' })).getByRole('button', { name: 'Feito' }))
    virarODia()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await registros()).toHaveLength(0)
  })
  it('a folha de sono também fecha quando o dia vira', async () => {
    relogio('2026-12-27T09:00:00')
    await criar('Sono', HOJE, { tipo: 'sono', meta: 420, metaMinima: 360 })
    renderizar(<TelaHoje />)
    await userEvent.click(await botao(/^Registrar Sono/))
    await screen.findByRole('dialog')
    virarODia()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
  it('um sono registrado por engano pode ser removido', async () => {
    relogio('2026-12-27T09:00:00')
    const h = await criar('Sono', HOJE, { tipo: 'sono', meta: 420, metaMinima: 360 })
    await registrarSono(h, HOJE, '23:00', '07:00')
    renderizar(<TelaHoje />)
    await userEvent.click(await botao(/^Registrar Sono/))
    await userEvent.click(await botao('Limpar este dia'))
    await waitFor(async () => expect(await registros()).toHaveLength(0))
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(await botao('Desfazer'))
    await waitFor(async () => expect(await registros()).toMatchObject([{ dormiu: '23:00', acordou: '07:00' }]))
  })
})
