import { useState } from 'react'
import { lerArquivoHabitos, type LeituraHabitos } from '../../dados/importarHabitos'
import { usarHoje } from '../../estado/usarHoje'
import { Botao } from '../../ui/Botao'
import { Icone } from '../../ui/Icone'
import { Lumi } from '../../ui/Lumi'
import { SeletorArquivo } from '../../ui/SeletorArquivo'
import { usarRestauracao } from '../ajustes/usarRestauracao'
import { PreviaHabitos } from './PreviaHabitos'

export function Comecar({ aoCriar }: { aoCriar(): void }) {
  const hoje = usarHoje()
  const [leitura, setLeitura] = useState<LeituraHabitos | null>(null)
  const [erro, setErro] = useState('')
  const { ler, painel } = usarRestauracao()
  return (
    <main>
      <div className="centro centro-topo">
        <Lumi humor="acolhendo" tamanho={96} />
        <h1>{leitura ? 'Confira antes de adicionar' : 'Como você quer começar?'}</h1>
        {!leitura && <p className="suave">Eu sou a Lumi. Seus dados ficam só neste aparelho.</p>}
      </div>
      {leitura ? <PreviaHabitos leitura={leitura} hoje={hoje} aoTerminar={() => { location.hash = 'hoje' }} aoCancelar={() => setLeitura(null)} /> : <>
        <SeletorArquivo rotulo="Importar meus hábitos" icone="add_box" variante="primario" aoLer={(texto) => {
          const r = lerArquivoHabitos(texto, [])
          setErro(r.ok ? '' : r.erro)
          if (r.ok) setLeitura(r)
        }} />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <SeletorArquivo rotulo="Restaurar um backup" icone="event_repeat" aoLer={ler} />
        {painel}
        <Botao variante="neutro" onClick={aoCriar}><Icone nome="add" />Criar do zero</Botao>
      </>}
    </main>
  )
}
