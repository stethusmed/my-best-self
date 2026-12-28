import { baseVazia, cenario, comHabito, registrar } from '../testes/fabricas'
import type { Base } from '../tipos'
import { somarDias } from './datas'
import { calcularJogo, necessarios, nivelPorXp, progressoDesafio, xpDoHabito } from './jogo'

const HOJE = '2026-12-27'
const cumprirHoje = (b: Base, n: number) => b.habitos.slice(0, n).forEach((h) => registrar(b, h.id, HOJE))

it('calcula quantos hábitos fecham a meta', () => {
  expect(necessarios(14, 70)).toBe(10)
  expect(necessarios(10, 70)).toBe(7)
  expect(necessarios(0, 70)).toBe(0)
})

describe('XP e nível', () => {
  it('completa vale 10 e mínima vale 5', () => {
    expect([xpDoHabito('nada'), xpDoHabito('minima'), xpDoHabito('completa')]).toEqual([0, 5, 10])
  })
  it('cada nível custa mais que o anterior', () => {
    expect([99, 100, 250, 2700, 10450].map((x) => nivelPorXp(x).nivel)).toEqual([1, 2, 3, 10, 20])
    expect(nivelPorXp(120)).toEqual({ nivel: 2, xpNoNivel: 20, xpDoNivel: 150 })
  })
  it('soma por hábito, por sessão semanal e por desafio cumprido', () => {
    const b = baseVazia()
    comHabito(b, { nome: 'Alongar', tipo: 'duracao', criadoEm: '2026-12-21' }, { meta: 20, metaMinima: 5 })
    comHabito(b, { nome: 'Nadar', criadoEm: '2026-12-21' }, { frequencia: 'semanal', vezesPorSemana: 3 })
    registrar(b, 'Alongar', '2026-12-21', 8)
    registrar(b, 'Alongar', '2026-12-22', 20)
    registrar(b, 'Nadar', '2026-12-22')
    registrar(b, 'Nadar', '2026-12-24')
    b.desafios.push({ id: 'a', semana: '2026-12-21', habitoId: 'Alongar', alvo: 2 }, { id: 'b', semana: '2026-12-21', habitoId: 'Nadar', alvo: 3 })
    expect(progressoDesafio(b, b.desafios[0], HOJE)).toEqual({ feito: 2, alvo: 2, cumprido: true })
    expect(progressoDesafio(b, b.desafios[1], HOJE)).toEqual({ feito: 2, alvo: 3, cumprido: false })
    expect(calcularJogo(b, HOJE).xpTotal).toBe(5 + 10 + 10 + 10 + 20)
  })
  it('pausar um hábito já feito hoje não tira o XP', () => {
    const b = cenario('M')
    cumprirHoje(b, 1)
    b.versoes.push({ ...b.versoes[0], id: 'p', desde: HOJE, estado: 'pausado' })
    expect(calcularJogo(b, HOJE).hoje.xp).toBe(10)
  })
})

