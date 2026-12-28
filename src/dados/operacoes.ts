import { diaValido, duracaoSono } from '../regras/datas'
import { semRuido, valorNoDia, versaoEm } from '../regras/habitos'
import type { Base, Dia, Estado, Habito, Registro, VersaoHabito } from '../tipos'
import { db } from './banco'

export type Desfazer = () => Promise<void>

type CamposVersao = Pick<VersaoHabito, 'meta' | 'metaMinima' | 'frequencia' | 'vezesPorSemana'>
export type DadosHabito = Pick<Habito, 'nome' | 'tipo' | 'unidade' | 'periodo' | 'situacao' | 'incluidoEm'> & CamposVersao

const novoId = () => crypto.randomUUID()

export async function lerBase(): Promise<Base> {
  const [habitos, versoes, registros, percentuais, desafios] = await Promise.all([
    db.habitos.toArray(), db.versoesHabito.toArray(), db.registros.toArray(), db.percentuais.toArray(), db.desafios.toArray(),
  ])
  return { habitos: habitos.sort((a, b) => a.ordem - b.ordem), versoes, registros, percentuais, desafios }
}

// ---------- Registros ----------

/** Transação de escrita em registros. As transações enfileiram, então dois toques rápidos não se atropelam. */
const emRegistros = <T>(f: () => Promise<T>) => db.transaction('rw', db.registros, db.habitos, db.versoesHabito, f)

async function novoRegistro(habitoId: string, dia: Dia, valor: number, extra: Partial<Registro> = {}): Promise<Registro> {
  if (!Number.isFinite(valor) || valor <= 0) throw new Error('O valor precisa ser maior que zero.')
  const h = await db.habitos.get(habitoId)
  if (!h) throw new Error('Hábito não encontrado.')
  if (!diaValido(dia) || dia < h.criadoEm) throw new Error('Este hábito ainda não tinha sido criado nesse dia.')
  const r: Registro = { id: novoId(), habitoId, data: dia, valor, origem: 'manual', criadoEm: Date.now(), ...extra }
  await db.registros.add(r)
  return r
}

const apagar = (r: Registro): Desfazer => () => db.registros.delete(r.id)

/** Lê só o que é preciso para calcular um hábito em um dia. */
async function baseDoDia(dia: Dia): Promise<Base> {
  const [habitos, versoes, registros] = await Promise.all([
    db.habitos.toArray(), db.versoesHabito.toArray(), db.registros.where({ data: dia }).toArray(),
  ])
  return { habitos, versoes, registros, percentuais: [], desafios: [] }
}

export function alternarCheck(habitoId: string, dia: Dia): Promise<Desfazer> {
  return emRegistros(async () => {
    const antes = await db.registros.where({ habitoId, data: dia }).toArray()
    if (!antes.length) return apagar(await novoRegistro(habitoId, dia, 1))
    await db.registros.bulkDelete(antes.map((r) => r.id))
    return async () => { await db.registros.bulkPut(antes) }
  })
}

/** Completa o que falta para a mínima ou para a meta. `null` se já foi alcançada. */
export function registrarNivel(habitoId: string, dia: Dia, nivel: 'minima' | 'completa'): Promise<Desfazer | null> {
  return emRegistros(async () => {
    const base = await baseDoDia(dia)
    const v = versaoEm(base, habitoId, dia)
    if (!v) throw new Error('Este hábito ainda não tinha sido criado nesse dia.')
    const falta = semRuido((nivel === 'completa' ? v.meta : v.metaMinima) - valorNoDia(base, habitoId, dia))
    return falta > 0 ? apagar(await novoRegistro(habitoId, dia, falta)) : null
  })
}

export function somar(habitoId: string, dia: Dia, valor: number, origem: Registro['origem'] = 'manual'): Promise<Desfazer> {
  return emRegistros(async () => apagar(await novoRegistro(habitoId, dia, valor, { origem })))
}

export function registrarSono(habitoId: string, dia: Dia, dormiu: string, acordou: string): Promise<Desfazer> {
  return emRegistros(async () => {
    const min = duracaoSono(dormiu, acordou)
    if (!min) throw new Error('As horas de dormir e acordar estão iguais.')
    const antes = await db.registros.where({ habitoId, data: dia }).toArray()
    await db.registros.bulkDelete(antes.map((r) => r.id))
    const r = await novoRegistro(habitoId, dia, min, { dormiu, acordou })
    return () => emRegistros(async () => { await db.registros.delete(r.id); await db.registros.bulkPut(antes) })
  })
}

