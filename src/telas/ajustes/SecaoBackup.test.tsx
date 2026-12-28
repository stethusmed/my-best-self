import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { montarBackup } from '../../dados/backup'
import { db, lerConfig } from '../../dados/banco'
import { compartilharArquivo } from '../../dados/compartilhar'
import { criar, limparBanco, relogio, renderizar } from '../../testes/tela'
import { TelaHoje } from '../hoje/TelaHoje'
import { SecaoBackup } from './SecaoBackup'

vi.mock('../../dados/compartilhar', () => ({ compartilharArquivo: vi.fn() }))
const envio = vi.mocked(compartilharArquivo)
const botao = (name: string) => screen.findByRole('button', { name })
const pronto = async () => { const b = await botao('Fazer backup agora'); await waitFor(() => expect(b).toBeEnabled()); return b }

beforeEach(async () => { await limparBanco(); relogio('2026-12-27T10:00:00') })
afterEach(() => vi.useRealTimers())

it('só marca o backup quando o compartilhamento termina', async () => {
  renderizar(<SecaoBackup />)
  envio.mockResolvedValue('cancelado')
  await userEvent.click(await pronto())
  expect(await lerConfig('ultimoBackup')).toBeUndefined()
  envio.mockResolvedValue('compartilhado')
  await userEvent.click(await pronto())
  await waitFor(async () => expect(await lerConfig('ultimoBackup')).toBe(Date.now()))
  expect(envio.mock.lastCall![0]).toBe('my-best-self-2026-12-27.json')
})
it('ao baixar, pergunta antes de marcar', async () => {
  renderizar(<SecaoBackup />)
  envio.mockResolvedValue('baixado')
  await userEvent.click(await pronto())
  expect(await screen.findByText('Conseguiu salvar o arquivo?')).toBeVisible()
  expect(await lerConfig('ultimoBackup')).toBeUndefined()
  await userEvent.click(await botao('Sim, salvei'))
  await waitFor(async () => expect(await lerConfig('ultimoBackup')).toBe(Date.now()))
})
it('se nada funciona, mostra o texto para copiar', async () => {
  renderizar(<SecaoBackup />)
  envio.mockResolvedValue('falhou')
  await userEvent.click(await pronto())
  expect(((await screen.findByLabelText('Texto do backup')) as HTMLTextAreaElement).value).toContain('"app":"my-best-self"')
  expect(await lerConfig('ultimoBackup')).toBeUndefined()
})
it('compara os dados antes de substituir e permite voltar atrás', async () => {
  const vazio = await montarBackup(new Date())
  await criar('Alongar', '2026-12-27')
  renderizar(<SecaoBackup />)
  await userEvent.upload(await screen.findByLabelText('Restaurar um backup'), new File([vazio], 'b.json'))
  expect(await screen.findByText('1 hábito, 0 registros')).toBeVisible()
  expect(screen.getByText('0 hábitos, 0 registros')).toBeVisible()
  expect(await db.habitos.count()).toBe(1)
  await userEvent.click(await botao('Substituir tudo'))
  await waitFor(async () => expect(await db.habitos.count()).toBe(0))
  await userEvent.click(await botao('Desfazer a última restauração'))
  await userEvent.click(await botao('Substituir tudo'))
  await waitFor(async () => expect(await db.habitos.count()).toBe(1))
})

describe('aviso semanal na tela Hoje', () => {
  const AVISO = /Seu último backup|ainda não fez backup/
  it('aparece 7 dias depois do primeiro uso e pode ser adiado por um dia', async () => {
    await criar('Alongar', '2026-12-20')
    renderizar(<TelaHoje />)
    await userEvent.click(await botao('Ver meu plano de hoje'))
    await userEvent.click(await botao('ver todos os hábitos'))
    expect(await screen.findByText(AVISO)).toBeVisible()
    await userEvent.click(await botao('Lembrar amanhã'))
    await waitFor(() => expect(screen.queryByText(AVISO)).toBeNull())
    expect(await lerConfig('backupAdiadoAte')).toBe('2026-12-28')
  })
  it.each([[6, false], [7, true]])('último backup há %i dias: %s', async (dias, aparece) => {
    await criar('Alongar', '2026-12-27')
    await db.config.put({ chave: 'ultimoBackup', valor: new Date(2026, 11, 27 - dias, 22).getTime() })
    renderizar(<TelaHoje />)
    await screen.findByText('0 de 1 para a meta')
    await new Promise((r) => setTimeout(r, 50))
    expect(Boolean(screen.queryByText(AVISO))).toBe(aparece)
  })
})
