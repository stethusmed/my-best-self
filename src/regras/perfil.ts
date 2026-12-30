import type { Base, Dia } from '../tipos'
import { diaDaSemana } from './datas'
import { primeiroUso, resultadoNoDia } from './habitos'
import type { Jogo } from './jogo'

export const DIAS_DA_MEDALHA = 20
export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

const ESTAGIOS: [number, string][] = [[20, 'Árvore florida'], [13, 'Árvore jovem'], [8, 'Muda'], [4, 'Broto'], [1, 'Semente']]
export const estagio = (nivel: number) => ESTAGIOS.find(([de]) => nivel >= de)![1]

/** Hábitos que chegaram pelo menos à mínima, para cada dia do jogo. */
const feitosPorDia = (base: Base, jogo: Jogo) =>
  jogo.dias.map((d) => ({ dia: d.dia, xp: d.xp, feitos: base.habitos.filter((h) => resultadoNoDia(base, h.id, d.dia) !== 'nada').length }))

export const habitosConcluidos = (base: Base, jogo: Jogo) => feitosPorDia(base, jogo).reduce((s, d) => s + d.feitos, 0)

export interface Recordes {
  ofensiva?: { dias: number; dia: Dia }
  /** Só semanas inteiras, de segunda a domingo, já encerradas. */
  semana?: { segunda: Dia; feitos: number; total: number }
  dia?: { dia: Dia; feitos: number; xp: number }
}

export function recordes(base: Base, jogo: Jogo): Recordes {
  const r: Recordes = {}
  const auge = jogo.recorde > 0 && jogo.dias.find((d) => d.ofensiva === jogo.recorde)
  if (auge) r.ofensiva = { dias: jogo.recorde, dia: auge.dia }

  for (let i = 0; i + 7 < jogo.dias.length; i++) {
    if (diaDaSemana(jogo.dias[i].dia) !== 0) continue
    const semana = jogo.dias.slice(i, i + 7)
    const feitos = semana.reduce((s, d) => s + d.cumpridos, 0)
    const total = semana.reduce((s, d) => s + d.total, 0)
    // Frações comparadas por multiplicação, para o empate ser exato.
    const diferenca = r.semana ? feitos * r.semana.total - r.semana.feitos * total : feitos
    if (feitos > 0 && (diferenca > 0 || (diferenca === 0 && feitos > r.semana!.feitos))) r.semana = { segunda: semana[0].dia, feitos, total }
  }

  for (const d of feitosPorDia(base, jogo))
    if (d.feitos > (r.dia?.feitos ?? 0) || (r.dia && d.feitos === r.dia.feitos && d.xp > r.dia.xp)) r.dia = d
  return r
}

/** `passada`: mês que terminou sem medalha. `antes`: mês anterior ao primeiro uso. */
export interface Medalha { mes: number; dias: number; estado: 'ganha' | 'andamento' | 'passada' | 'antes' | 'futura' }

export function medalhasDoAno(base: Base, jogo: Jogo, ano: number): Medalha[] {
  const hoje = jogo.hoje.dia.slice(0, 7)
  const inicio = (primeiroUso(base) ?? jogo.hoje.dia).slice(0, 7)
  return MESES.map((_, mes) => {
    const m = `${ano}-${String(mes + 1).padStart(2, '0')}`
    const dias = jogo.dias.filter((d) => d.dia.startsWith(m) && (d.situacao === 'meta' || d.situacao === 'volta')).length
    const estado = dias >= DIAS_DA_MEDALHA ? 'ganha' : m === hoje ? 'andamento' : m > hoje ? 'futura' : m < inicio ? 'antes' : 'passada'
    return { mes, dias, estado }
  })
}
