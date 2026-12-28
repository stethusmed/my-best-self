import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../dados/banco'
import { usarHoje } from '../../estado/usarHoje'
import { usarJogo } from '../../estado/usarJogo'
import { CONQUISTAS } from '../../regras/conquistas'
import { inicioSemana, paraData } from '../../regras/datas'
import { progressoDesafio, XP_DESAFIO } from '../../regras/jogo'
import { marcos, PASSOS_POR_MARCO, type Marco } from '../../regras/trilha'
import { Barra } from '../../ui/Barra'
import { Cabecalho } from '../../ui/Cabecalho'
import { Cartao } from '../../ui/Cartao'
import { Icone } from '../../ui/Icone'

const curta = (dia: string) => paraData(dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })

function CartaoMarco({ m }: { m: Marco }) {
  const feitos = m.passos.filter((p) => p.tipo !== 'futuro').length
  return (
    <li className={`marco marco-${m.estado}`}>
      <span className="marco-no"><Icone nome={m.estado === 'concluido' ? 'check' : m.estado === 'atual' ? 'star' : 'lock'} tamanho={18} /></span>
      <div className="marco-corpo">
        {m.estado === 'atual' && <p className="rotulo destaque">Você está aqui</p>}
        <h3>{m.nome}</h3>
        {m.estado === 'concluido' && <p className="pequeno">Concluído em {curta(m.concluidoEm!)}</p>}
        {m.estado === 'futuro' && <p className="pequeno suave">O próximo lugar do caminho</p>}
        {m.estado === 'atual' && <>
          <p className="mono suave">{feitos} de {PASSOS_POR_MARCO} passos</p>
          <ol className="pedras">
            {m.passos.map((p, i) => (
              <li key={i} className={`pedra pedra-${p.tipo}`}>
                {p.tipo !== 'futuro' && <Icone nome={p.tipo === 'volta' ? 'favorite' : 'check'} tamanho={18} />}
                <span className="so-leitor">{p.tipo === 'futuro' ? `Passo ${i + 1}, a caminho` : `${curta(p.dia!)}, ${p.tipo === 'volta' ? 'dia de volta' : 'meta batida'}`}</span>
              </li>
            ))}
          </ol>
        </>}
      </div>
    </li>
  )
}

export function TelaTrilha() {
  const hoje = usarHoje()
  const dados = usarJogo(hoje)
  const ganhas = useLiveQuery(() => db.conquistas.toArray())
  if (!dados || !ganhas) return <main aria-busy="true" />
  const { base, jogo } = dados
  const nome = (id: string) => base.habitos.find((h) => h.id === id)?.nome ?? 'Hábito'
  const semana = base.desafios.filter((d) => d.semana === inicioSemana(hoje))
  const todos = marcos(jogo).reverse()
  const [recentes, antigos] = [todos.slice(0, 5), todos.slice(5)]
  const dias = new Map(ganhas.map((c) => [c.id, c.dia]))
  const conquistas = [...CONQUISTAS].sort((a, b) => Number(dias.has(b.id)) - Number(dias.has(a.id)))

  return (
    <main>
      <Cabecalho titulo="Trilha" detalhe={`Nível ${jogo.nivel} · ${jogo.xpNoNivel} de ${jogo.xpDoNivel} XP`} />
      <Barra valor={jogo.xpNoNivel} maximo={jogo.xpDoNivel} rotulo={`XP do nível ${jogo.nivel}`} />
      <dl className="numeros">
        <div><dt>Ofensiva</dt><dd>{jogo.ofensiva}</dd></div>
        <div><dt>Recorde</dt><dd>{jogo.recorde}</dd></div>
        <div><dt>Proteções</dt><dd>{jogo.protecoes} de 2</dd></div>
        <div><dt>Voltas</dt><dd>{jogo.voltas}</dd></div>
      </dl>

      {semana.length > 0 && (
        <section className="bloco">
          <div className="linha entre"><h2>Desafios da semana</h2><span className="pilula pilula-xp">+{XP_DESAFIO} XP cada</span></div>
          {semana.map((d) => {
            const p = progressoDesafio(base, d, hoje)
            return (
              <Cartao key={d.id} className="pilha">
                <div className="linha entre">
                  <span className="pequeno"><strong>{nome(d.habitoId)}</strong> em {d.alvo} {d.alvo === 1 ? 'dia' : 'dias'}</span>
                  <span className="mono">{p.cumprido ? 'Cumprido' : `${p.feito} de ${p.alvo}`}</span>
                </div>
                <Barra valor={p.feito} maximo={p.alvo} rotulo={`Desafio: ${nome(d.habitoId)}`} cor={p.cumprido ? 'verde' : 'indigo'} />
              </Cartao>
            )
          })}
        </section>
      )}

      <section className="bloco">
        <h2>Caminho</h2>
        <p className="pequeno suave">Cada dia de meta batida ou de volta cumprida é um passo. O caminho nunca anda para trás.</p>
        <ol className="caminho">{recentes.map((m) => <CartaoMarco key={m.nome} m={m} />)}</ol>
        {antigos.length > 0 && <details><summary>Ver o começo do caminho</summary><ol className="caminho">{antigos.map((m) => <CartaoMarco key={m.nome} m={m} />)}</ol></details>}
      </section>

      <section className="bloco">
        <div className="linha entre"><h2>Conquistas</h2><span className="mono">{dias.size} de {CONQUISTAS.length}</span></div>
        <ul className="conquistas">
          {conquistas.map((c) => (
            <li key={c.id} className={dias.has(c.id) ? 'ganha' : ''}>
              <span className="medalha"><Icone nome={dias.has(c.id) ? c.icone : 'lock'} /></span>
              <strong>{c.nome}</strong>
              <span>{dias.has(c.id) ? curta(dias.get(c.id)!) : c.descricao}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
