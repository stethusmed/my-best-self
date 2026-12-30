import { useEffect } from 'react'
import { Icone } from './Icone'
import { Lumi } from './Lumi'

export interface ItemComemoracao { titulo: string; texto: string }

export function Comemoracao({ itens, aoFechar }: { itens: ItemComemoracao[]; aoFechar(): void }) {
  const ha = itens.length > 0
  useEffect(() => {
    if (!ha) return
    const t = setTimeout(aoFechar, 6000)
    return () => clearTimeout(t)
  }, [ha, itens, aoFechar])
  const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <div className="comemoracao-area" aria-live="polite">
      {ha && (
        <div className="comemoracao">
          {!parado && Array.from({ length: 12 }, (_, i) => <i key={i} className="faisca" style={{ '--angulo': `${i * 30}deg` } as React.CSSProperties} />)}
          <Lumi humor="comemorando" tamanho={64} />
          <ul className="cresce pilha">
            {itens.slice(0, 3).map((x) => <li key={x.titulo}><strong>{x.titulo}</strong><br /><span className="pequeno">{x.texto}</span></li>)}
            {itens.length > 3 && <li className="pequeno">e mais {itens.length - 3}, em Conquistas</li>}
          </ul>
          <button type="button" className="botao-icone" aria-label="Fechar comemoração" onClick={aoFechar}><Icone nome="close" /></button>
        </div>
      )}
    </div>
  )
}
