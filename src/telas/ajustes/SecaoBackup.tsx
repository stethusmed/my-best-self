import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { montarBackup } from '../../dados/backup'
import { db, gravarConfig, lerConfig } from '../../dados/banco'
import { compartilharArquivo } from '../../dados/compartilhar'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { Icone } from '../../ui/Icone'
import { SeletorArquivo } from '../../ui/SeletorArquivo'
import { TextoParaCopiar } from '../../ui/TextoParaCopiar'
import { usarRestauracao } from './usarRestauracao'

export function SecaoBackup() {
  const hoje = usarHoje()
  // Fica pronto antes do toque, porque o iOS só compartilha direto do gesto.
  const texto = useLiveQuery(() => montarBackup(new Date()))
  const ultimo = useLiveQuery(() => lerConfig<number>('ultimoBackup'))
  const copia = useLiveQuery(() => db.copiaSeguranca.get('ultima'))
  const [passo, setPasso] = useState<'baixado' | 'falhou' | null>(null)
  const salvar = usarSalvar()
  const { ler, painel } = usarRestauracao()

  const marcar = () => { setPasso(null); return salvar(async () => { await gravarConfig('ultimoBackup', Date.now()) }, 'Backup feito') }
  const enviar = async () => {
    const r = await compartilharArquivo(`my-best-self-${hoje}.json`, texto!, 'application/json')
    if (r === 'compartilhado') await marcar()
    else setPasso(r === 'cancelado' ? null : r)
  }
  return (
    <section className="bloco">
      <h2>Backup</h2>
      <Cartao className="pilha">
        <p className="mono">{ultimo ? `Último: ${new Date(ultimo).toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Nenhum backup ainda'}</p>
        <Botao disabled={!texto} onClick={enviar}><Icone nome="ios_share" />Fazer backup agora</Botao>
        {passo === 'baixado' && (
          <div className="pilha" role="alert">
            <p>Conseguiu salvar o arquivo?</p>
            <div className="linha">
              <Botao className="cresce" variante="neutro" onClick={() => setPasso('falhou')}>Não</Botao>
              <Botao className="cresce" variante="suave" onClick={marcar}>Sim, salvei</Botao>
            </div>
          </div>
        )}
        {passo === 'falhou' && <>
          <p role="alert">Copie o texto abaixo e guarde em uma nota ou arquivo.</p>
          <TextoParaCopiar rotulo="Texto do backup" texto={texto ?? ''} />
          <Botao variante="suave" onClick={marcar}>Já guardei</Botao>
        </>}
        <p className="pequeno suave">Guarde em Arquivos ou no Drive. O arquivo não é criptografado e inclui o seu diário. Apagar o ícone do app apaga os dados: só o backup os traz de volta.</p>
      </Cartao>
      <SeletorArquivo rotulo="Restaurar um backup" icone="event_repeat" aoLer={ler} />
      {copia && <Botao variante="texto" onClick={() => ler(copia.texto)}>Desfazer a última restauração</Botao>}
      {painel}
    </section>
  )
}
