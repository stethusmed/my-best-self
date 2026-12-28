import type { Base, Dia, Frequencia, Habito, Resultado, VersaoHabito } from '../tipos'

interface Indice { valores: Map<string, Map<Dia, number>>; versoes: Map<string, VersaoHabito[]> }

const indices = new WeakMap<Base, Indice>()

/** Tira o erro de ponto flutuante das somas: 0,7 + 0,1 precisa alcançar 0,8. */
export const semRuido = (n: number) => Math.round(n * 1e6) / 1e6

/** Agrupa registros e versões uma vez por base. A base é tratada como imutável depois disso. */
function indice(base: Base): Indice {
  let i = indices.get(base)
  if (i) return i
  i = { valores: new Map(), versoes: new Map() }
  const total = new Map(base.habitos.map((h) => [h.id, h.incluidoEm]))
  const somar = (id: string, dia: Dia, valor: number) => {
    let dias = i!.valores.get(id)
    if (!dias) i!.valores.set(id, (dias = new Map()))
    dias.set(dia, semRuido((dias.get(dia) ?? 0) + valor))
  }
  for (const r of base.registros) {
    somar(r.habitoId, r.data, r.valor)
    const pai = total.get(r.habitoId)
    if (pai) somar(pai, r.data, r.valor)
  }
  for (const v of [...base.versoes].sort((a, b) => a.desde.localeCompare(b.desde))) {
    const lista = i.versoes.get(v.habitoId)
    if (lista) lista.push(v)
    else i.versoes.set(v.habitoId, [v])
  }
  indices.set(base, i)
  return i
}

export function versaoEm(base: Base, habitoId: string, dia: Dia): VersaoHabito | undefined {
  return indice(base).versoes.get(habitoId)?.findLast((v) => v.desde <= dia)
}

export function valorNoDia(base: Base, habitoId: string, dia: Dia): number {
  return indice(base).valores.get(habitoId)?.get(dia) ?? 0
}

export function resultado(valor: number, versao: Pick<VersaoHabito, 'meta' | 'metaMinima'>): Resultado {
  if (valor >= versao.meta) return 'completa'
  return valor >= versao.metaMinima ? 'minima' : 'nada'
}

export function resultadoNoDia(base: Base, habitoId: string, dia: Dia): Resultado {
  const v = versaoEm(base, habitoId, dia)
  return v ? resultado(valorNoDia(base, habitoId, dia), v) : 'nada'
}

export function ativosEm(base: Base, dia: Dia, frequencia?: Frequencia): Habito[] {
  return base.habitos.filter((h) => {
    const v = versaoEm(base, h.id, dia)
    return v?.estado === 'ativo' && (!frequencia || v.frequencia === frequencia)
  })
}

/** A data da versão mais antiga, ou `undefined` sem hábitos. */
export function primeiroUso(base: Base): Dia | undefined {
  return base.versoes.reduce<Dia | undefined>((a, v) => (!a || v.desde < a ? v.desde : a), undefined)
}
