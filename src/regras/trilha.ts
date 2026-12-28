import type { Dia } from '../tipos'
import type { Jogo } from './jogo'

export const PASSOS_POR_MARCO = 7
const NOMES = [
  'Primeira luz', 'Clareira', 'Riacho', 'Campo de lavanda', 'Bosque', 'Ponte de pedra', 'Mirante', 'Lagoa', 'Vale das estrelas', 'Copa das árvores',
]

export interface Marco { nome: string; passos: { tipo: 'meta' | 'volta' | 'futuro'; dia?: Dia }[]; estado: 'concluido' | 'atual' | 'futuro'; concluidoEm?: Dia }

function romano(n: number): string {
  let s = ''
  for (const [v, l] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as const) while (n >= v) { s += l; n -= v }
  return s
}

const nomeDoMarco = (i: number) => {
  const volta = Math.floor(i / NOMES.length)
  return NOMES[i % NOMES.length] + (volta ? ` ${romano(volta + 1)}` : '')
}

/** Os marcos concluídos, o atual e o próximo. */
export function marcos(jogo: Jogo): Marco[] {
  const passos = jogo.dias
    .filter((d) => d.situacao === 'meta' || d.situacao === 'volta')
    .map((d) => ({ tipo: d.voltaCumprida ? 'volta' as const : 'meta' as const, dia: d.dia }))
  const atual = Math.floor(passos.length / PASSOS_POR_MARCO)
  return Array.from({ length: atual + 2 }, (_, i) => {
    const feitos = passos.slice(i * PASSOS_POR_MARCO, (i + 1) * PASSOS_POR_MARCO)
    return {
      nome: nomeDoMarco(i),
      passos: Array.from({ length: PASSOS_POR_MARCO }, (_, n) => feitos[n] ?? { tipo: 'futuro' as const }),
      estado: i < atual ? 'concluido' : i === atual ? 'atual' : 'futuro',
      concluidoEm: feitos[PASSOS_POR_MARCO - 1]?.dia,
    }
  })
}
