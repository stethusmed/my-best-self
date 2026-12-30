import { baseVazia, cenario, comHabito, registrar } from '../testes/fabricas'
import type { Base } from '../tipos'
import { conquistasNovas, descrever, FAMILIAS, MARCAS, progressoFamilia, TOTAL_DE_NIVEIS, vinculosValidos, type Vinculos } from './conquistas'
import { calcularJogo } from './jogo'

const HOJE = '2026-12-27'
const novas = (base: Base, extra = {}) => conquistasNovas({ jogo: calcularJogo(base, HOJE), base, hoje: HOJE, revisoes: 0, minutosFoco: 0, livrosLidos: 0, vinculos: {}, ganhas: [], ...extra })

it('reconhece registro, meta, ofensiva e volta', () => {
  expect(novas(cenario('MMMFV'))).toEqual(['primeiro-registro', 'primeira-meta', 'ofensiva-3', 'volta-1'])
})
it('não repete as que já foram ganhas', () => {
  expect(novas(cenario('MMM'), { ganhas: ['primeiro-registro', 'primeira-meta'] })).toEqual(['ofensiva-3'])
})
it('a ofensiva usa o recorde, então recomeçar não apaga', () => {
  expect(novas(cenario('MMMFFFFFF'))).toContain('ofensiva-3')
})
it('voltar depois de 3 dias sem registro tem conquista própria', () => {
  expect(novas(cenario('MMFFFV'))).toContain('volta-longa')
  expect(novas(cenario('MMFFV'))).not.toContain('volta-longa')
})
it('reconhece um dia com todos os hábitos', () => {
  const b = cenario('M')
  expect(novas(b)).not.toContain('dia-completo')
  const c = cenario('M')
  c.habitos.slice(7).forEach((h) => registrar(c, h.id, '2026-12-26'))
  expect(novas(c)).toContain('dia-completo')
})
it('reconhece desafios, revisões, foco, livros e níveis', () => {
  const b = cenario('M'.repeat(20))
  b.desafios.push({ id: 'd', semana: '2026-12-21', habitoId: 'H0', alvo: 3 })
  expect(novas(b, { revisoes: 4, minutosFoco: 1000, livrosLidos: 1 })).toEqual(expect.arrayContaining(['desafio-1', 'revisao-1', 'revisao-4', 'foco-1000', 'livro-1', 'nivel-5']))
  expect(novas(b, { minutosFoco: 999 })).not.toContain('foco-1000')
})
it('mantém todos os identificadores que já existiam e nenhum se repete', () => {
  const ids = [...MARCAS.map((m) => m.id), ...FAMILIAS.flatMap((f) => f.niveis.map((n) => n.id))]
  expect(new Set(ids).size).toBe(ids.length)
  const antigos = ['primeiro-registro', 'primeira-meta', ...[3, 7, 14, 30, 60, 100].map((n) => `ofensiva-${n}`), ...[1, 3, 10, 25].map((n) => `volta-${n}`), 'volta-longa',
    'nivel-5', 'nivel-10', 'nivel-20', 'dia-completo', 'desafio-1', 'desafio-10', 'revisao-1', 'revisao-4', 'foco-1000', 'livro-1']
  expect(ids).toEqual(expect.arrayContaining(antigos))
  expect(TOTAL_DE_NIVEIS).toBe(27)
  for (const id of ids) expect(descrever(id).titulo && descrever(id).texto).toBeTruthy()
  expect(descrever('agua-25')).toEqual({ titulo: 'Fonte: nível 2', texto: '25 dias' })
})

