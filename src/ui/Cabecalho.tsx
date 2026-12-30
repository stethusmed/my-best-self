import { useState, type ReactNode } from 'react'
import { Icone } from './Icone'
import { Lumi, type HumorLumi } from './Lumi'
import { LinkPerfil } from './Retrato'
import { aplicarTema, temaVisivel } from './tema'

export function Cabecalho({ titulo, detalhe, lado, lumi, perfil }: { titulo: string; detalhe?: string; lado?: ReactNode; lumi?: HumorLumi; perfil?: boolean }) {
  const [tema, setTema] = useState(temaVisivel)
  const outro = tema === 'claro' ? 'escuro' : 'claro'
  return (
    <header className="cabecalho">
      {lumi && <span className="cabecalho-lumi"><Lumi humor={lumi} tamanho={44} /></span>}
      <div className="cabecalho-texto">
        <h1>{titulo}</h1>
        {detalhe && <p>{detalhe}</p>}
      </div>
      {lado}
      {perfil ? <LinkPerfil /> : <button type="button" className="botao-icone redondo" aria-label={`Usar modo ${outro}`} onClick={() => { aplicarTema(outro); setTema(outro) }}>
        <Icone nome={tema === 'claro' ? 'dark_mode' : 'light_mode'} tamanho={20} />
      </button>}
    </header>
  )
}