describe('ofensiva', () => {
  it.each<[string, number, number, boolean]>([
    ['MMMMM', 5, 0, false],
    ['MMMMMF', 5, 0, true],
    ['MMMMMFV', 5, 0, false],
    ['MMMMMFVM', 6, 0, false],
    ['MMMMMFM', 6, 0, false],
    ['MMMMMFFFV', 5, 0, false],
    ['MMMMMFFF', 5, 0, true],
    ['MMMMMFFFF', 0, 0, false],
    ['MMMMMFVV', 5, 0, true],
    ['MMMMMFVFV', 5, 0, false],
    ['MMMMMFNFFV', 5, 0, false],
    ['MMMMMMM', 7, 1, false],
    ['MMMMMMMF', 7, 0, false],
    ['MMMMMMMFV', 7, 0, false],
    ['M'.repeat(28), 28, 2, false],
    ['M'.repeat(28) + 'FFF', 28, 0, true],
  ])('%s: ofensiva %i, %i proteções, em pausa: %s', (letras, ofensiva, protecoes, pausada) => {
    const j = calcularJogo(cenario(letras), HOJE)
    expect({ ofensiva: j.ofensiva, protecoes: j.protecoes, pausada: j.pausa !== null }).toEqual({ ofensiva, protecoes, pausada })
  })

  it('informa o último dia para voltar', () => {
    expect(calcularJogo(cenario('MMMMMF'), HOJE).pausa).toEqual({ ultimoDia: '2026-12-29' })
    expect(calcularJogo(cenario('MMMMMFFF'), HOJE).pausa).toEqual({ ultimoDia: HOJE })
  })
  it('o primeiro dia sem meta é neutro e não abre dia de volta', () => {
    const j = calcularJogo(cenario('V'), HOJE)
    expect(j.dias[0].situacao).toBe('neutro')
    expect(j.hoje.ehDiaDeVolta).toBe(false)
  })
  it('hoje não é falha enquanto não acaba, e já soma quando bate a meta', () => {
    expect(calcularJogo(cenario('MM'), HOJE).hoje).toMatchObject({ situacao: 'andamento', necessarios: 7, total: 10, ofensiva: 2 })
    const b = cenario('MM')
    cumprirHoje(b, 7)
    expect(calcularJogo(b, HOJE)).toMatchObject({ ofensiva: 3, hoje: { situacao: 'meta' } })
  })
  it('hoje volta com 3 hábitos quaisquer', () => {
    const b = cenario('MMMF')
    cumprirHoje(b, 3)
    expect(calcularJogo(b, HOJE)).toMatchObject({ ofensiva: 3, pausa: null, voltas: 1, hoje: { situacao: 'volta', voltaCumprida: true } })
  })
  it('com menos de 3 hábitos, a volta pede todos', () => {
    const b = baseVazia()
    comHabito(b, { nome: 'A', criadoEm: '2026-12-24' })
    comHabito(b, { nome: 'B', criadoEm: '2026-12-24' })
    b.percentuais.push({ desde: '2026-12-24', percentual: 100 })
    for (const h of ['A', 'B']) for (const d of ['2026-12-24', '2026-12-25']) registrar(b, h, d)
    registrar(b, 'A', HOJE)
    expect(calcularJogo(b, HOJE).hoje.situacao).toBe('andamento')
  })
  it('sem ofensiva, a falha não abre pausa, mas o dia seguinte é de volta', () => {
    const j = calcularJogo(cenario('VF'), HOJE)
    expect(j.pausa).toBeNull()
    expect(j.hoje.ehDiaDeVolta).toBe(true)
  })
  it('guarda o recorde depois de recomeçar', () => {
    expect(calcularJogo(cenario('MMMMMFFFFM'), HOJE)).toMatchObject({ ofensiva: 1, recorde: 5 })
  })
  it('meta batida no dia de volta conta também como volta', () => {
    expect(calcularJogo(cenario('MFM'), HOJE)).toMatchObject({ voltas: 1, passos: 2 })
  })
  it('falhas não reduzem os passos', () => {
    expect(calcularJogo(cenario('MMFV'), HOJE).passos).toBe(3)
    expect(calcularJogo(cenario('MMFVFFFFFF'), HOJE).passos).toBe(3)
  })
})

describe('correções e casos vazios', () => {
  it('completar um dia antigo desfaz a pausa', () => {
    const b = cenario('MMMF')
    b.habitos.slice(0, 7).forEach((h) => registrar(b, h.id, '2026-12-26'))
    expect(calcularJogo(b, HOJE)).toMatchObject({ ofensiva: 4, pausa: null })
  })
  it('mudar o percentual hoje não altera ontem', () => {
    const b = cenario('MM')
    b.percentuais.push({ desde: '2026-12-25', percentual: 70 }, { desde: HOJE, percentual: 100 })
    const j = calcularJogo(b, HOJE)
    expect(j.dias.map((d) => d.necessarios)).toEqual([7, 7, 10])
    expect(j.ofensiva).toBe(2)
  })
  it('ignora registros com data futura', () => {
    const b = cenario('MM')
    registrar(b, 'H0', somarDias(HOJE, 1))
    expect(calcularJogo(b, HOJE).xpTotal).toBe(140)
  })
  it('funciona sem nenhum hábito', () => {
    expect(calcularJogo(baseVazia(), HOJE)).toMatchObject({ ofensiva: 0, nivel: 1, passos: 0, hoje: { situacao: 'neutro', total: 0 } })
  })
  it('calcula 16 hábitos em 3 anos em menos de 200 ms', () => {
    const b = baseVazia()
    const inicio = somarDias(HOJE, -1095)
    for (let i = 0; i < 16; i++) {
      comHabito(b, { nome: `H${i}`, criadoEm: inicio })
      for (let d = 0; d < 1095; d++) registrar(b, `H${i}`, somarDias(inicio, d))
    }
    const t = performance.now()
    expect(calcularJogo(b, HOJE).ofensiva).toBe(1095)
    expect(performance.now() - t).toBeLessThan(200)
  })
})
