import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../dados/banco'
import { lerBase } from '../../dados/operacoes'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import { inicioSemana, intervalo, paraData, somarDias } from '../../regras/datas'
import { ativosEm } from '../../regras/habitos'
import type { Base, Dia, ItemPlano } from '../../tipos'
import { Botao } from '../../ui/Botao'
import { Icone } from '../../ui/Icone'
import { porExtenso } from '../hoje/EditarDia'
import { ItemPlanejado } from './ItemPlanejado'

const curta = (d: Dia) => paraData(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })

function DiaDaSemana({ dia, hoje, base, itens }: { dia: Dia; hoje: Dia; base: Base; itens: ItemPlano[] }) {
  const [texto, setTexto] = useState('')
  const salvar = usarSalvar()
  const novo = (p: Pick<ItemPlano, 'texto' | 'habitoId'>) => salvar(async () => { await db.planos.add({ id: crypto.randomUUID(), dia, feito: false, ...p }) })
  const livres = ativosEm(base, dia < hoje ? dia : hoje).filter((h) => !itens.some((p) => p.habitoId === h.id))
  return (
    <section className={`cartao pilha ${dia === hoje ? 'dia-atual' : ''}`} aria-label={porExtenso(dia)}>
      <h2 className="titulo-cartao">{porExtenso(dia)}{dia === hoje && <span className="pilula">Hoje</span>}</h2>
      {itens.map((p) => <ItemPlanejado key={p.id} p={p} base={base} comApagar />)}
      <form className="linha" onSubmit={async (e) => { e.preventDefault(); if (texto.trim() && await novo({ texto: texto.trim() })) setTexto('') }}>
        <input className="entrada cresce" aria-label="Nova tarefa" placeholder="Nova tarefa" maxLength={120} value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button type="submit" className="botao-icone redondo" aria-label="Adicionar"><Icone nome="add" /></button>
      </form>
      {livres.length > 0 && (
        <select className="entrada" aria-label="Planejar um hábito" value="" onChange={(e) => { const h = livres.find((x) => x.id === e.target.value); if (h) novo({ texto: h.nome, habitoId: h.id }) }}>
          <option value="">Planejar um hábito</option>{livres.map((h) => <option key={h.id} value={h.id}>{h.nome}</option>)}
        </select>
      )}
    </section>
  )
}

export function Semana() {
  const hoje = usarHoje()
  const [segunda, setSegunda] = useState(() => inicioSemana(hoje))
  const fim = somarDias(segunda, 6)
  const base = useLiveQuery(lerBase)
  const itens = useLiveQuery(() => db.planos.where('dia').between(segunda, fim, true, true).toArray(), [segunda, fim])
  if (!base || !itens) return null
  return <>
    <div className="linha entre">
      <button type="button" className="botao-icone redondo" aria-label="Semana anterior" onClick={() => setSegunda(somarDias(segunda, -7))}><Icone nome="chevron_left" /></button>
      <strong>{curta(segunda)} a {curta(fim)}</strong>
      <button type="button" className="botao-icone redondo" aria-label="Próxima semana" onClick={() => setSegunda(somarDias(segunda, 7))}><Icone nome="chevron_right" /></button>
    </div>
    {segunda !== inicioSemana(hoje) && <Botao variante="texto" onClick={() => setSegunda(inicioSemana(hoje))}>Voltar para esta semana</Botao>}
    {intervalo(segunda, fim).map((d) => <DiaDaSemana key={d} dia={d} hoje={hoje} base={base} itens={itens.filter((p) => p.dia === d)} />)}
  </>
}
