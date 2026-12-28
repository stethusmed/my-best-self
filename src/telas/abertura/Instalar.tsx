import { useState } from 'react'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { Icone } from '../../ui/Icone'
import { Lumi } from '../../ui/Lumi'

export function Instalar({ aoContinuar }: { aoContinuar(): void }) {
  const [aviso, setAviso] = useState(false)
  return (
    <main>
      <div className="centro centro-topo">
        <Lumi humor="acolhendo" tamanho={96} />
        <h1>Coloque o app na Tela de Início</h1>
        <p className="suave">Assim ele abre em tela cheia, funciona sem internet e guarda seus registros com mais segurança.</p>
      </div>
      <Cartao>
        <ol className="passos">
          <li><Icone nome="ios_share" /><span>No Safari, toque em <strong>Compartilhar</strong>. Se não aparecer, toque antes em <strong>•••</strong>.</span></li>
          <li><Icone nome="add_box" /><span>Escolha <strong>Adicionar à Tela de Início</strong>.</span></li>
          <li><Icone nome="check_circle" /><span>Deixe <strong>Abrir como App da Web</strong> ligado e toque em <strong>Adicionar</strong>.</span></li>
          <li><Icone nome="today" /><span>Abra o app pelo ícone novo e comece por lá.</span></li>
        </ol>
      </Cartao>
      {aviso ? (
        <Cartao className="pilha">
          <p role="alert">O que você registrar aqui no navegador fica separado: os dados não vão para o app instalado, a não ser por um backup. O Safari também pode apagá-los depois de alguns dias sem uso.</p>
          <Botao variante="neutro" onClick={aoContinuar}>Entendi, continuar aqui</Botao>
        </Cartao>
      ) : <Botao variante="texto" onClick={() => setAviso(true)}>Usar mesmo assim</Botao>}
    </main>
  )
}
