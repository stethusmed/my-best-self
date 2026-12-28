import type { Base, Dia } from '../tipos'
import { diaDaSemana, inicioSemana, intervalo, somarDias } from './datas'
import { primeiroUso, resultadoNoDia, versaoEm } from './habitos'
import { diasFeitosNaSemana, vezesNaSemana } from './jogo'

export interface SituacaoSemanal { sessoes: number; meta: number; exigeHoje: boolean; aindaPossivel: number; ofensiva: number; pausada: boolean }

export function situacaoSemanal(base: Base, habitoId: string, hoje: Dia): SituacaoSemanal {
  const atual = inicioSemana(hoje)
  const meta = vezesNaSemana(base, habitoId, hoje)
  const sessoes = diasFeitosNaSemana(base, habitoId, atual, hoje)
  const feitoHoje = resultadoNoDia(base, habitoId, hoje) !== 'nada'
  const diasLivres = 7 - diaDaSemana(hoje) - (feitoHoje ? 1 : 0)
  const faltam = meta - sessoes

  let ofensiva = 0
  let pausada = false
  for (let s = inicioSemana(primeiroUso(base) ?? hoje); s <= atual; s = somarDias(s, 7)) {
    const fim = s === atual ? hoje : somarDias(s, 6)
    if (versaoEm(base, habitoId, fim)?.frequencia !== 'semanal') continue
    if (diasFeitosNaSemana(base, habitoId, s, hoje) >= vezesNaSemana(base, habitoId, fim)) {
      ofensiva++
      pausada = false
    } else if (s !== atual && intervalo(s, fim).every((d) => versaoEm(base, habitoId, d)?.estado === 'ativo')) {
      if (pausada) ofensiva = 0
      pausada = !pausada && ofensiva > 0
    }
  }
  return {
    sessoes, meta, ofensiva, pausada,
    exigeHoje: !feitoHoje && faltam > 0 && faltam >= diasLivres,
    aindaPossivel: Math.max(sessoes, Math.min(meta, sessoes + diasLivres)),
  }
}
