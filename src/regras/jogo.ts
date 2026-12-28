import type { Base, DesafioSemana, Dia, Resultado } from '../tipos'
import { intervalo, somarDias } from './datas'
import { ativosEm, primeiroUso, resultadoNoDia, versaoEm } from './habitos'

export type SituacaoDia = 'meta' | 'volta' | 'protegido' | 'falha' | 'neutro' | 'andamento'

export interface ResumoDia {
  dia: Dia
  total: number
  necessarios: number
  cumpridos: number
  xp: number
  situacao: SituacaoDia
  ehDiaDeVolta: boolean
  voltaCumprida: boolean
  ofensiva: number
  protecoes: number
}

export interface Jogo {
  dias: ResumoDia[]
  hoje: ResumoDia
  xpTotal: number
  nivel: number
  xpNoNivel: number
  xpDoNivel: number
  ofensiva: number
  recorde: number
  protecoes: number
  pausa: { ultimoDia: Dia } | null
  passos: number
  voltas: number
}

export const PERCENTUAL_PADRAO = 70
export const XP_DESAFIO = 20
export const JANELA_DE_VOLTA = 3
const MAX_PROTECOES = 2

export function xpDoHabito(r: Resultado): 0 | 5 | 10 {
  return r === 'completa' ? 10 : r === 'minima' ? 5 : 0
}

export function nivelPorXp(xp: number) {
  let nivel = 1
  let xpNoNivel = xp
  let xpDoNivel = 100
  while (xpNoNivel >= xpDoNivel) {
    xpNoNivel -= xpDoNivel
    nivel++
    xpDoNivel += 50
  }
  return { nivel, xpNoNivel, xpDoNivel }
}

export function necessarios(total: number, percentual: number): number {
  return Math.ceil((total * percentual) / 100)
}

export function percentualEm(base: Base, dia: Dia): number {
  let melhor: { desde: Dia; percentual: number } | undefined
  for (const p of base.percentuais) if (p.desde <= dia && (!melhor || p.desde >= melhor.desde)) melhor = p
  return melhor?.percentual ?? PERCENTUAL_PADRAO
}

/** Dias da semana, até hoje, em que o hábito chegou pelo menos à mínima. */
export function diasFeitosNaSemana(base: Base, habitoId: string, segunda: Dia, hoje: Dia): number {
  return intervalo(segunda, somarDias(segunda, 6)).filter((d) => d <= hoje && resultadoNoDia(base, habitoId, d) !== 'nada').length
}

export function progressoDesafio(base: Base, d: DesafioSemana, hoje: Dia) {
  const feito = diasFeitosNaSemana(base, d.habitoId, d.semana, hoje)
  return { feito, alvo: d.alvo, cumprido: feito >= d.alvo }
}

export function calcularJogo(base: Base, hoje: Dia): Jogo {
  const inicio = primeiroUso(base) ?? hoje
  const dias: ResumoDia[] = []
  let ofensiva = 0
  let recorde = 0
  let protecoes = 0
  /** Dias que ainda restam na janela de volta; `null` fora de pausa. */
  let janela: number | null = null
  let ontemFalhou = false

  for (const dia of intervalo(inicio < hoje ? inicio : hoje, hoje)) {
    const diarios = ativosEm(base, dia, 'diaria')
    const total = diarios.length
    const precisa = necessarios(total, percentualEm(base, dia))
    const cumpridos = diarios.filter((h) => resultadoNoDia(base, h.id, dia) !== 'nada').length
    // Conta todos os hábitos, mesmo pausados no dia: pausar não pode tirar XP já ganho.
    const xp = base.habitos.reduce((s, h) => s + xpDoHabito(resultadoNoDia(base, h.id, dia)), 0)
    const ehDiaDeVolta = ontemFalhou && total > 0
    const voltaCumprida = ehDiaDeVolta && cumpridos >= Math.min(3, total)

    let situacao: SituacaoDia
    if (total === 0) situacao = 'neutro'
    else if (cumpridos >= precisa) {
      situacao = 'meta'
      janela = null
      ofensiva++
      recorde = Math.max(recorde, ofensiva)
      if (ofensiva % 7 === 0) protecoes = Math.min(MAX_PROTECOES, protecoes + 1)
    } else if (voltaCumprida) {
      situacao = 'volta'
      janela = null
    } else if (dia === hoje) situacao = 'andamento'
    else if (dia === inicio) situacao = 'neutro'
    else {
      situacao = 'falha'
      if (janela !== null) {
        janela--
        if (janela === 0) { ofensiva = 0; janela = null }
      } else if (ofensiva > 0) {
        if (protecoes > 0) { protecoes--; situacao = 'protegido' } else janela = JANELA_DE_VOLTA
      }
    }
    if (total > 0) ontemFalhou = situacao === 'falha' || situacao === 'protegido'
    dias.push({ dia, total, necessarios: precisa, cumpridos, xp, situacao, ehDiaDeVolta, voltaCumprida, ofensiva, protecoes })
  }

  const doDesafio = base.desafios.filter((d) => d.semana <= hoje && progressoDesafio(base, d, hoje).cumprido).length * XP_DESAFIO
  const xpTotal = dias.reduce((s, d) => s + d.xp, 0) + doDesafio
  return {
    dias, hoje: dias.at(-1)!, xpTotal, ...nivelPorXp(xpTotal), ofensiva, recorde, protecoes,
    pausa: janela === null ? null : { ultimoDia: somarDias(hoje, janela - 1) },
    passos: dias.filter((d) => d.situacao === 'meta' || d.situacao === 'volta').length,
    voltas: dias.filter((d) => d.voltaCumprida).length,
  }
}

export function vezesNaSemana(base: Base, habitoId: string, dia: Dia): number {
  return versaoEm(base, habitoId, dia)?.vezesPorSemana ?? 1
}
