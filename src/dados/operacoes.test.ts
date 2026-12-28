import { resultadoNoDia } from '../regras/habitos'
import { db } from './banco'
import { alternarCheck, criarHabito, editarHabito, lerBase, mudarEstado, registrarNivel, registrarSono, reordenar, somar, type DadosHabito } from './operacoes'

const HOJE = '2026-12-27'
const dados = (d: Partial<DadosHabito> = {}): DadosHabito => ({
  nome: 'Alongar', tipo: 'duracao', unidade: 'min', periodo: 'tarde', situacao: 'novo', meta: 20, metaMinima: 5, frequencia: 'diaria', ...d,
})
const check = (nome = 'Regar') => dados({ nome, tipo: 'check', unidade: undefined, meta: 1, metaMinima: 1 })
const total = async (h: string) => (await db.registros.where({ habitoId: h }).toArray()).reduce((s, r) => s + r.valor, 0)

beforeEach(async () => { await db.delete(); await db.open() })

describe('registro', () => {
  it('um toque conclui, outro desfaz', async () => {
    const h = await criarHabito(check(), HOJE)
    await alternarCheck(h, HOJE)
    expect(await total(h)).toBe(1)
    await alternarCheck(h, HOJE)
    expect(await total(h)).toBe(0)
  })
  it('dois toques ao mesmo tempo nunca deixam dois registros', async () => {
    const h = await criarHabito(check(), HOJE)
    await Promise.all([alternarCheck(h, HOJE), alternarCheck(h, HOJE), alternarCheck(h, HOJE)])
    expect(await db.registros.count()).toBe(1)
  })
  it('desfazer devolve o estado anterior', async () => {
    const h = await criarHabito(check(), HOJE)
    const desfazer = await alternarCheck(h, HOJE)
    await desfazer()
    expect(await total(h)).toBe(0)
    await alternarCheck(h, HOJE)
    await (await alternarCheck(h, HOJE))()
    expect(await total(h)).toBe(1)
  })
  it('"completa" acrescenta só o que falta, mesmo com dois toques', async () => {
    const h = await criarHabito(dados(), HOJE)
    await somar(h, HOJE, 8)
    await Promise.all([registrarNivel(h, HOJE, 'completa'), registrarNivel(h, HOJE, 'completa')])
    expect(await total(h)).toBe(20)
    expect((await db.registros.toArray()).map((r) => r.valor).sort((a, b) => a - b)).toEqual([8, 12])
  })
  it('"mínima" já alcançada não registra nada', async () => {
    const h = await criarHabito(dados(), HOJE)
    const desfazer = await somar(h, HOJE, 8)
    expect(await registrarNivel(h, HOJE, 'minima')).toBeNull()
    await (await registrarNivel(h, HOJE, 'completa'))!()
    expect(await total(h)).toBe(8)
    await desfazer()
    expect(await total(h)).toBe(0)
  })
  it('"completa" considera o que veio do hábito incluído', async () => {
    const ml = { tipo: 'quantidade' as const, unidade: 'ml' }
    const t = await criarHabito(dados({ ...ml, nome: 'Total', meta: 2000, metaMinima: 1000 }), HOJE)
    const c = await criarHabito(dados({ ...ml, nome: 'Copo', meta: 300, metaMinima: 100, incluidoEm: t }), HOJE)
    await registrarNivel(c, HOJE, 'completa')
    await registrarNivel(t, HOJE, 'completa')
    expect(await total(t)).toBe(1700)
  })
  it('o sono do dia é substituído, não somado', async () => {
    const h = await criarHabito(dados({ nome: 'Sono', tipo: 'sono', meta: 420, metaMinima: 360 }), HOJE)
    await registrarSono(h, HOJE, '23:00', '05:00')
    const desfazer = await registrarSono(h, HOJE, '23:30', '06:30')
    expect(await db.registros.toArray()).toMatchObject([{ valor: 420, dormiu: '23:30', acordou: '06:30' }])
    await desfazer()
    expect(await db.registros.toArray()).toMatchObject([{ valor: 360 }])
    await expect(registrarSono(h, HOJE, '07:00', '07:00')).rejects.toThrow('iguais')
  })
  it('recusa valores e datas inválidos', async () => {
    const h = await criarHabito(dados(), HOJE)
    for (const v of [0, -1, NaN, Infinity]) await expect(somar(h, HOJE, v)).rejects.toThrow()
    await expect(somar(h, '2026-12-26', 5)).rejects.toThrow('criado')
    expect(await db.registros.count()).toBe(0)
  })
})