/** Remove tudo o que foi registrado em um hábito no dia. */
export function limparDia(habitoId: string, dia: Dia): Promise<Desfazer> {
  return emRegistros(async () => {
    const antes = await db.registros.where({ habitoId, data: dia }).toArray()
    await db.registros.bulkDelete(antes.map((r) => r.id))
    return async () => { await db.registros.bulkPut(antes) }
  })
}

// ---------- Hábitos ----------

const emHabitos = <T>(f: () => Promise<T>) => db.transaction('rw', db.habitos, db.versoesHabito, db.registros, f)

export function validarDados(d: DadosHabito) {
  if (!d.nome.trim()) throw new Error('Dê um nome ao hábito.')
  if (!(d.meta > 0) || !(d.metaMinima > 0) || !Number.isFinite(d.meta)) throw new Error('As metas precisam ser maiores que zero.')
  if (d.metaMinima > d.meta) throw new Error('A meta mínima não pode ser maior que a meta completa.')
  const n = d.vezesPorSemana
  if (d.frequencia === 'semanal' && !(Number.isInteger(n) && n! >= 1 && n! <= 7)) throw new Error('Escolha de 1 a 7 vezes por semana.')
}

async function validarInclusao(id: string | undefined, d: DadosHabito) {
  if (!d.incluidoEm) return
  const pai = await db.habitos.get(d.incluidoEm)
  if (!pai || pai.id === id || pai.incluidoEm) throw new Error('Este hábito não pode ser incluído nesse outro.')
  if (pai.tipo !== d.tipo || pai.unidade !== d.unidade) throw new Error('Os dois hábitos precisam ter a mesma unidade.')
  if (id && await db.habitos.filter((h) => h.incluidoEm === id).count()) throw new Error('Este hábito já inclui outro.')
}

const camposVersao = (d: DadosHabito): CamposVersao => ({
  meta: d.meta, metaMinima: d.metaMinima, frequencia: d.frequencia,
  vezesPorSemana: d.frequencia === 'semanal' ? d.vezesPorSemana : undefined,
})
const camposHabito = (d: DadosHabito) => ({
  nome: d.nome.trim(), tipo: d.tipo, unidade: d.unidade, periodo: d.periodo, situacao: d.situacao, incluidoEm: d.incluidoEm,
})

export function criarHabito(d: DadosHabito, hoje: Dia): Promise<string> {
  return emHabitos(async () => {
    validarDados(d)
    await validarInclusao(undefined, d)
    const id = novoId()
    const ordem = Math.max(-1, ...(await db.habitos.toArray()).map((h) => h.ordem)) + 1
    await db.habitos.add({ id, ordem, criadoEm: hoje, ...camposHabito(d) })
    await db.versoesHabito.add({ id: novoId(), habitoId: id, desde: hoje, estado: 'ativo', ...camposVersao(d) })
    return id
  })
}

async function versaoAtual(habitoId: string): Promise<VersaoHabito> {
  return (await db.versoesHabito.where({ habitoId }).sortBy('desde')).at(-1)!
}

/** Substitui a versão de hoje ou cria uma nova, sem tocar no passado. */
async function gravarVersao(atual: VersaoHabito, mudancas: Partial<VersaoHabito>, hoje: Dia) {
  if (Object.entries(mudancas).every(([k, v]) => atual[k as keyof VersaoHabito] === v)) return
  await db.versoesHabito.put({ ...atual, ...mudancas, ...(atual.desde < hoje ? { id: novoId(), desde: hoje } : {}) })
}

export async function lerDados(id: string): Promise<DadosHabito> {
  const h = (await db.habitos.get(id))!
  return { ...camposHabito(h as never), ...camposVersao((await versaoAtual(id)) as never) }
}

export function editarHabito(id: string, mudancas: Partial<DadosHabito>, hoje: Dia): Promise<void> {
  return emHabitos(async () => {
    const h = await db.habitos.get(id)
    if (!h) throw new Error('Hábito não encontrado.')
    const v = await versaoAtual(id)
    const d: DadosHabito = { ...h, ...camposVersao(v as never), ...mudancas }
    validarDados(d)
    await validarInclusao(id, d)
    if ((d.tipo !== h.tipo || d.unidade !== h.unidade) && await db.registros.where({ habitoId: id }).count())
      throw new Error('Arquive este hábito e crie outro para mudar o tipo.')
    await db.habitos.put({ ...h, ...camposHabito(d) })
    await gravarVersao(v, camposVersao(d), hoje)
  })
}

export function mudarEstado(id: string, estado: Estado, hoje: Dia): Promise<void> {
  return emHabitos(async () => gravarVersao(await versaoAtual(id), { estado }, hoje))
}

export function reordenar(ids: string[]): Promise<void> {
  return emHabitos(async () => { for (const [ordem, id] of ids.entries()) await db.habitos.update(id, { ordem }) })
}
