import type { Base, BemEstar, Dia } from '../tipos'
import { diaDaSemana, inicioSemana, intervalo, paraData, somarDias } from './datas'
import { valorNoDia } from './habitos'
import type { Jogo } from './jogo'

/** XP dos hábitos por semana. Não inclui o dos desafios. */
export function xpPorSemana(jogo: Pick<Jogo, 'dias'>): { semana: Dia; xp: number }[] {
  const semanas = new Map<Dia, number>()
  for (const d of jogo.dias) semanas.set(inicioSemana(d.dia), (semanas.get(inicioSemana(d.dia)) ?? 0) + d.xp)
  return [...semanas].map(([semana, xp]) => ({ semana, xp }))
}

export interface PontoBemEstar { dia: Dia; sonoMin?: number; humor?: number; energia?: number }

export function serieBemEstar(base: Base, bemEstar: BemEstar[], de: Dia, ate: Dia): PontoBemEstar[] {
  const porDia = new Map(bemEstar.map((b) => [b.dia, b]))
  const sonos = base.habitos.filter((h) => h.tipo === 'sono')
  return intervalo(de, ate).map((dia) => {
    const p: PontoBemEstar = { dia }
    const b = porDia.get(dia)
    const sono = sonos.reduce((s, h) => s + valorNoDia(base, h.id, dia), 0)
    if (sono) p.sonoMin = sono
    if (b?.humor) p.humor = b.humor
    if (b?.energia) p.energia = b.energia
    return p
  })
}

/** Os dias do mês, com `null` nas casas vazias antes do dia 1. A segunda é a primeira coluna. */
export function mesCompleto(dia: Dia): (Dia | null)[] {
  const primeiro = `${dia.slice(0, 8)}01`
  const d = paraData(primeiro)
  const total = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return [...Array<null>(diaDaSemana(primeiro)).fill(null), ...intervalo(primeiro, somarDias(primeiro, total - 1))]
}
