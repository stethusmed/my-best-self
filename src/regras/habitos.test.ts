import { baseVazia, comHabito, id, registrar } from '../testes/fabricas'
import { ativosEm, resultado, resultadoNoDia, valorNoDia, versaoEm } from './habitos'

it('mudar a meta não altera os dias anteriores', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Alongar', tipo: 'duracao', criadoEm: '2026-12-01' }, { meta: 20, metaMinima: 5 })
  b.versoes.push({ id: id(), habitoId: 'Alongar', desde: '2026-12-10', meta: 10, metaMinima: 5, frequencia: 'diaria', estado: 'ativo' })
  expect(resultado(10, versaoEm(b, 'Alongar', '2026-12-09')!)).toBe('minima')
  expect(resultado(10, versaoEm(b, 'Alongar', '2026-12-10')!)).toBe('completa')
  expect(versaoEm(b, 'Alongar', '2026-11-30')).toBeUndefined()
})

it('um hábito incluído conta também no total, uma vez só', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Total', tipo: 'quantidade' }, { meta: 2000, metaMinima: 1000 })
  comHabito(b, { nome: 'Copo', tipo: 'quantidade', incluidoEm: 'Total' }, { meta: 300, metaMinima: 100 })
  registrar(b, 'Copo', '2026-12-01', 300)
  expect(valorNoDia(b, 'Copo', '2026-12-01')).toBe(300)
  expect(valorNoDia(b, 'Total', '2026-12-01')).toBe(300)
  expect(valorNoDia(b, 'Total', '2026-12-02')).toBe(0)
})
it('registrar no total não altera o hábito incluído', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Total', tipo: 'quantidade' })
  comHabito(b, { nome: 'Copo', tipo: 'quantidade', incluidoEm: 'Total' })
  registrar(b, 'Total', '2026-12-01', 500)
  registrar(b, 'Total', '2026-12-01', 250)
  expect(valorNoDia(b, 'Total', '2026-12-01')).toBe(750)
  expect(valorNoDia(b, 'Copo', '2026-12-01')).toBe(0)
})

it('classifica o resultado', () => {
  const v = (meta: number, metaMinima: number) => ({ meta, metaMinima }) as never
  expect(resultado(4, v(20, 5))).toBe('nada')
  expect(resultado(5, v(20, 5))).toBe('minima')
  expect(resultado(20, v(20, 5))).toBe('completa')
  expect(resultado(1, v(1, 1))).toBe('completa')
  expect(resultado(0, v(1, 1))).toBe('nada')
})

it('pausar hoje não apaga o hábito de ontem', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Desenhar', criadoEm: '2026-12-05' })
  comHabito(b, { nome: 'Nadar', criadoEm: '2026-12-05' }, { frequencia: 'semanal', vezesPorSemana: 3 })
  b.versoes.push({ ...b.versoes[0], id: id(), desde: '2026-12-10', estado: 'pausado' })
  const nomes = (d: string, f?: 'diaria' | 'semanal') => ativosEm(b, d, f).map((h) => h.nome)
  expect(nomes('2026-12-10')).toEqual(['Nadar'])
  expect(nomes('2026-12-09')).toEqual(['Desenhar', 'Nadar'])
  expect(nomes('2026-12-09', 'diaria')).toEqual(['Desenhar'])
  expect(nomes('2026-12-04')).toEqual([])
})
it('somas com casas decimais alcançam a meta', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Chá', tipo: 'quantidade' }, { meta: 0.8, metaMinima: 0.5 })
  registrar(b, 'Chá', '2026-12-27', 0.7); registrar(b, 'Chá', '2026-12-27', 0.1)
  expect(resultadoNoDia(b, 'Chá', '2026-12-27')).toBe('completa')
})
