import { useLiveQuery } from 'dexie-react-hooks'
import { lerBase, reordenar } from '../../dados/operacoes'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import { versaoEm } from '../../regras/habitos'
import type { Estado, Habito, VersaoHabito } from '../../tipos'
import { Cartao } from '../../ui/Cartao'
import { Icone } from '../../ui/Icone'
import { formatarValor } from '../hoje/valor'

function resumo(h: Habito, v: VersaoHabito): string {
  const quando = v.frequencia === 'semanal' ? `${v.vezesPorSemana}x por semana` : 'todo dia'
  return h.tipo === 'check' ? quando : `${formatarValor(h, v.metaMinima)} a ${formatarValor(h, v.meta)}, ${quando}`
}

export function ListaHabitos() {
  const hoje = usarHoje()
  const base = useLiveQuery(lerBase)
  const salvar = usarSalvar()
  if (!base) return null
  const com = (e: Estado) => base.habitos.filter((h) => versaoEm(base, h.id, hoje)?.estado === e)
  const mover = (lista: Habito[], i: number, passo: -1 | 1) => {
    const ids = base.habitos.map((h) => h.id)
    const [a, b] = [ids.indexOf(lista[i].id), ids.indexOf(lista[i + passo].id)]
    ;[ids[a], ids[b]] = [ids[b], ids[a]]
    salvar(async () => { await reordenar(ids) })
  }
  return <>
    <a className="botao botao-primario" href="#ajustes/novo"><Icone nome="add" />Novo hábito</a>
    {([['ativo', 'Ativos'], ['pausado', 'Em pausa'], ['arquivado', 'Arquivados']] as const).map(([estado, titulo]) => {
      const lista = com(estado)
      return lista.length > 0 && (
        <section key={estado} className="bloco">
          <h2>{titulo}</h2>
          {lista.map((h, i) => (
            <Cartao key={h.id} className="linha item-habito">
              <a className="cresce" href={`#ajustes/${h.id}`}><strong>{h.nome}</strong><span className="pequeno suave">{resumo(h, versaoEm(base, h.id, hoje)!)}</span></a>
              {estado === 'ativo' && <>
                <button type="button" className="botao-icone" aria-label={`Subir ${h.nome}`} disabled={i === 0} onClick={() => mover(lista, i, -1)}><Icone nome="arrow_upward" tamanho={20} /></button>
                <button type="button" className="botao-icone" aria-label={`Descer ${h.nome}`} disabled={i === lista.length - 1} onClick={() => mover(lista, i, 1)}><Icone nome="arrow_downward" tamanho={20} /></button>
              </>}
            </Cartao>
          ))}
        </section>
      )
    })}
  </>
}
