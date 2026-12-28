import { diaLocal, diaValido, diasEntre, duracaoSono, inicioSemana, intervalo, somarDias } from './datas'

it('usa o dia local, não o de UTC', () => {
  expect(new Date(2026, 11, 27, 23, 30).toISOString().slice(0, 10)).toBe('2026-12-28')
  expect(diaLocal(new Date(2026, 11, 27, 23, 30))).toBe('2026-12-27')
})
it('soma dias na virada de mês, de ano e em ano bissexto', () => {
  expect(somarDias('2026-12-31', 1)).toBe('2027-01-01')
  expect(somarDias('2028-02-28', 1)).toBe('2028-02-29')
  expect(somarDias('2026-03-01', -1)).toBe('2026-02-28')
})
it('a semana vai de segunda a domingo', () => {
  expect(inicioSemana('2026-12-27')).toBe('2026-12-21')
  expect(inicioSemana('2026-12-28')).toBe('2026-12-28')
  expect(inicioSemana('2027-01-01')).toBe('2026-12-28')
})
it('conta e lista dias', () => {
  expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3)
  expect(intervalo('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01'])
  expect(intervalo('2026-12-30', '2026-12-29')).toEqual([])
})
it('valida datas', () => {
  expect(diaValido('2026-02-28')).toBe(true)
  for (const d of ['2026-02-30', '2026-13-01', '26-01-01', '', '2026-1-1']) expect(diaValido(d)).toBe(false)
})
it('calcula o sono, inclusive depois da meia-noite', () => {
  expect(duracaoSono('23:30', '06:30')).toBe(420)
  expect(duracaoSono('00:30', '07:00')).toBe(390)
  expect(duracaoSono('07:00', '07:00')).toBeNull()
})
