import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { criar, limparBanco } from './testes/tela'
import { Lumi, type HumorLumi } from './ui/Lumi'

beforeEach(async () => { location.hash = ''; await limparBanco(); await criar('Alongar', '2026-12-27') })

it('troca de aba pela navegação', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('link', { name: 'Trilha' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Trilha' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Trilha' })).toHaveAttribute('aria-current', 'page')
})

it.each<[HumorLumi, string]>([
  ['neutro', 'Lumi'], ['feliz', 'Lumi feliz'], ['comemorando', 'Lumi comemorando'],
  ['descansando', 'Lumi descansando'], ['acolhendo', 'Lumi dando as boas-vindas'],
])('Lumi %s tem nome acessível', (humor, nome) => {
  render(<Lumi humor={humor} />)
  expect(screen.getByRole('img', { name: nome })).toBeInTheDocument()
})
