import { baseVazia, comHabito, registrar } from '../testes/fabricas'
import { constancia, porDiaDaSemana, sugestoesDeAjuste } from './constancia'
import { intervalo, somarDias } from './datas'

it('mede dias cumpridos sobre dias ativos', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Desenhar', criadoEm: '2026-12-03' })
  registrar(b, 'Desenhar', '2026-12-04')
  expect(constancia(b, 'Desenhar', '2026-12-01', '2026-12-06')).toBe(0.25)
  expect(constancia(b, 'Desenhar', '2026-11-01', '2026-11-30')).toBeNull()
})
it('no semanal, mede sessões sobre a meta, até 100%', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Nadar', criadoEm: '2026-12-07' }, { frequencia: 'semanal', vezesPorSemana: 2 })
  for (const d of ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-14']) registrar(b, 'Nadar', d)
  expect(constancia(b, 'Nadar', '2026-12-07', '2026-12-13')).toBeCloseTo(1)
  expect(constancia(b, 'Nadar', '2026-12-07', '2026-12-20')).toBeCloseTo(0.75)
})
it('separa a constância por dia da semana, começando na segunda', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'A', criadoEm: '2026-12-21' })
  comHabito(b, { nome: 'B', criadoEm: '2026-12-21' })
  registrar(b, 'A', '2026-12-21')
  registrar(b, 'A', '2026-12-22')
  registrar(b, 'B', '2026-12-22')
  expect(porDiaDaSemana(b, '2026-12-21', '2026-12-23')).toEqual([0.5, 1, 0, null, null, null, null])
})

describe('sugestão de ajuste', () => {
  const HOJE = '2026-12-23' // semanas completas: 07 a 13 e 14 a 20
  const com = (feitos1: number, feitos2: number, extra = {}, h = {}) => {
    const b = baseVazia()
    comHabito(b, { nome: 'X', criadoEm: '2026-12-01', ...h }, extra)
    intervalo('2026-12-07', somarDias('2026-12-07', feitos1 - 1)).forEach((d) => registrar(b, 'X', d))
    intervalo('2026-12-14', somarDias('2026-12-14', feitos2 - 1)).forEach((d) => registrar(b, 'X', d))
    return sugestoesDeAjuste(b, HOJE)
  }
  it('sugere só depois de duas semanas abaixo de 40%', () => {
    expect(com(2, 2)).toEqual([{ habitoId: 'X', tipo: 'semanal' }])
    expect(com(3, 2)).toEqual([])
    expect(com(2, 3)).toEqual([])
  })
  it('não conta semana parcial', () => {
    expect(com(0, 0, {}, { criadoEm: '2026-12-08' })).toEqual([])
  })
  it('sugere reduzir quando há meta para reduzir', () => {
    expect(com(0, 0, { meta: 20, metaMinima: 5 }, { tipo: 'duracao' })).toEqual([{ habitoId: 'X', tipo: 'reduzir' }])
    expect(com(1, 1, { frequencia: 'semanal', vezesPorSemana: 3 })).toEqual([{ habitoId: 'X', tipo: 'reduzir' }])
  })
})
