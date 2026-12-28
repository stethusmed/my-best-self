import type { Habito, Periodo, Tipo } from '../../tipos'

/** Aceita vírgula ou ponto decimal. `null` se não for um número maior que zero. */
export function lerValor(texto: string): number | null {
  const t = texto.trim()
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(t)) return null
  return Number(t.replace(',', '.')) || null
}

export function periodoAtual(hora: number): Periodo {
  return hora < 12 ? 'manhã' : hora < 18 ? 'tarde' : 'noite'
}

export function somasRapidas(tipo: Tipo, unidade: string | undefined, meta: number): number[] {
  if (tipo !== 'quantidade' && tipo !== 'duracao') return []
  const opcoes = tipo === 'duracao' ? [5, 15] : unidade?.toLowerCase() === 'ml' ? [200, 500] : [1, 5]
  return opcoes.filter((n) => n < meta)
}

export const numero = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

export function horas(min: number): string {
  const m = Math.round(min)
  return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`
}

export function formatarValor(h: Pick<Habito, 'tipo' | 'unidade'>, valor: number): string {
  if (h.tipo === 'sono') return horas(valor)
  return h.unidade ? `${numero(valor)} ${h.unidade}` : numero(valor)
}

/** "8 de 20 min" */
export function progresso(h: Pick<Habito, 'tipo' | 'unidade'>, valor: number, meta: number): string {
  return h.tipo === 'sono' ? `${horas(valor)} de ${horas(meta)}` : `${numero(valor)} de ${formatarValor(h, meta)}`
}
