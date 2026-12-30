import { useMemo, useState } from 'react'
import { paraData, somarDias } from '../../regras/datas'
import type { Jogo, ResumoDia } from '../../regras/jogo'
import { mesCompleto } from '../../regras/series'
import type { Base, Dia } from '../../tipos'
import { Cartao } from '../../ui/Cartao'
import { Icone, type NomeIcone } from '../../ui/Icone'
import { EditarDia } from '../hoje/EditarDia'

export type EstadoDia = 'meta' | 'volta' | 'protegido' | 'parcial' | 'vazio'
export const ESTADOS: Record<EstadoDia, { nome: string; icone?: NomeIcone }> = {
  meta: { nome: 'meta batida', icone: 'check' }, volta: { nome: 'dia de volta', icone: 'favorite' },
  protegido: { nome: 'protegido', icone: 'shield' }, parcial: { nome: 'parcial', icone: 'schedule' }, vazio: { nome: 'sem registro' },
}

export function estadoDe(d: ResumoDia): EstadoDia {
  if (d.situacao === 'meta' || d.situacao === 'volta' || d.situacao === 'protegido') return d.situacao
  return d.xp > 0 ? 'parcial' : 'vazio'
}

const diaEMes = (d: Dia) => paraData(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })

export function Calendario({ jogo, base, hoje }: { jogo: Jogo; base: Base; hoje: Dia }) {
  const [mes, setMes] = useState(hoje)
  const [editando, setEditando] = useState<Dia | null>(null)
  const porDia = useMemo(() => new Map(jogo.dias.map((d) => [d.dia, d])), [jogo])
  const inicio = jogo.dias[0].dia
  const mesDe = (d: Dia) => d.slice(0, 7)
  const casas = mesCompleto(mes)
  const doMes = jogo.dias.filter((d) => mesDe(d.dia) === mesDe(mes))
  const titulo = paraData(mes).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return (
    <Cartao className="pilha calendario">
      <div className="linha entre">
        <button type="button" className="botao-icone" aria-label="Mês anterior" disabled={mesDe(mes) <= mesDe(inicio)} onClick={() => setMes(somarDias(`${mesDe(mes)}-01`, -1))}><Icone nome="chevron_left" /></button>
        <h2 className="titulo-cartao">{titulo}</h2>
        <button type="button" className="botao-icone" aria-label="Próximo mês" disabled={mesDe(mes) >= mesDe(hoje)} onClick={() => setMes(somarDias(`${mesDe(mes)}-28`, 5))}><Icone nome="chevron_right" /></button>
      </div>
      <div className="mes" role="group" aria-label={titulo}>
        {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l, i) => <span key={i} className="rotulo suave" aria-hidden="true">{l}</span>)}
        {casas.map((d, i) => {
          if (!d) return <span key={`v${i}`} />
          const r = porDia.get(d)
          const e = r && ESTADOS[estadoDe(r)]
          return (
            <button key={d} type="button" className={`casa ${r ? `casa-${estadoDe(r)}` : ''}`} disabled={!r} aria-current={d === hoje ? 'date' : undefined}
              aria-label={`${diaEMes(d)}${e ? `, ${e.nome}` : ''}`} onClick={() => setEditando(d)}>
              {Number(d.slice(8))}{e?.icone && <Icone nome={e.icone} tamanho={14} />}
            </button>
          )
        })}
      </div>
      <ul className="legenda">
        {Object.entries(ESTADOS).map(([k, e]) => <li key={k}><span className={`casa casa-${k}`}>{e.icone && <Icone nome={e.icone} tamanho={14} />}</span>{e.nome}</li>)}
      </ul>
      <p className="pequeno suave">{doMes.filter((d) => d.situacao === 'meta').length} dias de meta e {doMes.filter((d) => d.voltaCumprida).length} de volta neste mês. Toque em um dia para corrigir.</p>
      {editando && <EditarDia dia={editando} base={base} aoFechar={() => setEditando(null)} />}
    </Cartao>
  )
}
