import type { Dia } from '../tipos'

const dois = (n: number) => String(n).padStart(2, '0')

export function diaLocal(d: Date): Dia {
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
}

/** Meio-dia local, para que a conta nunca escorregue de dia. */
export function paraData(dia: Dia): Date {
  const [a, m, d] = dia.split('-').map(Number)
  return new Date(a, m - 1, d, 12)
}

export function somarDias(dia: Dia, n: number): Dia {
  const d = paraData(dia)
  d.setDate(d.getDate() + n)
  return diaLocal(d)
}

/** 0 = segunda, 6 = domingo. */
export function diaDaSemana(dia: Dia): number {
  return (paraData(dia).getDay() + 6) % 7
}

export function inicioSemana(dia: Dia): Dia {
  return somarDias(dia, -diaDaSemana(dia))
}

export function diasEntre(a: Dia, b: Dia): number {
  return Math.round((paraData(b).getTime() - paraData(a).getTime()) / 86_400_000)
}

/** Todos os dias de `a` até `b`, incluindo os dois. */
export function intervalo(a: Dia, b: Dia): Dia[] {
  return Array.from({ length: Math.max(0, diasEntre(a, b) + 1) }, (_, i) => somarDias(a, i))
}

export function diaValido(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && diaLocal(paraData(s)) === s
}

export function minutosDoDia(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

/** Minutos dormidos; `null` quando as horas são iguais. */
export function duracaoSono(dormiu: string, acordou: string): number | null {
  const min = (minutosDoDia(acordou) - minutosDoDia(dormiu) + 1440) % 1440
  return min || null
}
