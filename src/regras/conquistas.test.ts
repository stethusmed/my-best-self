import { cenario, registrar } from '../testes/fabricas'
import type { Base } from '../tipos'
import { CONQUISTAS, conquistasNovas } from './conquistas'
import { calcularJogo } from './jogo'

const HOJE = '2026-12-27'
const novas = (base: Base, extra = {}) => conquistasNovas({ jogo: calcularJogo(base, HOJE), base, hoje: HOJE, revisoes: 0, minutosFoco: 0, livrosLidos: 0, ganhas: [], ...extra })

it('reconhece registro, meta, ofensiva e volta', () => {
  expect(novas(cenario('MMMFV'))).toEqual(['primeiro-registro', 'primeira-meta', 'ofensiva-3', 'volta-1'])
})
it('não repete as que já foram ganhas', () => {
  expect(novas(cenario('MMM'), { ganhas: ['primeiro-registro', 'primeira-meta'] })).toEqual(['ofensiva-3'])
})
it('a ofensiva usa o recorde, então recomeçar não apaga', () => {
  expect(novas(cenario('MMMFFFFFF'))).toContain('ofensiva-3')
})
it('voltar depois de 3 dias sem registro tem conquista própria', () => {
  expect(novas(cenario('MMFFFV'))).toContain('volta-longa')
  expect(novas(cenario('MMFFV'))).not.toContain('volta-longa')
})
it('reconhece um dia com todos os hábitos', () => {
  const b = cenario('M')
  expect(novas(b)).not.toContain('dia-completo')
  const c = cenario('M')
  c.habitos.slice(7).forEach((h) => registrar(c, h.id, '2026-12-26'))
  expect(novas(c)).toContain('dia-completo')
})
it('reconhece desafios, revisões, foco, livros e níveis', () => {
  const b = cenario('M'.repeat(20))
  b.desafios.push({ id: 'd', semana: '2026-12-21', habitoId: 'H0', alvo: 3 })
  expect(novas(b, { revisoes: 4, minutosFoco: 1000, livrosLidos: 1 })).toEqual(expect.arrayContaining(['desafio-1', 'revisao-1', 'revisao-4', 'foco-1000', 'livro-1', 'nivel-5']))
  expect(novas(b, { minutosFoco: 999 })).not.toContain('foco-1000')
})
it('toda conquista tem nome e descrição', () => {
  expect(CONQUISTAS).toHaveLength(23)
  expect(new Set(CONQUISTAS.map((c) => c.id)).size).toBe(23)
  for (const c of CONQUISTAS) expect(c.nome && c.descricao).toBeTruthy()
})
