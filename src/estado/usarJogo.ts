import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { lerBase } from '../dados/operacoes'
import { calcularJogo, type Jogo } from '../regras/jogo'
import type { Base, Dia } from '../tipos'

export function usarJogo(hoje: Dia): { base: Base; jogo: Jogo } | undefined {
  const base = useLiveQuery(lerBase)
  return useMemo(() => (base ? { base, jogo: calcularJogo(base, hoje) } : undefined), [base, hoje])
}
