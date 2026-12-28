import { cenario } from '../testes/fabricas'
import { calcularJogo } from './jogo'
import { marcos } from './trilha'

const de = (letras: string) => marcos(calcularJogo(cenario(letras), '2026-12-27'))

it('a cada 7 passos conclui um marco', () => {
  const m = de('M'.repeat(9))
  expect(m.map((x) => x.estado)).toEqual(['concluido', 'atual', 'futuro'])
  expect(m[0].concluidoEm).toBe('2026-12-24')
  expect(m[1].passos.map((p) => p.tipo)).toEqual(['meta', 'meta', 'futuro', 'futuro', 'futuro', 'futuro', 'futuro'])
})
it('marca os dias de volta com uma pedra própria', () => {
  expect(de('MFVM')[0].passos.slice(0, 4).map((p) => p.tipo)).toEqual(['meta', 'volta', 'meta', 'futuro'])
})
it('começa com o primeiro marco vazio, e falhas não tiram passos', () => {
  expect(de('V').map((x) => x.estado)).toEqual(['atual', 'futuro'])
  expect(de('MMFFFFF')[0].passos.filter((p) => p.tipo !== 'futuro')).toHaveLength(2)
})
it('os nomes se repetem com numeração', () => {
  const nomes = de('M'.repeat(77)).map((x) => x.nome)
  expect(nomes[10]).toBe(`${nomes[0]} II`)
  expect(new Set(nomes).size).toBe(nomes.length)
})
