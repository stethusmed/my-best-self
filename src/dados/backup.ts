import { diaValido } from '../regras/datas'
import type { Dia } from '../tipos'
import { db } from './banco'

export interface Backup { app: 'my-best-self'; esquema: 1 | 2; exportadoEm: string; dados: Record<string, unknown[]> }
export interface ResumoBackup { habitos: number; registros: number; de?: Dia; ate?: Dia }
type Validacao = { ok: true; backup: Backup; resumo: ResumoBackup } | { ok: false; erro: string }

type Linha = Record<string, unknown>
type Regra = (v: unknown, ids: Set<string>) => boolean

const texto: Regra = (v) => typeof v === 'string'
const cheio: Regra = (v) => typeof v === 'string' && v.length > 0
const numero: Regra = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const positivo: Regra = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0
const logico: Regra = (v) => typeof v === 'boolean'
const dia: Regra = (v) => typeof v === 'string' && diaValido(v)
const hora: Regra = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
const habito: Regra = (v, ids) => typeof v === 'string' && ids.has(v)
const um = (...opcoes: unknown[]): Regra => (v) => opcoes.includes(v)
const inteiro = (de: number, ate: number): Regra => (v) => Number.isInteger(v) && (v as number) >= de && (v as number) <= ate
const lista = (r: Regra): Regra => (v, ids) => Array.isArray(v) && v.every((x) => r(x, ids))
const talvez = (r: Regra): Regra => (v, ids) => v === undefined || r(v, ids)

/** O que cada linha de cada tabela precisa ter. Toda tabela do banco, menos `copiaSeguranca`, aparece aqui. */
const REGRAS: Record<string, Record<string, Regra>> = {
  habitos: {
    id: cheio, nome: cheio, tipo: um('check', 'quantidade', 'duracao', 'sono'), unidade: talvez(texto),
    periodo: um('manhã', 'tarde', 'noite', 'dia todo'), ordem: numero, situacao: um('novo', 'retomada'), criadoEm: dia, incluidoEm: talvez(habito),
  },
  versoesHabito: {
    id: cheio, habitoId: habito, desde: dia, meta: positivo, metaMinima: positivo, frequencia: um('diaria', 'semanal'),
    vezesPorSemana: talvez(inteiro(1, 7)), estado: um('ativo', 'pausado', 'arquivado'),
  },
  registros: {
    id: cheio, habitoId: habito, data: dia, valor: positivo, origem: um('manual', 'timer'), criadoEm: numero, dormiu: talvez(hora), acordou: talvez(hora),
  },
  percentuais: { desde: dia, percentual: inteiro(10, 100) },
  timer: { id: um('atual'), habitoId: talvez(habito), inicio: numero, pausadoEm: talvez(numero), pausasMs: numero, alvoMin: talvez(positivo) },
  focos: { id: cheio, dia, minutos: positivo },
  diario: { dia, texto },
  bemEstar: { dia, humor: talvez(inteiro(1, 5)), energia: talvez(inteiro(1, 5)), qualidadeSono: talvez(inteiro(1, 5)) },
  livros: {
    id: cheio, titulo: cheio, autor: talvez(texto), paginas: positivo, paginaAtual: numero, estado: um('quero', 'lendo', 'lido'), habitoId: talvez(habito),
  },
  planos: { id: cheio, dia, texto, habitoId: talvez(habito), feito: logico },
  revisoes: { semana: dia, funcionou: texto, travou: texto, ajustar: texto },
  desafios: { id: cheio, semana: dia, habitoId: habito, alvo: inteiro(1, 7) },
  conquistas: { id: cheio, dia },
  planosVolta: { dia, habitoIds: lista(habito) },
  lembretes: { id: cheio, texto: cheio, hora, diasSemana: lista(inteiro(0, 6)) },
  config: { chave: cheio },
}

const objeto = (v: unknown): v is Linha => typeof v === 'object' && v !== null && !Array.isArray(v)

export function validarBackup(conteudo: string): Validacao {
  const naoE: Validacao = { ok: false, erro: 'Este arquivo não é um backup do My best self.' }
  let b: unknown
  try { b = JSON.parse(conteudo) } catch { return naoE }
  if (!objeto(b) || b.app !== 'my-best-self' || !objeto(b.dados) || typeof b.esquema !== 'number') return naoE
  if (b.esquema > 2) return { ok: false, erro: 'Este backup foi feito por uma versão mais nova do app.' }
  if (b.esquema !== 1 && b.esquema !== 2) return naoE

  const dados = b.dados as Record<string, Linha[]>
  const estragado = (tabela: string): Validacao => ({ ok: false, erro: `O backup está incompleto ou danificado (parte: ${tabela}). Nada foi alterado.` })
  for (const t of Object.keys(REGRAS)) if (!Array.isArray(dados[t]) || !dados[t].every(objeto)) return estragado(t)
  const ids = new Set(dados.habitos.map((h) => h.id as string))
  for (const [t, regras] of Object.entries(REGRAS))
    for (const linha of dados[t])
      for (const [campo, regra] of Object.entries(regras)) if (!regra(linha[campo], ids)) return estragado(t)
  const comVersao = new Set(dados.versoesHabito.map((v) => v.habitoId))
  if (dados.habitos.some((h) => !comVersao.has(h.id))) return estragado('habitos')

  const datas = dados.registros.map((r) => r.data as Dia).sort()
  return { ok: true, backup: b as unknown as Backup, resumo: { habitos: ids.size, registros: datas.length, de: datas[0], ate: datas.at(-1) } }
}

const tabelas = () => Object.keys(REGRAS).map((t) => db.table(t))

export async function montarBackup(agora: Date): Promise<string> {
  const dados: Backup['dados'] = {}
  await db.transaction('r', tabelas(), async () => {
    for (const t of tabelas()) dados[t.name] = await t.toArray()
  })
  return JSON.stringify({ app: 'my-best-self', esquema: 2, exportadoEm: agora.toISOString(), dados } satisfies Backup)
}

/** O que o esquema 1 ainda não conhecia: restaurar um arquivo antigo não pode apagar. */
const NOVAS_NO_2 = ['avatar', 'nome', 'vinculos']

/** Troca tudo de uma vez. Se algo falhar, o banco fica como estava. */
export async function restaurarBackup(b: Backup): Promise<void> {
  const texto = await montarBackup(new Date())
  await db.transaction('rw', [...tabelas(), db.copiaSeguranca], async () => {
    const manter = b.esquema === 1 ? (await db.config.bulkGet(NOVAS_NO_2)).filter((c) => c !== undefined) : []
    for (const t of tabelas()) {
      await t.clear()
      await t.bulkAdd(b.dados[t.name])
    }
    await db.config.bulkPut(manter)
    await db.copiaSeguranca.put({ id: 'ultima', texto, feitaEm: Date.now() })
  })
}
