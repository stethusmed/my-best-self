import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../dados/banco'
import { lerArquivoHabitos, type LeituraHabitos } from '../../dados/importarHabitos'
import { lerBase } from '../../dados/operacoes'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import { ativosEm } from '../../regras/habitos'
import { percentualEm } from '../../regras/jogo'
import { Cabecalho } from '../../ui/Cabecalho'
import { Cartao } from '../../ui/Cartao'
import { Icone } from '../../ui/Icone'
import { useRota } from '../../ui/Navegacao'
import { SeletorArquivo } from '../../ui/SeletorArquivo'
import { plural, PreviaHabitos } from '../abertura/PreviaHabitos'
import { FormHabito } from './FormHabito'
import { ListaHabitos } from './ListaHabitos'
import { SecaoAparencia } from './SecaoAparencia'
import { SecaoBackup } from './SecaoBackup'
import { SecaoLembretes } from './SecaoLembretes'

const PERCENTUAIS = Array.from({ length: 19 }, (_, i) => 10 + i * 5)

export function Voltar({ para, nome }: { para: string; nome: string }) {
  return <a className="voltar" href={para}><Icone nome="chevron_left" />{nome}</a>
}

function SecaoHabitos() {
  const hoje = usarHoje()
  const base = useLiveQuery(lerBase)
  const salvar = usarSalvar()
  const [leitura, setLeitura] = useState<LeituraHabitos | null>(null)
  const [erro, setErro] = useState('')
  if (!base) return null
  const diarios = ativosEm(base, hoje, 'diaria').length
  const percentual = percentualEm(base, hoje)
  return (
    <section className="bloco">
      <h2>Hábitos</h2>
      <a className="cartao linha item-link" href="#ajustes/habitos">
        <span className="cresce"><strong>Gerenciar hábitos</strong><span className="pequeno suave">{plural(ativosEm(base, hoje).length, 'ativo', 'ativos')}</span></span>
        <Icone nome="chevron_right" />
      </a>
      <Cartao className="pilha">
        <label className="campo">Meta diária
          <select value={percentual} onChange={(e) => salvar(async () => { await db.percentuais.put({ desde: hoje, percentual: Number(e.target.value) }) })}>
            {PERCENTUAIS.map((p) => <option key={p} value={p}>{p}%</option>)}
          </select>
        </label>
        <p className="pequeno suave">{diarios > 0 && `Hoje são ${Math.ceil((diarios * percentual) / 100)} de ${diarios} hábitos diários, valendo a versão mínima. `}Mudar vale a partir de hoje.</p>
      </Cartao>
      {leitura
        ? <PreviaHabitos leitura={leitura} hoje={hoje} aoTerminar={() => setLeitura(null)} aoCancelar={() => setLeitura(null)} />
        : <SeletorArquivo rotulo="Importar lista de hábitos" icone="add_box" aoLer={(t) => {
            const r = lerArquivoHabitos(t, base.habitos)
            setErro(r.ok ? '' : r.erro)
            if (r.ok) setLeitura(r)
          }} />}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </section>
  )
}

export function TelaAjustes() {
  const [, detalhe] = useRota()
  if (detalhe === 'habitos') return <main><Voltar para="#ajustes" nome="Ajustes" /><Cabecalho titulo="Hábitos" /><ListaHabitos /></main>
  if (detalhe && detalhe !== 'backup') {
    const novo = detalhe === 'novo'
    return <main><Voltar para="#ajustes/habitos" nome="Hábitos" /><Cabecalho titulo={novo ? 'Novo hábito' : 'Editar hábito'} /><FormHabito key={detalhe} id={novo ? undefined : detalhe} /></main>
  }
  return (
    <main>
      <Cabecalho titulo="Ajustes" detalhe="Do seu jeito" />
      {detalhe === 'backup' && <SecaoBackup />}
      <SecaoHabitos />
      <SecaoLembretes />
      {detalhe !== 'backup' && <SecaoBackup />}
      <SecaoAparencia />
    </main>
  )
}
