import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { renderizar } from '../../testes/tela'
import { SecaoWidget } from './SecaoWidget'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('avisa se não carregar e depois copia o script inteiro', async () => {
  const script = readFileSync('public/MyBestSelf.js', 'utf8')
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('sem rede')).mockResolvedValueOnce(new Response(script)))
  const user = userEvent.setup()
  const copiar = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValueOnce()
  renderizar(<SecaoWidget />)
  await user.click(screen.getByRole('button', { name: 'Mostrar script do widget' }))
  expect(await screen.findByRole('alert')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Mostrar script do widget' }))
  await user.click(await screen.findByRole('button', { name: 'Copiar script' }))
  expect(copiar).toHaveBeenCalledWith(script)
})
