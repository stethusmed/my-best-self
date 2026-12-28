import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '../../dados/banco'
import { compartilharArquivo } from '../../dados/compartilhar'
import { somar } from '../../dados/operacoes'
import { criar, duracao, limparBanco, relogio, renderizar } from '../../testes/tela'
import { TelaAjustes } from './TelaAjustes'

vi.mock('../../dados/compartilhar', () => ({ compartilharArquivo: vi.fn(async () => 'compartilhado') }))
const HOJE = '2026-12-27'
const abrir = (hash: string) => { location.hash = hash; renderizar(<TelaAjustes />) }
const botao = (name: string | RegExp) => screen.findByRole('button', { name })
const trocar = async (rotulo: string, v: string) => { const c = await screen.findByLabelText(rotulo); await userEvent.clear(c); if (v) await userEvent.type(c, v) }

beforeEach(async () => { await limparBanco(); relogio('2026-12-27T10:00:00') })
afterEach(() => { vi.useRealTimers(); location.hash = '' })

it('cria um hábito', async () => {
  abrir('ajustes/novo')
  await trocar('Nome', 'Desenhar')
  await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'quantidade')
  await trocar('Unidade', 'esboços')
  await trocar('Meta completa', '5')
  await trocar('Meta mínima', '1,5')
  await userEvent.click(await botao('Salvar hábito'))
  await waitFor(async () => expect(await db.habitos.toArray()).toMatchObject([{ nome: 'Desenhar', tipo: 'quantidade', unidade: 'esboços', criadoEm: HOJE }]))
  expect(await db.versoesHabito.toArray()).toMatchObject([{ meta: 5, metaMinima: 1.5, frequencia: 'diaria' }])
})
it('explica quando a mínima passa da meta', async () => {
  const h = await criar('Alongar', HOJE, duracao(20, 5))
  abrir(`ajustes/${h}`)
  await trocar('Meta mínima (min)', '30')
  await userEvent.click(await botao('Salvar hábito'))
  expect(await screen.findByText('A meta mínima não pode ser maior que a meta completa.')).toBeVisible()
  expect((await db.versoesHabito.toArray())[0].metaMinima).toBe(5)
})
it('trava tipo e unidade depois do primeiro registro', async () => {
  const h = await criar('Alongar', HOJE, duracao(20, 5))
  await somar(h, HOJE, 5)
  abrir(`ajustes/${h}`)
  expect(await screen.findByLabelText('Tipo')).toBeDisabled()
  expect(screen.getByText(/arquive este e crie outro/)).toBeVisible()
})
it('muda para semanal com vezes por semana', async () => {
  const h = await criar('Nadar', HOJE)
  abrir(`ajustes/${h}`)
  await userEvent.click(await botao('Alguns dias por semana'))
  await userEvent.selectOptions(screen.getByLabelText('Vezes por semana'), '3')
  await userEvent.click(await botao('Salvar hábito'))
  await waitFor(async () => expect(await db.versoesHabito.toArray()).toMatchObject([{ frequencia: 'semanal', vezesPorSemana: 3 }]))
})
it('sono é editado em horas', async () => {
  const h = await criar('Sono', HOJE, { tipo: 'sono', meta: 420, metaMinima: 360 })
  abrir(`ajustes/${h}`)
  expect(await screen.findByLabelText('Meta completa (horas)')).toHaveValue('7')
  await trocar('Meta completa (horas)', '7,5')
  await userEvent.click(await botao('Salvar hábito'))
  await waitFor(async () => expect((await db.versoesHabito.toArray())[0].meta).toBe(450))
})
it('arquivar pede confirmação e guarda o histórico', async () => {
  const h = await criar('Alongar', HOJE)
  await somar(h, HOJE, 1)
  abrir(`ajustes/${h}`)
  await userEvent.click(await botao('Arquivar'))
  expect(await screen.findByText(/histórico fica guardado/)).toBeVisible()
  expect((await db.versoesHabito.toArray())[0].estado).toBe('ativo')
  await userEvent.click(await botao('Sim, arquivar'))
  await waitFor(async () => expect((await db.versoesHabito.toArray())[0].estado).toBe('arquivado'))
  expect(await db.registros.count()).toBe(1)
})
it('reordena pela lista', async () => {
  await criar('A', HOJE); await criar('B', HOJE)
  abrir('ajustes/habitos')
  await userEvent.click(await botao('Subir B'))
  await waitFor(async () => expect((await db.habitos.orderBy('id').toArray()).sort((a, b) => a.ordem - b.ordem).map((h) => h.nome)).toEqual(['B', 'A']))
})
it('muda o percentual da meta a partir de hoje', async () => {
  abrir('ajustes')
  await userEvent.selectOptions(await screen.findByLabelText('Meta diária'), '60')
  await waitFor(async () => expect(await db.percentuais.toArray()).toEqual([{ desde: HOJE, percentual: 60 }]))
})
it('cria lembretes e gera o arquivo do calendário', async () => {
  abrir('ajustes')
  await userEvent.click(await botao('Novo lembrete'))
  const folha = within(await screen.findByRole('dialog'))
  await userEvent.type(folha.getByLabelText('Texto'), 'Hora de alongar')
  await userEvent.clear(folha.getByLabelText('Horário'))
  await userEvent.type(folha.getByLabelText('Horário'), '08:30')
  await userEvent.click(folha.getByRole('button', { name: 'sábado' }))
  await userEvent.click(folha.getByRole('button', { name: 'Salvar lembrete' }))
  expect(await screen.findByText('Hora de alongar')).toBeVisible()
  await userEvent.click(await botao('Gerar arquivo do calendário'))
  const [nome, ics, mime] = vi.mocked(compartilharArquivo).mock.lastCall!
  expect([nome, mime]).toEqual(['lembretes.ics', 'text/calendar'])
  expect(ics).toContain('BYDAY=MO,TU,WE,TH,FR,SU')
  expect(screen.getByText(/não sabe se o hábito foi feito/)).toBeVisible()
})
it('dois toques rápidos em salvar criam um hábito só', async () => {
  abrir('ajustes/novo')
  await trocar('Nome', 'Desenhar')
  const salvar = await botao('Salvar hábito')
  act(() => { salvar.click(); salvar.click() })
  await waitFor(() => expect(location.hash).toBe('#ajustes/habitos'))
  expect(await db.habitos.count()).toBe(1)
})
it('a meta de sono vira minutos inteiros', async () => {
  abrir('ajustes/novo')
  await trocar('Nome', 'Sono')
  await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'sono')
  await trocar('Meta completa (horas)', '6,67')
  await userEvent.click(await botao('Salvar hábito'))
  await waitFor(async () => expect(await db.versoesHabito.toArray()).toMatchObject([{ meta: 400 }]))
})
