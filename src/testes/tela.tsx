import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { db } from '../dados/banco'
import { criarHabito, type DadosHabito } from '../dados/operacoes'
import type { Dia } from '../tipos'
import { ProvedorAviso } from '../ui/Aviso'

export const renderizar = (x: ReactNode) => render(<ProvedorAviso>{x}</ProvedorAviso>)

/** Congela só o relógio; os temporizadores continuam reais para o banco funcionar. */
export function relogio(iso: string) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(iso))
}

export async function limparBanco() {
  await db.delete()
  await db.open()
}

export const criar = (nome: string, desde: Dia, d: Partial<DadosHabito> = {}) =>
  criarHabito({ nome, tipo: 'check', periodo: 'tarde', situacao: 'novo', meta: 1, metaMinima: 1, frequencia: 'diaria', ...d }, desde)

export const duracao = (meta: number, metaMinima: number) => ({ tipo: 'duracao' as const, unidade: 'min', meta, metaMinima })
