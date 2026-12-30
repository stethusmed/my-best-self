import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { db, gravarConfig, lerConfig } from '../../dados/banco'
import { somar } from '../../dados/operacoes'
import { AVATAR_PADRAO } from '../../regras/avatar'
import { somarDias } from '../../regras/datas'
import { criar, limparBanco, relogio, renderizar } from '../../testes/tela'

const HOJE = '2026-12-30'
const botao = (name: string | RegExp) => screen.findByRole('button', { name })
const abrir = (rota: string) => { location.hash = rota; return renderizar(<App />) }

beforeEach(async () => { await limparBanco(); relogio(`${HOJE}T10:00:00`) })
afterEach(() => { vi.useRealTimers(); location.hash = '' })

it('abre pela tela Hoje e, sem registros, não mostra nenhum recorde', async () => {
  await criar('Alongar', HOJE)
  abrir('hoje')
  await userEvent.click(await screen.findByRole('link', { name: 'Meu perfil' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Perfil' })).toBeVisible()
  expect(screen.getByText('Aqui desde 2026')).toBeVisible()
  expect(screen.getByText('0 XP')).toBeVisible()
  for (const t of ['Começa no primeiro dia de meta batida', 'Aparece depois da primeira semana inteira', 'Aparece com o primeiro registro']) expect(screen.getByText(t)).toBeVisible()
})
it('mostra os números dos registros', async () => {
  const h = await criar('Alongar', '2026-12-14')
  for (let i = 0; i < 9; i++) await somar(h, somarDias('2026-12-14', i), 1)
  abrir('perfil')
  expect(await screen.findByText('9 dias')).toBeVisible()
  expect(screen.getByText('Em dezembro de 2026')).toBeVisible()
  expect(screen.getByText('7 de 7')).toBeVisible()
  expect(screen.getByText('9 / 20')).toBeVisible()
})
it('o nome é opcional e pode ser trocado', async () => {
  await criar('Alongar', HOJE)
  abrir('perfil')
  await userEvent.click(await botao('Adicionar nome'))
  await userEvent.type(screen.getByLabelText('Como você quer aparecer aqui'), ' Alguém ')
  await userEvent.click(await botao('Salvar nome'))
  expect(await screen.findByRole('heading', { name: 'Alguém' })).toBeVisible()
  expect(await lerConfig('nome')).toBe('Alguém')
})

describe('editor de avatar', () => {
  beforeEach(() => criar('Alongar', HOJE))
  it('salva só no Pronto', async () => {
    abrir('perfil/avatar')
    await userEvent.click(await botao('Ébano'))
    await userEvent.click(await botao('Cabelo'))
    await userEvent.click(await botao('Crespo volumoso'))
    expect(await botao('Crespo volumoso')).toHaveAttribute('aria-pressed', 'true')
    expect(await lerConfig('avatar')).toBeUndefined()
    expect(screen.queryByRole('navigation', { name: 'Principal' })).toBeNull()
    await userEvent.click(await botao('Pronto'))
    expect(await screen.findByRole('link', { name: 'Editar avatar' })).toBeVisible()
    expect(await lerConfig('avatar')).toEqual({ ...AVATAR_PADRAO, pele: 'ebano', cabelo: 'black' })
  })
  it('o X confirma quando há mudanças e não grava nada', async () => {
    await gravarConfig('avatar', AVATAR_PADRAO)
    abrir('perfil/avatar')
    await userEvent.click(await botao('Ébano'))
    await userEvent.click(await botao('Fechar sem salvar'))
    await userEvent.click(await botao('Continuar editando'))
    expect(await botao('Ébano')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(await botao('Fechar sem salvar'))
    await userEvent.click(await botao('Sair sem salvar'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Perfil' })).toBeVisible()
    expect(await lerConfig('avatar')).toEqual(AVATAR_PADRAO)
  })
  it('sem mudanças, o X sai direto', async () => {
    abrir('perfil/avatar')
    await userEvent.click(await botao('Fechar sem salvar'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Perfil' })).toBeVisible()
  })
})

it('as medalhas trocam de ano', async () => {
  relogio('2027-01-05T10:00:00')
  const h = await criar('Alongar', '2026-12-01')
  for (let i = 0; i < 22; i++) await somar(h, somarDias('2026-12-01', i), 1)
  await gravarConfig('celebradoEm', '2027-01-05')
  abrir('perfil/medalhas')
  expect(await screen.findByText('0 de 12 medalhas')).toBeVisible()
  await userEvent.selectOptions(screen.getByLabelText('Ano'), '2026')
  expect(await screen.findByText('1 de 12 medalhas')).toBeVisible()
  expect(screen.getByText('22 dias')).toBeVisible()
})

describe('vínculos das conquistas', () => {
  const cartao = (nome: string) => within(screen.getByRole('heading', { name: nome }).closest('article')!)
  it('aceita mais de um hábito, sem contar o dia duas vezes, e permite trocar', async () => {
    const [a, b] = [await criar('Nadar', '2026-12-20'), await criar('Alongar', '2026-12-20')]
    for (let i = 0; i < 5; i++) { await somar(a, somarDias('2026-12-20', i), 1); await somar(b, somarDias('2026-12-21', i), 1) }
    abrir('perfil/conquistas')
    await userEvent.click(await botao('Escolher hábitos de Fôlego'))
    await userEvent.click(screen.getByLabelText('Nadar')); await userEvent.click(screen.getByLabelText('Alongar'))
    await userEvent.click(await botao('Salvar escolha'))
    await waitFor(() => expect(cartao('Fôlego').getByText('6 / 10 dias')).toBeVisible())
    expect(cartao('Fôlego').getByText('Nível 1 de 3')).toBeVisible()
    await waitFor(async () => expect(await db.conquistas.get('movimento-5')).toBeTruthy())

    await userEvent.click(await botao('Trocar hábitos de Fôlego'))
    expect(screen.getByLabelText('Nadar')).toBeChecked()
    await userEvent.click(screen.getByLabelText('Nadar')); await userEvent.click(screen.getByLabelText('Alongar'))
    await userEvent.click(await botao('Salvar escolha'))
    expect(await botao('Escolher hábitos de Fôlego')).toBeVisible()
    expect(cartao('Fôlego').getByText('Nível 1 de 3')).toBeVisible()
    expect(await lerConfig('vinculos')).toEqual({ movimento: [] })
  })
  it('o copo que faz parte do total aparece dentro dele, não como opção', async () => {
    const q = { tipo: 'quantidade' as const, unidade: 'ml' }
    const total = await criar('Total de chá', '2026-12-20', { ...q, meta: 2000, metaMinima: 1000 })
    const copo = await criar('Copo da manhã', '2026-12-20', { ...q, meta: 500, metaMinima: 500, incluidoEm: total })
    await somar(copo, '2026-12-21', 500); await somar(total, '2026-12-21', 500)
    await somar(copo, '2026-12-22', 500)
    abrir('perfil/conquistas')
    await userEvent.click(await botao('Escolher hábitos de Fonte'))
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    await userEvent.click(screen.getByRole('checkbox', { name: /Total de chá.*Já soma: Copo da manhã/ }))
    await userEvent.click(await botao('Salvar escolha'))
    await waitFor(() => expect(cartao('Fonte').getByText('1 / 10 dias')).toBeVisible())
  })
})
