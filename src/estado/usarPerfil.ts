import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db, lerConfig } from '../dados/banco'
import { avatarValido, nomeValido } from '../regras/avatar'
import { FAMILIAS, progressoFamilia, vinculosValidos } from '../regras/conquistas'
import type { Dia } from '../tipos'
import { usarJogo } from './usarJogo'

/** `avatar` é `null` até a pessoa criar o seu. */
export function usarPerfil() {
  return useLiveQuery(async () => ({ avatar: avatarValido(await lerConfig('avatar')), nome: nomeValido(await lerConfig('nome')) }))
}

export function usarConquistas(hoje: Dia) {
  const dados = usarJogo(hoje)
  const salvo = useLiveQuery(async () => ({ ganhas: await db.conquistas.toArray(), vinculos: vinculosValidos(await lerConfig('vinculos')) }))
  return useMemo(() => {
    if (!dados || !salvo) return undefined
    const dias = new Map(salvo.ganhas.map((c) => [c.id, c.dia]))
    const familias = FAMILIAS.map((familia) => ({ familia, progresso: progressoFamilia(familia, { ...dados, hoje, vinculos: salvo.vinculos }, new Set(dias.keys())) }))
    return { ...dados, vinculos: salvo.vinculos, dias, familias, niveis: familias.reduce((s, f) => s + f.progresso.nivel, 0) }
  }, [dados, salvo, hoje])
}
