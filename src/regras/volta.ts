import type { Base, Dia, Habito } from '../tipos'
import { constancia } from './constancia'
import { diasEntre, somarDias } from './datas'
import { ativosEm, primeiroUso, versaoEm } from './habitos'

/** Estimativa grosseira, em minutos, só para desempatar. */
export function esforco(base: Base, h: Habito, dia: Dia): number {
  return h.tipo === 'duracao' ? versaoEm(base, h.id, dia)!.metaMinima : 2
}

/** Todos os candidatos ao plano de volta, do mais fácil de retomar ao mais difícil. */
export function candidatosVolta(base: Base, hoje: Dia): string[] {
  return ativosEm(base, hoje, 'diaria')
    .filter((h) => h.tipo !== 'sono' && !h.incluidoEm)
    .map((h) => ({ h, c: constancia(base, h.id, somarDias(hoje, -28), somarDias(hoje, -1)) ?? -1, e: esforco(base, h, hoje) }))
    .sort((a, b) =>
      b.c - a.c
      || (a.c === -1 ? Number(b.h.situacao === 'retomada') - Number(a.h.situacao === 'retomada') : 0)
      || a.e - b.e
      || a.h.ordem - b.h.ordem)
    .map(({ h }) => h.id)
}

export function sugerirVolta(base: Base, hoje: Dia): string[] {
  return candidatosVolta(base, hoje).slice(0, 3)
}

/** Dias completos seguidos sem registro, até ontem. */
export function diasSemRegistro(base: Base, hoje: Dia): number {
  const inicio = primeiroUso(base)
  if (!inicio) return 0
  let ultimo = somarDias(inicio, -1)
  for (const r of base.registros) if (r.data > ultimo && r.data < hoje) ultimo = r.data
  return Math.max(0, diasEntre(ultimo, hoje) - 1)
}
