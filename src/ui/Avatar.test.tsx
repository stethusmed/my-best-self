import { renderToStaticMarkup } from 'react-dom/server'
import { AVATAR_PADRAO, OPCOES, type Campo } from '../regras/avatar'
import { Avatar } from './Avatar'

const desenhar = (mudar: Partial<Record<Campo, string>>) => renderToStaticMarkup(<Avatar avatar={{ ...AVATAR_PADRAO, oculos: 'redondos', chapeu: 'faixa', ...mudar }} />)

it.each(Object.keys(OPCOES) as Campo[])('cada opção de %s tem um desenho próprio', (campo) => {
  const desenhos = OPCOES[campo].map((o) => desenhar({ [campo]: o.id }))
  expect(new Set(desenhos).size).toBe(desenhos.length)
  for (const d of desenhos) expect(d).not.toContain('undefined')
})
it('dois avatares na mesma tela não dividem os recortes', () => {
  const html = renderToStaticMarkup(<><Avatar avatar={AVATAR_PADRAO} /><Avatar avatar={{ ...AVATAR_PADRAO, corpo: 'amplo' }} /></>)
  const ids = [...html.matchAll(/clipPath id="([^"]+)"/g)].map((m) => m[1])
  expect(new Set(ids).size).toBe(6)
})
