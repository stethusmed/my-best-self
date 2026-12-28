import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { montarBackup } from '../../dados/backup'
import { db } from '../../dados/banco'
import { criar, limparBanco } from '../../testes/tela'

const nav = navigator as unknown as Record<string, unknown>
const persist = vi.fn(async () => true)
const comoIphone = () => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)')
const enviar = (rotulo: string, texto: string) => userEvent.upload(screen.getByLabelText(rotulo), new File([texto], 'x.json', { type: 'application/json' }))

const cha = { nome: 'Total de chá', situacao: 'novo', tipo: 'quantidade', periodo: 'dia todo', frequencia: 'diaria', meta: 900, metaMinima: 300, unidade: 'ml' }
const HABITOS = JSON.stringify({ versao: 1, habitos: [cha, { ...cha, nome: 'Copo da manhã', meta: 300, metaMinima: 100 }] })

beforeEach(async () => {
  await limparBanco()
  location.hash = ''
  persist.mockClear()
  Object.defineProperty(navigator, 'storage', { configurable: true, value: { persist } })
})
afterEach(() => { delete nav.standalone; vi.restoreAllMocks() })

describe('no iPhone, fora do app instalado', () => {
  it('ensina a instalar antes de qualquer registro', async () => {
    comoIphone()
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Coloque o app na Tela de Início' })).toBeVisible()
    expect(screen.getByText(/Abrir como App da Web/)).toBeVisible()
    expect(document.querySelector('input[type=file]')).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
  })
  it('"usar mesmo assim" avisa que os dados são separados', async () => {
    comoIphone()
    render(<App />)
    await userEvent.click(await screen.findByRole('button', { name: 'Usar mesmo assim' }))
    expect(await screen.findByText(/não vão para o app instalado/)).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Entendi, continuar aqui' }))
    expect(await screen.findByRole('heading', { name: 'Como você quer começar?' })).toBeVisible()
  })
})

describe('primeira abertura instalado', () => {
  beforeEach(() => { comoIphone(); nav.standalone = true })

  it('oferece três caminhos e pede armazenamento persistente', async () => {
    render(<App />)
    expect(await screen.findByLabelText('Importar meus hábitos')).toBeInTheDocument()
    expect(screen.getByLabelText('Restaurar um backup')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar do zero' })).toBeVisible()
    expect(persist).toHaveBeenCalledOnce()
  })
  it.each([['Sim', true], ['Não', false]])('pergunta sobre hábitos incluídos: %s', async (resposta, ligado) => {
    render(<App />)
    await screen.findByLabelText('Importar meus hábitos')
    await enviar('Importar meus hábitos', HABITOS)
    expect(await screen.findByText('Copo da manhã faz parte de Total de chá?')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: resposta }))
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar 2 hábitos' }))
    expect(await screen.findByRole('heading', { name: 'Hoje' })).toBeVisible()
    const copo = (await db.habitos.toArray()).find((h) => h.nome === 'Copo da manhã')!
    expect(Boolean(copo.incluidoEm)).toBe(ligado)
  })
  it('explica um arquivo inválido', async () => {
    render(<App />)
    await screen.findByLabelText('Importar meus hábitos')
    await enviar('Importar meus hábitos', 'oi')
    expect(await screen.findByText('O arquivo não é um JSON válido.')).toBeVisible()
  })
  it('restaura um backup depois de confirmar', async () => {
    await criar('Alongar', '2026-12-20')
    const texto = await montarBackup(new Date())
    await limparBanco()
    render(<App />)
    await screen.findByLabelText('Restaurar um backup')
    await enviar('Restaurar um backup', texto)
    await userEvent.click(await screen.findByRole('button', { name: 'Substituir tudo' }))
    await waitFor(async () => expect((await db.habitos.toArray())[0].nome).toBe('Alongar'))
  })
})
