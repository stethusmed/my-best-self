import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../dados/banco'
import { registrarNivel } from '../../dados/operacoes'
import { usarSalvar } from '../../estado/usarSalvar'
import { resultadoNoDia, versaoEm } from '../../regras/habitos'
import type { Jogo } from '../../regras/jogo'
import { candidatosVolta, sugerirVolta } from '../../regras/volta'
import type { Base, Dia } from '../../tipos'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { Icone } from '../../ui/Icone'
import { Lumi } from '../../ui/Lumi'
import { formatarValor } from './valor'

export function DiaDaVolta({ base, jogo, dia, aoVerTodos, ontem }: { base: Base; jogo: Jogo; dia: Dia; aoVerTodos(): void; ontem: React.ReactNode }) {
  const plano = useLiveQuery(() => db.planosVolta.get(dia).then((p) => p ?? null), [dia])
  const salvar = usarSalvar()
  if (plano === undefined) return null
  const ativos = new Set(candidatosVolta(base, dia))
  const escolhidos = plano?.habitoIds.filter((id) => ativos.has(id)) ?? []
  const ids = [...escolhidos, ...sugerirVolta(base, dia).filter((id) => !escolhidos.includes(id))].slice(0, 3)
  const outros = [...ativos].filter((id) => !ids.includes(id) && resultadoNoDia(base, id, dia) === 'nada')
  const alvo = Math.min(3, jogo.hoje.total)

  const trocar = (id: string) => {
    // Vai para o próximo da lista depois do atual, dando a volta no fim.
    const ordem = [...ativos]
    const seguinte = outros.find((o) => ordem.indexOf(o) > ordem.indexOf(id)) ?? outros[0]
    salvar(async () => { await db.planosVolta.put({ dia, habitoIds: ids.map((x) => (x === id ? seguinte : x)) }) })
  }

  if (jogo.hoje.voltaCumprida) return (
    <main className="centro">
      <Lumi humor="comemorando" tamanho={144} />
      <h1>Você voltou!</h1>
      <p>{jogo.ofensiva > 0 ? `Sua ofensiva de ${jogo.ofensiva} continua. ` : ''}Voltar é a parte mais difícil, e você fez.</p>
      <Botao onClick={aoVerTodos}>Continuar o dia</Botao>
    </main>
  )

  return (
    <main>
      {jogo.pausa && <p className="pilula pilula-fogo"><Icone nome="pause_circle" tamanho={20} />Ofensiva de {jogo.ofensiva} em pausa</p>}
      <div className="centro centro-topo">
        <Lumi humor="acolhendo" tamanho={96} />
        <h1>Hoje {alvo === 1 ? 'basta 1' : `bastam ${alvo}`}</h1>
        <p className="suave">Bom te ver de volta. Versões pequenas, sem pressa. Quaisquer {alvo} contam.</p>
        <p className="mono" role="status">{jogo.hoje.cumpridos} de {alvo}</p>
      </div>
      {ids.map((id) => {
        const h = base.habitos.find((x) => x.id === id)!
        const v = versaoEm(base, id, dia)!
        const feito = resultadoNoDia(base, id, dia) !== 'nada'
        return (
          <Cartao key={id} className="linha">
            <div className="cresce">
              <p className="rotulo destaque">Versão mínima</p>
              <h2 className="titulo-cartao">{h.nome}</h2>
              {h.tipo !== 'check' && <p className="mono suave">{formatarValor(h, v.metaMinima)}</p>}
            </div>
            {feito ? <span className="marca marca-completa"><Icone nome="check" tamanho={16} rotulo={`${h.nome} feito`} /></span> : <>
              {outros.length > 0 && <button type="button" className="botao-icone" aria-label={`Trocar ${h.nome}`} onClick={() => trocar(id)}><Icone nome="swap_horiz" /></button>}
              <Botao aria-label={`Feito: ${h.nome}`} onClick={() => salvar(() => registrarNivel(id, dia, 'minima'), `${h.nome}: feito`)}>Feito</Botao>
            </>}
          </Cartao>
        )
      })}
      <Botao variante="texto" onClick={aoVerTodos}>ver todos os hábitos</Botao>
      {ontem}
    </main>
  )
}
