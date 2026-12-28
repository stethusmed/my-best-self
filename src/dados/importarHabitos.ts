import type { Dia, Habito } from '../tipos'
import { db } from './banco'
import { criarHabito, editarHabito, validarDados, type DadosHabito } from './operacoes'

/** `possiveisInclusoes`: pares [parte, total], com índices em `novos`. */
export interface LeituraHabitos { ok: true; novos: DadosHabito[]; repetidos: string[]; possiveisInclusoes: [number, number][] }
type Leitura = LeituraHabitos | { ok: false; erro: string }

const chaveNome = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ')

const OPCOES = {
  tipo: ['check', 'quantidade', 'duracao', 'sono'], periodo: ['manhã', 'tarde', 'noite', 'dia todo'],
  frequencia: ['diaria', 'semanal'], situacao: ['novo', 'retomada'],
} as const

function converter(x: unknown, n: number): DadosHabito {
  const h = (x ?? {}) as Record<string, unknown>
  if (typeof h.nome !== 'string' || !h.nome.trim()) throw new Error(`O item ${n} da lista está sem nome.`)
  const nome = h.nome.trim()
  for (const [campo, aceitos] of Object.entries(OPCOES))
    if (!(aceitos as readonly unknown[]).includes(h[campo])) throw new Error(`${nome}: o campo "${campo}" não é válido.`)
  // O sono é guardado em minutos inteiros, como os registros.
  const converterMeta = (n: unknown) => (typeof n !== 'number' ? 0 : h.tipo === 'sono' ? Math.round(n * 60) : Math.round(n * 100) / 100)
  const d = {
    nome, tipo: h.tipo, periodo: h.periodo, frequencia: h.frequencia, situacao: h.situacao,
    unidade: h.tipo === 'duracao' ? 'min' : h.tipo === 'quantidade' && typeof h.unidade === 'string' ? h.unidade.trim() : undefined,
    meta: converterMeta(h.meta),
    metaMinima: converterMeta(h.metaMinima),
    vezesPorSemana: h.frequencia === 'semanal' ? h.vezesPorSemana : undefined,
  } as DadosHabito
  try { validarDados(d) } catch (e) { throw new Error(`${nome}: ${(e as Error).message}`) }
  return d
}

export function lerArquivoHabitos(texto: string, existentes: Pick<Habito, 'nome'>[]): Leitura {
  let json: { versao?: unknown; habitos?: unknown }
  try { json = JSON.parse(texto) } catch { return { ok: false, erro: 'O arquivo não é um JSON válido.' } }
  if (!Array.isArray(json?.habitos)) return { ok: false, erro: 'O arquivo não tem uma lista de hábitos.' }
  if (json.versao !== 1) return { ok: false, erro: 'Não conheço esta versão do arquivo de hábitos.' }
  const nomes = new Set(existentes.map((h) => chaveNome(h.nome)))
  const novos: DadosHabito[] = []
  const repetidos: string[] = []
  try {
    json.habitos.forEach((x, i) => {
      const d = converter(x, i + 1)
      if (nomes.has(chaveNome(d.nome))) return repetidos.push(d.nome)
      nomes.add(chaveNome(d.nome))
      novos.push(d)
    })
  } catch (e) { return { ok: false, erro: (e as Error).message } }

  const possiveisInclusoes: [number, number][] = []
  novos.forEach((a, i) => novos.forEach((b, j) => {
    if (a.tipo === 'quantidade' && b.tipo === 'quantidade' && a.unidade && a.unidade === b.unidade && a.meta < b.meta) possiveisInclusoes.push([i, j])
  }))
  return { ok: true, novos, repetidos, possiveisInclusoes }
}

/** `inclusoes`: pares [parte, total], com índices em `novos`. */
export function gravarHabitos(novos: DadosHabito[], inclusoes: [number, number][], hoje: Dia): Promise<void> {
  return db.transaction('rw', db.habitos, db.versoesHabito, db.registros, async () => {
    const ids: string[] = []
    for (const d of novos) ids.push(await criarHabito(d, hoje))
    for (const [parte, total] of inclusoes) await editarHabito(ids[parte], { incluidoEm: ids[total] }, hoje)
  })
}
