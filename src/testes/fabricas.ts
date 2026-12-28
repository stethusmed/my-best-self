import type { Base, Dia, Habito, Registro, VersaoHabito } from '../tipos'

let n = 0
export const id = () => `t${++n}`

export function baseVazia(): Base {
  return { habitos: [], versoes: [], registros: [], percentuais: [], desafios: [] }
}

/** Cria um hábito fictício na base, com uma versão inicial. */
export function comHabito(base: Base, h: Partial<Habito> & { nome: string }, v: Partial<VersaoHabito> = {}): Habito {
  const criadoEm = h.criadoEm ?? '2026-11-30'
  const habito: Habito = { id: h.nome, tipo: 'check', periodo: 'dia todo', ordem: base.habitos.length, situacao: 'novo', criadoEm, ...h }
  base.habitos.push(habito)
  base.versoes.push({ id: id(), habitoId: habito.id, desde: criadoEm, meta: 1, metaMinima: 1, frequencia: 'diaria', estado: 'ativo', ...v })
  return habito
}

export function registrar(base: Base, habitoId: string, data: Dia, valor = 1): Registro {
  const r: Registro = { id: id(), habitoId, data, valor, origem: 'manual', criadoEm: n }
  base.registros.push(r)
  return r
}
