import { AVATAR_PADRAO, avatarValido, CATEGORIAS, nomeValido, OPCOES, type Campo } from './avatar'

const CAMPOS = Object.keys(OPCOES) as Campo[]

it('o padrão existe, e nenhum campo repete opção', () => {
  expect(avatarValido(AVATAR_PADRAO)).toEqual(AVATAR_PADRAO)
  for (const c of CAMPOS) {
    expect(OPCOES[c].some((o) => o.id === AVATAR_PADRAO[c]), c).toBe(true)
    expect(new Set(OPCOES[c].map((o) => o.id)).size).toBe(OPCOES[c].length)
    expect(new Set(OPCOES[c].map((o) => o.nome)).size).toBe(OPCOES[c].length)
  }
})
it('todo campo pode ser editado em alguma aba', () => {
  expect(new Set(CATEGORIAS.flatMap((c) => c.grupos.map(([g]) => g)))).toEqual(new Set(CAMPOS))
})
it('aceita um avatar incompleto ou com peça desconhecida', () => {
  expect(avatarValido({ pele: 'ebano', cabelo: 'moicano', chapeu: 7 })).toEqual({ ...AVATAR_PADRAO, pele: 'ebano' })
  for (const v of [undefined, null, 'x', 3, []]) expect(avatarValido(v)).toBeNull()
})
it('o nome é opcional e tem tamanho limitado', () => {
  expect(nomeValido('  Alguém ')).toBe('Alguém')
  expect(nomeValido(undefined)).toBe('')
  expect(nomeValido('a'.repeat(99))).toHaveLength(40)
})
