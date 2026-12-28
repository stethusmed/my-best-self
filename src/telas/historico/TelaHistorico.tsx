import { useLiveQuery } from 'dexie-react-hooks'
import { lazy, Suspense, useState } from 'react'
import { db } from '../../dados/banco'
import { usarHoje } from '../../estado/usarHoje'
import { usarJogo } from '../../estado/usarJogo'
import { constancia } from '../../regras/constancia'
import { somarDias } from '../../regras/datas'
import { versaoEm } from '../../regras/habitos'
import { Barra } from '../../ui/Barra'
import { Cabecalho } from '../../ui/Cabecalho'
import { Cartao } from '../../ui/Cartao'
import { Calendario } from './Calendario'

const Graficos = lazy(() => import('./Graficos'))
const PERIODOS: [string, number][] = [['4 semanas', 28], ['12 semanas', 84], ['Tudo', Infinity]]

export function TelaHistorico() {
  const hoje = usarHoje()
  const dados = usarJogo(hoje)
  const bemEstar = useLiveQuery(() => db.bemEstar.toArray())
  const [dias, setDias] = useState(28)
  if (!dados || !bemEstar) return <main aria-busy="true" />
  const { base, jogo } = dados
  const inicio = jogo.dias[0].dia
  // O dia de hoje ainda não acabou, então só entra quando é o único.
  const ate = inicio === hoje ? hoje : somarDias(hoje, -1)
  const recorte = dias === Infinity ? inicio : somarDias(ate, 1 - dias)
  const de = recorte > inicio ? recorte : inicio
  const lista = base.habitos
    .filter((h) => versaoEm(base, h.id, hoje)?.estado !== 'arquivado')
    .map((h) => ({ h, c: constancia(base, h.id, de, ate), semanal: versaoEm(base, h.id, hoje)?.frequencia === 'semanal' }))
    .filter((x) => x.c !== null)
    .sort((a, b) => b.c! - a.c! || a.h.ordem - b.h.ordem)

  return (
    <main>
      <Cabecalho titulo="Histórico" detalhe="O que você já construiu" />
      <Calendario jogo={jogo} base={base} hoje={hoje} />
      <section className="bloco">
        <h2>Constância</h2>
        <div className="segmentos" role="group" aria-label="Período">
          {PERIODOS.map(([nome, n]) => <button key={nome} type="button" aria-pressed={dias === n} onClick={() => setDias(n)}>{nome}</button>)}
        </div>
        {lista.length > 0 && (
          <Cartao className="pilha constancia">
            <h3>Por hábito</h3>
            {lista.map(({ h, c, semanal }) => (
              <div key={h.id}>
                <div className="linha entre pequeno"><span>{h.nome}{semanal && <span className="suave"> (semanal)</span>}</span><span className="mono">{Math.round(c! * 100)}%</span></div>
                <Barra valor={c!} maximo={1} rotulo={`Constância de ${h.nome}`} />
              </div>
            ))}
            <p className="pequeno suave">Conta a versão mínima. O dia de hoje entra amanhã.</p>
          </Cartao>
        )}
        <Suspense fallback={<Cartao aria-busy="true"><p className="suave">Desenhando os gráficos</p></Cartao>}>
          <Graficos base={base} jogo={jogo} bemEstar={bemEstar} de={de} ate={ate} />
        </Suspense>
      </section>
    </main>
  )
}