describe('conquistas com níveis', () => {
  const familia = (id: string) => FAMILIAS.find((f) => f.id === id)!
  const ver = (id: string, base: Base, vinculos: Vinculos = {}, ganhas: string[] = []) =>
    progressoFamilia(familia(id), { base, jogo: calcularJogo(base, HOJE), hoje: HOJE, vinculos }, new Set(ganhas))

  it('sem vínculo não conta nada, mesmo com nome sugestivo', () => {
    const b = baseVazia()
    comHabito(b, { nome: 'Nadar' }); registrar(b, 'Nadar', '2026-12-20')
    expect(ver('folego', b)).toMatchObject({ valor: 0, nivel: 0, alvo: 5 })
  })
  it('dois hábitos vinculados no mesmo dia contam uma vez', () => {
    const b = baseVazia()
    comHabito(b, { nome: 'Nadar', tipo: 'duracao' }, { meta: 30, metaMinima: 10 })
    comHabito(b, { nome: 'Alongar', tipo: 'duracao' }, { meta: 20, metaMinima: 5, frequencia: 'semanal', vezesPorSemana: 2 })
    registrar(b, 'Nadar', '2026-12-20', 30); registrar(b, 'Nadar', '2026-12-20', 10)
    registrar(b, 'Alongar', '2026-12-20', 5)
    registrar(b, 'Alongar', '2026-12-21', 5)
    registrar(b, 'Nadar', '2026-12-22', 9)
    const v = { movimento: ['Nadar', 'Alongar'] }
    expect(ver('folego', b, v).valor).toBe(2)
    expect(ver('folego', b, { movimento: ['Nadar'] }).valor).toBe(1)
  })
  it('o copo da manhã faz parte do total: soma nele e não vira outro dia', () => {
    const b = baseVazia()
    comHabito(b, { nome: 'Total de chá', tipo: 'quantidade' }, { meta: 2000, metaMinima: 1000 })
    comHabito(b, { nome: 'Copo da manhã', tipo: 'quantidade', incluidoEm: 'Total de chá' }, { meta: 500, metaMinima: 500 })
    registrar(b, 'Copo da manhã', '2026-12-20', 500) // sozinho, não chega à mínima do total
    registrar(b, 'Copo da manhã', '2026-12-21', 500); registrar(b, 'Total de chá', '2026-12-21', 500)
    for (const agua of [['Total de chá'], ['Copo da manhã'], ['Total de chá', 'Copo da manhã']]) expect(ver('fonte', b, { agua }).valor).toBe(1)
  })
  it('manhãs e noites exigem todos os hábitos diários do período', () => {
    const b = baseVazia()
    comHabito(b, { nome: 'Alongar', periodo: 'manhã' }); comHabito(b, { nome: 'Respirar', periodo: 'manhã' }); comHabito(b, { nome: 'Desenhar', periodo: 'noite' })
    registrar(b, 'Alongar', '2026-12-20'); registrar(b, 'Respirar', '2026-12-20')
    registrar(b, 'Alongar', '2026-12-21'); registrar(b, 'Desenhar', '2026-12-21')
    expect(ver('manha', b).valor).toBe(1)
    expect(ver('noite', b).valor).toBe(1)
  })
  it('passa de nível no alvo, e trocar o vínculo não tira o que foi ganho', () => {
    const b = cenario('MMMMM')
    const v = { movimento: ['H0'] }
    expect(novas(b, { vinculos: v })).toContain('movimento-5')
    expect(novas(b, { vinculos: v })).not.toContain('movimento-10')
    expect(ver('folego', b, v)).toEqual({ valor: 5, nivel: 1, completa: false, alvo: 10 })
    expect(ver('folego', b, { movimento: ['H9'] }, ['movimento-5'])).toEqual({ valor: 0, nivel: 1, completa: false, alvo: 10 })
    expect(ver('folego', b, {}, ['movimento-5', 'movimento-10', 'movimento-20'])).toMatchObject({ nivel: 3, completa: true })
  })
  it('vínculos estranhos em um backup são ignorados', () => {
    expect(vinculosValidos({ agua: ['a', 3], outro: ['b'], leitura: 'x' })).toEqual({ agua: ['a'] })
    expect(vinculosValidos(null)).toEqual({})
    expect(ver('fonte', cenario('M'), { agua: ['sumiu'] }).valor).toBe(0)
  })
})
