import { somarDias } from '../regras/datas'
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

/**
 * Dez hábitos diários e uma letra por dia, terminando ontem:
 * M bate a meta (7), V cumpre 3, F nada, N todos pausados.
 */
export function cenario(letras: string, hoje: Dia = '2026-12-27'): Base {
  const b = baseVazia()
  const inicio = somarDias(hoje, -letras.length)
  const ids = Array.from({ length: 10 }, (_, i) => comHabito(b, { nome: `H${i}`, criadoEm: inicio }).id)
  ;[...letras].forEach((letra, i) => {
    const dia = somarDias(inicio, i)
    const feitos = { M: 7, V: 3, F: 0, N: 0 }[letra]!
    ids.slice(0, feitos).forEach((h) => registrar(b, h, dia))
    if (letra !== 'N') return
    for (const h of ids) {
      const v = { habitoId: h, meta: 1, metaMinima: 1, frequencia: 'diaria' as const }
      b.versoes.push({ ...v, id: id(), desde: dia, estado: 'pausado' }, { ...v, id: id(), desde: somarDias(dia, 1), estado: 'ativo' })
    }
  })
  return b
}