describe('hábitos', () => {
  it('editar no mesmo dia mantém uma versão; no dia seguinte cria outra', async () => {
    const h = await criarHabito(dados(), HOJE)
    await editarHabito(h, { meta: 25 }, HOJE)
    await editarHabito(h, { meta: 30 }, HOJE)
    expect(await db.versoesHabito.toArray()).toMatchObject([{ desde: HOJE, meta: 30 }])
    await editarHabito(h, { meta: 10, nome: 'Alongar bem' }, '2026-12-28')
    expect((await db.versoesHabito.orderBy('desde').toArray()).map((v) => [v.desde, v.meta])).toEqual([[HOJE, 30], ['2026-12-28', 10]])
    expect((await db.habitos.get(h))!.nome).toBe('Alongar bem')
  })
  it('trocar só o nome não cria versão', async () => {
    const h = await criarHabito(dados(), HOJE)
    await editarHabito(h, { nome: 'Esticar' }, '2026-12-28')
    expect(await db.versoesHabito.count()).toBe(1)
  })
  it('não muda tipo nem unidade depois do primeiro registro', async () => {
    const h = await criarHabito(dados(), HOJE)
    await editarHabito(h, { tipo: 'quantidade', unidade: 'vezes' }, HOJE)
    await somar(h, HOJE, 5)
    await expect(editarHabito(h, { unidade: 'min' }, HOJE)).rejects.toThrow('Arquive este hábito e crie outro para mudar o tipo.')
  })
  it('pausar e retomar criam versões', async () => {
    const h = await criarHabito(dados(), HOJE)
    await mudarEstado(h, 'pausado', '2026-12-28')
    await mudarEstado(h, 'ativo', '2026-12-30')
    expect((await db.versoesHabito.orderBy('desde').toArray()).map((v) => v.estado)).toEqual(['ativo', 'pausado', 'ativo'])
  })
  it('recusa inclusão em ciclo, em segundo nível ou de outra unidade', async () => {
    const q = { tipo: 'quantidade' as const, unidade: 'ml' }
    const a = await criarHabito(dados({ ...q, nome: 'A' }), HOJE)
    const b = await criarHabito(dados({ ...q, nome: 'B', incluidoEm: a }), HOJE)
    const c = await criarHabito(dados({ ...q, nome: 'C' }), HOJE)
    const min = await criarHabito(dados({ nome: 'D' }), HOJE)
    await expect(editarHabito(a, { incluidoEm: b }, HOJE)).rejects.toThrow()
    await expect(editarHabito(a, { incluidoEm: a }, HOJE)).rejects.toThrow()
    await expect(editarHabito(c, { incluidoEm: b }, HOJE)).rejects.toThrow()
    await expect(editarHabito(a, { incluidoEm: c }, HOJE)).rejects.toThrow()
    await expect(editarHabito(c, { incluidoEm: min }, HOJE)).rejects.toThrow()
    await editarHabito(b, { incluidoEm: undefined }, HOJE)
    expect((await db.habitos.get(b))!.incluidoEm).toBeUndefined()
  })
  it('recusa metas inválidas', async () => {
    await expect(criarHabito(dados({ meta: 5, metaMinima: 10 }), HOJE)).rejects.toThrow('mínima')
    await expect(criarHabito(dados({ nome: '  ' }), HOJE)).rejects.toThrow('nome')
    await expect(criarHabito(dados({ frequencia: 'semanal', vezesPorSemana: 8 }), HOJE)).rejects.toThrow('1 a 7')
    expect(await db.habitos.count()).toBe(0)
  })
  it('reordena e lê a base em ordem', async () => {
    const a = await criarHabito(check('A'), HOJE)
    const b = await criarHabito(check('B'), HOJE)
    await reordenar([b, a])
    expect((await lerBase()).habitos.map((h) => h.nome)).toEqual(['B', 'A'])
  })
})
it('"Completa" chega à meta mesmo com casas decimais', async () => {
  const h = await criarHabito(dados({ nome: 'Chá', tipo: 'quantidade', unidade: 'l', meta: 0.21, metaMinima: 0.05 }), '2026-12-27')
  await somar(h, '2026-12-27', 0.05)
  await registrarNivel(h, '2026-12-27', 'completa')
  expect(resultadoNoDia(await lerBase(), h, '2026-12-27')).toBe('completa')
})
