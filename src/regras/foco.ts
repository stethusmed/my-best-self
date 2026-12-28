import type { Timer } from '../tipos'

const MINUTO = 60_000
const LIMITE_SEM_CONFIRMAR = 240 * MINUTO

/** Calculado pelos horários, para continuar certo com a tela bloqueada ou o app fechado. */
export function decorridoMs(t: Timer, agora: number): number {
  return Math.max(0, (t.pausadoEm ?? agora) - t.inicio - t.pausasMs)
}
export const minutosDe = (t: Timer, agora: number) => Math.floor(decorridoMs(t, agora) / MINUTO)
export const precisaConfirmar = (t: Timer, agora: number) => decorridoMs(t, agora) > LIMITE_SEM_CONFIRMAR

/** 01:05 ou 1:02:05 */
export function relogio(ms: number): string {
  const s = Math.floor(ms / 1000)
  const dois = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(s / 3600)
  return `${h ? `${h}:` : ''}${dois(Math.floor(s / 60) % 60)}:${dois(s % 60)}`
}
