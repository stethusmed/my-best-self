import type { Base, Dia } from '../tipos'
import { diaDaSemana, inicioSemana, intervalo, somarDias } from './datas'
import { ativosEm, resultadoNoDia, versaoEm } from './habitos'

/** De 0 a 1; `null` quando o hábito não esteve ativo no período. */
export function constancia(base: Base, habitoId: string, de: Dia, ate: Dia): number | null {
  let feitos = 0
  let esperados = 0
  let semana = ''
  let sessoes = 0
  for (const dia of intervalo(de, ate)) {
    const v = versaoEm(base, habitoId, dia)
    if (v?.estado !== 'ativo') continue
    const feito = resultadoNoDia(base, habitoId, dia) !== 'nada'
    if (v.frequencia === 'diaria') {
      esperados++
      if (feito) feitos++
      continue
    }
    const vezes = v.vezesPorSemana ?? 1
    if (inicioSemana(dia) !== semana) { semana = inicioSemana(dia); sessoes = 0 }
    esperados += vezes / 7
    // Sessões além da meta não compensam outra semana.
    if (feito && sessoes < vezes) { sessoes++; feitos++ }
  }
  return esperados ? Math.min(1, feitos / esperados) : null
}

/** Média por dia da semana dos hábitos diários cumpridos, de segunda a domingo. */
export function porDiaDaSemana(base: Base, de: Dia, ate: Dia): (number | null)[] {
  const soma = Array.from({ length: 7 }, () => ({ feitos: 0, total: 0 }))
  for (const dia of intervalo(de, ate)) {
    const s = soma[diaDaSemana(dia)]
    for (const h of ativosEm(base, dia, 'diaria')) {
      s.total++
      if (resultadoNoDia(base, h.id, dia) !== 'nada') s.feitos++
    }
  }
  return soma.map((s) => (s.total ? s.feitos / s.total : null))
}

export interface Sugestao { habitoId: string; tipo: 'reduzir' | 'semanal' }

export function sugestoesDeAjuste(base: Base, hoje: Dia): Sugestao[] {
  const atual = inicioSemana(hoje)
  const semanas = [somarDias(atual, -14), somarDias(atual, -7)]
  return ativosEm(base, hoje)
    .filter((h) => semanas.every((s) => {
      const fim = somarDias(s, 6)
      if (!intervalo(s, fim).every((d) => versaoEm(base, h.id, d)?.estado === 'ativo')) return false
      return constancia(base, h.id, s, fim)! < 0.4
    }))
    .map((h) => {
      const v = versaoEm(base, h.id, hoje)!
      return { habitoId: h.id, tipo: h.tipo === 'check' && v.frequencia === 'diaria' ? 'semanal' : 'reduzir' }
    })
}
