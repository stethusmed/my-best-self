import { useEffect, useState } from 'react'
import { Icone, type NomeIcone } from './Icone'

export type Aba = 'hoje' | 'trilha' | 'historico' | 'ferramentas' | 'ajustes' | 'perfil'

const ABAS: [Aba, string, NomeIcone][] = [
  ['hoje', 'Hoje', 'today'], ['trilha', 'Trilha', 'route'], ['historico', 'Histórico', 'calendar_month'],
  ['ferramentas', 'Ferramentas', 'spa'], ['ajustes', 'Ajustes', 'tune'],
]

/** O hash é `#aba` ou `#aba/detalhe`. */
export function useRota(): [Aba, string | undefined] {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const ouvir = () => { setHash(location.hash); window.scrollTo?.(0, 0) }
    addEventListener('hashchange', ouvir)
    return () => removeEventListener('hashchange', ouvir)
  }, [])
  const [aba, detalhe] = hash.slice(1).split('/')
  return [aba === 'perfil' ? aba : ABAS.find(([a]) => a === aba)?.[0] ?? 'hoje', detalhe]
}

export function Navegacao({ atual }: { atual: Aba }) {
  return (
    <nav className="navegacao" aria-label="Principal">
      {ABAS.map(([aba, nome, icone]) => (
        <a key={aba} href={`#${aba}`} aria-current={aba === atual ? 'page' : undefined}>
          <Icone nome={icone} /><span>{nome}</span>
        </a>
      ))}
    </nav>
  )
}
