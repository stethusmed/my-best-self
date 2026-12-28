import { formatarValor, lerValor, periodoAtual, somasRapidas } from './valor'

it('lê números como o teclado brasileiro escreve', () => {
  expect(lerValor('7,5')).toBe(7.5)
  expect(lerValor('7.5')).toBe(7.5)
  expect(lerValor(' 10 ')).toBe(10)
  for (const t of ['', 'abc', '0', '-3', '1,2,3', '1e9', '10 min']) expect(lerValor(t), t).toBeNull()
})
it('escolhe o período pela hora', () => {
  expect([0, 11, 12, 17, 18, 23].map(periodoAtual)).toEqual(['manhã', 'manhã', 'tarde', 'tarde', 'noite', 'noite'])
})
it('oferece somas rápidas que cabem na meta', () => {
  expect(somasRapidas('quantidade', 'ml', 2000)).toEqual([200, 500])
  expect(somasRapidas('quantidade', 'ml', 300)).toEqual([200])
  expect(somasRapidas('duracao', 'min', 20)).toEqual([5, 15])
  expect(somasRapidas('quantidade', 'esboços', 3)).toEqual([1])
  expect(somasRapidas('check', undefined, 1)).toEqual([])
})
it('escreve valores em português', () => {
  expect(formatarValor({ tipo: 'duracao', unidade: 'min' }, 90)).toBe('90 min')
  expect(formatarValor({ tipo: 'sono' }, 450)).toBe('7h30')
  expect(formatarValor({ tipo: 'sono' }, 420)).toBe('7h')
  expect(formatarValor({ tipo: 'quantidade', unidade: 'ml' }, 1500)).toBe('1.500 ml')
  expect(formatarValor({ tipo: 'quantidade', unidade: 'xícaras' }, 2.5)).toBe('2,5 xícaras')
})
