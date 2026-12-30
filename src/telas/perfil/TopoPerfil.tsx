import type { ReactNode } from 'react'
import { Icone } from '../../ui/Icone'

export function TopoPerfil({ titulo, para, nome, children }: { titulo: string; para: string; nome: string; children?: ReactNode }) {
  return (
    <header className="cabecalho">
      <a className="botao-icone redondo" href={para} aria-label={`Voltar para ${nome}`}><Icone nome="arrow_back" tamanho={20} /></a>
      <div className="cabecalho-texto"><h1>{titulo}</h1></div>
      {children}
    </header>
  )
}
