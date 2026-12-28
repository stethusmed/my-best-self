import { baseVazia, cenario, comHabito, registrar } from '../testes/fabricas'
import { calcularJogo } from './jogo'
import { mesCompleto, serieBemEstar, xpPorSemana } from './series'

it('soma o XP por semana, com zero na semana parada', () => {
  // Terça 08/12 a sábado 26/12; a semana de 14 a 20 fica sem registros.
  const j = calcularJogo(cenario('MMMMMM' + 'FFFFFFF' + 'MMMMMM'), '2026-12-27')
  expect(xpPorSemana(j)).toEqual([{ semana: '2026-12-07', xp: 420 }, { semana: '2026-12-14', xp: 0 }, { semana: '2026-12-21', xp: 420 }])
})
it('dias sem dados viram lacuna, não zero', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Sono', tipo: 'sono' }, { meta: 420, metaMinima: 360 })
  registrar(b, 'Sono', '2026-12-25', 450)
  expect(serieBemEstar(b, [{ dia: '2026-12-26', humor: 4 }], '2026-12-25', '2026-12-27')).toEqual([
    { dia: '2026-12-25', sonoMin: 450 }, { dia: '2026-12-26', humor: 4 }, { dia: '2026-12-27' },
  ])
})
it('monta o mês com a segunda na primeira coluna', () => {
  const m = mesCompleto('2026-12-27')
  expect(m[0]).toBeNull()
  expect(m[1]).toBe('2026-12-01')
  expect(m.at(-1)).toBe('2026-12-31')
  expect(mesCompleto('2027-02-10')).toHaveLength(28)
})
