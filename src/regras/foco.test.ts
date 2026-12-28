import { decorridoMs, minutosDe, precisaConfirmar, relogio } from './foco'

const MIN = 60_000
const t = (x = {}) => ({ id: 'atual' as const, inicio: 1000, pausasMs: 0, ...x })

it('conta pelo horário de início, mesmo com o app fechado', () => {
  expect(minutosDe(t(), 1000 + 25 * MIN)).toBe(25)
  expect(minutosDe(t(), 1000 + 25 * MIN - 1)).toBe(24)
})
it('desconta as pausas e para enquanto está pausado', () => {
  expect(minutosDe(t({ pausasMs: 5 * MIN }), 1000 + 25 * MIN)).toBe(20)
  expect(minutosDe(t({ pausadoEm: 1000 + 10 * MIN }), 1000 + 99 * MIN)).toBe(10)
})
it('nunca fica negativo se o relógio voltar', () => {
  expect(decorridoMs(t(), 0)).toBe(0)
})
it('pede confirmação acima de 4 horas', () => {
  expect(precisaConfirmar(t(), 1000 + 240 * MIN)).toBe(false)
  expect(precisaConfirmar(t(), 1001 + 240 * MIN)).toBe(true)
})
it('escreve o tempo', () => {
  expect(relogio(65_000)).toBe('01:05')
  expect(relogio(3_725_000)).toBe('1:02:05')
})
