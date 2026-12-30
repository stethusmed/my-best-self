import { baseVazia, cenario, comHabito, registrar } from '../testes/fabricas'
import { somarDias } from './datas'
import { calcularJogo } from './jogo'
import { DIAS_DA_MEDALHA, estagio, habitosConcluidos, medalhasDoAno, recordes } from './perfil'

const HOJE = '2026-12-27' // domingo
const de = (letras: string, hoje = HOJE) => { const base = cenario(letras, hoje); return { base, jogo: calcularJogo(base, hoje) } }

it('sem registros não inventa recorde', () => {
  const { base, jogo } = de('')
  expect(recordes(base, jogo)).toEqual({})
  expect(habitosConcluidos(base, jogo)).toBe(0)
  const vazia = baseVazia()
  expect(recordes(vazia, calcularJogo(vazia, HOJE))).toEqual({})
})
it('conta cada hábito uma vez por dia, a partir da mínima, e ignora datas futuras', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Desenhar', tipo: 'duracao', criadoEm: '2026-12-20' }, { meta: 20, metaMinima: 5 })
  registrar(b, 'Desenhar', '2026-12-21', 4)
  registrar(b, 'Desenhar', '2026-12-22', 3); registrar(b, 'Desenhar', '2026-12-22', 3)
  registrar(b, 'Desenhar', '2026-12-23', 20)
  registrar(b, 'Desenhar', '2026-12-28', 20)
  expect(habitosConcluidos(b, calcularJogo(b, HOJE))).toBe(2)
})
it('a maior ofensiva guarda o dia em que foi alcançada', () => {
  const { base, jogo } = de('MMMFFFFFMM')
  expect(recordes(base, jogo).ofensiva).toEqual({ dias: 3, dia: '2026-12-19' })
})
describe('melhor semana', () => {
  it('compara só semanas inteiras já encerradas', () => {
    // 11/12 é sexta: dois dias soltos cheios, semana de 14 a 20 e a semana atual, incompleta.
    const { base, jogo } = de('MMM' + 'MMMMFFF' + 'MMMMMM')
    expect(jogo.dias[0].dia).toBe('2026-12-11')
    expect(recordes(base, jogo).semana).toEqual({ segunda: '2026-12-14', feitos: 28, total: 70 })
  })
  it('vence a de maior constância, e não aparece sem nenhum hábito feito', () => {
    const um = de('MFFFFFF' + 'MMFFFFF' + 'FFFFFF')
    expect(recordes(um.base, um.jogo).semana?.segunda).toBe('2026-12-14')
    const nada = de('FFFFFFF' + 'FFFFFF')
    expect(recordes(nada.base, nada.jogo).semana).toBeUndefined()
  })
  it('no empate de constância, vence a que teve mais hábitos', () => {
    const b = baseVazia()
    for (const nome of ['A', 'B']) comHabito(b, { nome, criadoEm: '2026-12-07' })
    b.versoes.push({ id: 'p', habitoId: 'B', desde: '2026-12-14', meta: 1, metaMinima: 1, frequencia: 'diaria', estado: 'pausado' }, { id: 'q', habitoId: 'B', desde: '2026-12-21', meta: 1, metaMinima: 1, frequencia: 'diaria', estado: 'ativo' })
    for (let i = 0; i < 14; i++) registrar(b, 'A', somarDias('2026-12-07', i))
    for (let i = 0; i < 7; i++) registrar(b, 'B', somarDias('2026-12-07', i))
    expect(recordes(b, calcularJogo(b, HOJE)).semana).toEqual({ segunda: '2026-12-07', feitos: 14, total: 14 })
  })
})
it('o melhor dia usa o XP para desempatar', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Desenhar', tipo: 'duracao', criadoEm: '2026-12-20' }, { meta: 20, metaMinima: 5 })
  registrar(b, 'Desenhar', '2026-12-21', 5)
  registrar(b, 'Desenhar', '2026-12-22', 20)
  registrar(b, 'Desenhar', '2026-12-23', 20)
  expect(recordes(b, calcularJogo(b, HOJE)).dia).toEqual({ dia: '2026-12-22', feitos: 1, xp: 10 })
})
describe('medalhas', () => {
  it('ganha com 20 dias de meta ou volta, e não com 19', () => {
    // Novembro inteiro: 30 dias.
    const com = (n: number) => { const x = de('M'.repeat(n - 1) + 'FV' + 'F'.repeat(29 - n), '2026-12-01'); return medalhasDoAno(x.base, x.jogo, 2026)[10] }
    expect(com(DIAS_DA_MEDALHA)).toEqual({ mes: 10, dias: 20, estado: 'ganha' })
    expect(com(DIAS_DA_MEDALHA - 1)).toEqual({ mes: 10, dias: 19, estado: 'passada' })
  })
  it('separa os meses e os anos', () => {
    const { base, jogo } = de('M'.repeat(35), '2027-01-05') // de 1/12 a 4/1
    const [a, b] = [medalhasDoAno(base, jogo, 2026), medalhasDoAno(base, jogo, 2027)]
    expect(a[11]).toEqual({ mes: 11, dias: 31, estado: 'ganha' })
    expect(a[10].estado).toBe('antes')
    expect(b[0]).toEqual({ mes: 0, dias: 4, estado: 'andamento' })
    expect(b[1].estado).toBe('futura')
  })
})
it('o estágio acompanha o nível', () => {
  expect([1, 3, 4, 7, 8, 13, 20, 50].map(estagio)).toEqual(['Semente', 'Semente', 'Broto', 'Broto', 'Muda', 'Árvore jovem', 'Árvore florida', 'Árvore florida'])
})
