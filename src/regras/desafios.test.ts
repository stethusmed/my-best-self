import { baseVazia, comHabito, registrar } from '../testes/fabricas'
import { gerarDesafios } from './desafios'
import { intervalo, somarDias } from './datas'

const SEGUNDA = '2026-12-21'
const com = (nome: string, feitos: number, v = {}, h = {}) => {
  const b = baseVazia()
  comHabito(b, { nome, criadoEm: '2026-11-30', ...h }, v)
  intervalo('2026-12-14', somarDias('2026-12-14', feitos - 1)).forEach((d) => registrar(b, nome, d))
  return b
}

it.each([[2, 3], [0, 2], [7, 7]])('com %i dias na semana passada, o alvo é %i', (feitos, alvo) => {
  expect(gerarDesafios(com('Desenhar', feitos), SEGUNDA)).toEqual([{ habitoId: 'Desenhar', alvo }])
})
it('no semanal, o alvo vai até a meta', () => {
  const v = { frequencia: 'semanal' as const, vezesPorSemana: 3 }
  expect(gerarDesafios(com('Nadar', 2, v), SEGUNDA)[0].alvo).toBe(3)
  expect(gerarDesafios(com('Nadar', 3, v), SEGUNDA)[0].alvo).toBe(3)
})
it('escolhe os 3 menos constantes, sem repetir', () => {
  const b = baseVazia()
  ;['A', 'B', 'C', 'D', 'E'].forEach((nome, i) => {
    comHabito(b, { nome, criadoEm: '2026-11-30' })
    intervalo('2026-12-01', somarDias('2026-12-01', i)).forEach((d) => registrar(b, nome, d))
  })
  expect(gerarDesafios(b, SEGUNDA).map((d) => d.habitoId)).toEqual(['A', 'B', 'C'])
})
it('completa com os de menor esforço quando falta histórico', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Antigo', criadoEm: '2026-11-30' })
  comHabito(b, { nome: 'Longo', tipo: 'duracao', criadoEm: '2026-12-20' }, { meta: 60, metaMinima: 30 })
  comHabito(b, { nome: 'Curto', tipo: 'duracao', criadoEm: '2026-12-20' }, { meta: 60, metaMinima: 5 })
  comHabito(b, { nome: 'Nadar', criadoEm: '2026-12-20' }, { frequencia: 'semanal', vezesPorSemana: 3 })
  expect(gerarDesafios(b, SEGUNDA)).toEqual([{ habitoId: 'Antigo', alvo: 2 }, { habitoId: 'Curto', alvo: 3 }, { habitoId: 'Longo', alvo: 3 }])
})
it('o alvo nunca passa dos dias que restam', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Curto', criadoEm: '2026-12-26' })
  expect(gerarDesafios(b, '2026-12-26')[0].alvo).toBe(2)
  expect(gerarDesafios(com('Desenhar', 6), '2026-12-27')[0].alvo).toBe(1)
})
