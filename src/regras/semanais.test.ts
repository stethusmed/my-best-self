import { baseVazia, comHabito, registrar } from '../testes/fabricas'
import { situacaoSemanal } from './semanais'

const nadar = (dias: string[], criadoEm = '2026-12-07') => {
  const b = baseVazia()
  comHabito(b, { nome: 'Nadar', criadoEm }, { frequencia: 'semanal', vezesPorSemana: 3 })
  dias.forEach((d) => registrar(b, 'Nadar', d))
  return b
}
// Semanas: 07 a 13, 14 a 20, 21 a 27, 28/12 a 03/01.
const CUMPRIDA = ['2026-12-07', '2026-12-08', '2026-12-09']

it('só exige hoje quando os dias restantes acabam', () => {
  const b = nadar([])
  expect(situacaoSemanal(b, 'Nadar', '2026-12-10')).toMatchObject({ exigeHoje: false, aindaPossivel: 3 })
  expect(situacaoSemanal(b, 'Nadar', '2026-12-11')).toMatchObject({ exigeHoje: true, aindaPossivel: 3 })
  expect(situacaoSemanal(b, 'Nadar', '2026-12-12')).toMatchObject({ exigeHoje: true, aindaPossivel: 2 })
})
it('não exige mais nada no dia em que já foi feito', () => {
  expect(situacaoSemanal(nadar(['2026-12-11']), 'Nadar', '2026-12-11')).toMatchObject({ sessoes: 1, exigeHoje: false, aindaPossivel: 3 })
})
it('duas sessões no mesmo dia contam uma', () => {
  expect(situacaoSemanal(nadar(['2026-12-08', '2026-12-08']), 'Nadar', '2026-12-09').sessoes).toBe(1)
})
it('uma semana perdida pausa, e a seguinte continua', () => {
  const b = nadar([...CUMPRIDA, '2026-12-21', '2026-12-22', '2026-12-23'])
  expect(situacaoSemanal(b, 'Nadar', '2026-12-21')).toMatchObject({ ofensiva: 1, pausada: true })
  expect(situacaoSemanal(b, 'Nadar', '2026-12-28')).toMatchObject({ ofensiva: 2, pausada: false })
})
it('duas semanas perdidas seguidas recomeçam', () => {
  expect(situacaoSemanal(nadar(CUMPRIDA), 'Nadar', '2026-12-28')).toMatchObject({ ofensiva: 0, pausada: false })
})
it('a semana em que foi criado não quebra a ofensiva, mas pode somar', () => {
  expect(situacaoSemanal(nadar(['2026-12-14', '2026-12-15', '2026-12-16'], '2026-12-10'), 'Nadar', '2026-12-21').ofensiva).toBe(1)
  expect(situacaoSemanal(nadar(['2026-12-10', '2026-12-11', '2026-12-12'], '2026-12-10'), 'Nadar', '2026-12-14').ofensiva).toBe(1)
})
