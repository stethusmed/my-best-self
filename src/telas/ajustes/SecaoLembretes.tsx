import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../dados/banco'
import { compartilharArquivo } from '../../dados/compartilhar'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import { gerarIcs } from '../../regras/ics'
import type { Lembrete } from '../../tipos'
import { useAviso } from '../../ui/Aviso'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { Folha } from '../../ui/Folha'
import { Icone } from '../../ui/Icone'

export const NOMES_DIAS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
const TODOS = [0, 1, 2, 3, 4, 5, 6]

function FolhaLembrete({ inicial, aoFechar }: { inicial: Lembrete; aoFechar(): void }) {
  const [l, setL] = useState(inicial)
  const salvar = usarSalvar()
  const pronto = l.texto.trim() && l.hora && l.diasSemana.length
  return (
    <Folha aberta titulo="Lembrete" aoFechar={aoFechar}>
      <label className="campo">Texto<input value={l.texto} maxLength={80} onChange={(e) => setL({ ...l, texto: e.target.value })} /></label>
      <label className="campo">Horário<input type="time" value={l.hora} onChange={(e) => setL({ ...l, hora: e.target.value })} /></label>
      <div className="dias-semana" role="group" aria-label="Dias da semana">
        {NOMES_DIAS.map((nome, i) => (
          <button key={nome} type="button" aria-label={nome} aria-pressed={l.diasSemana.includes(i)}
            onClick={() => setL({ ...l, diasSemana: TODOS.filter((d) => l.diasSemana.includes(d) !== (d === i)) })}>{nome[0].toUpperCase()}</button>
        ))}
      </div>
      <Botao disabled={!pronto} onClick={async () => { if (await salvar(async () => { await db.lembretes.put({ ...l, texto: l.texto.trim() }) })) aoFechar() }}>Salvar lembrete</Botao>
    </Folha>
  )
}

export function SecaoLembretes() {
  const hoje = usarHoje()
  const lembretes = useLiveQuery(() => db.lembretes.toArray().then((x) => x.sort((a, b) => a.hora.localeCompare(b.hora))))
  const [editando, setEditando] = useState<Lembrete | null>(null)
  const avisar = useAviso()
  const salvar = usarSalvar()
  const gerar = async () => {
    const r = await compartilharArquivo('lembretes.ics', gerarIcs(lembretes!, hoje, new Date()), 'text/calendar')
    if (r === 'falhou') avisar('Este aparelho não aceitou o arquivo de lembretes.')
    if (r === 'baixado') avisar('Abra o arquivo baixado para adicionar ao Calendário.')
  }
  return (
    <section className="bloco">
      <h2>Lembretes</h2>
      {lembretes?.map((l) => (
        <Cartao key={l.id} className="linha">
          <button type="button" className="cresce item-botao" onClick={() => setEditando(l)}>
            <strong>{l.texto}</strong>
            <span className="mono suave">{l.hora} · {l.diasSemana.length === 7 ? 'todo dia' : l.diasSemana.map((d) => NOMES_DIAS[d].slice(0, 3)).join(', ')}</span>
          </button>
          <button type="button" className="botao-icone" aria-label={`Apagar ${l.texto}`} onClick={() => salvar(async () => { await db.lembretes.delete(l.id); return async () => { await db.lembretes.put(l) } }, 'Lembrete apagado')}><Icone nome="delete" /></button>
        </Cartao>
      ))}
      <Botao variante="neutro" onClick={() => setEditando({ id: crypto.randomUUID(), texto: '', hora: '08:00', diasSemana: TODOS })}><Icone nome="add" />Novo lembrete</Botao>
      {!!lembretes?.length && <Botao onClick={gerar}><Icone nome="calendar_month" />Gerar arquivo do calendário</Botao>}
      <p className="pequeno suave">Os avisos tocam pelo Calendário do iPhone, que não sabe se o hábito foi feito. Para mudar os horários depois, apague os eventos antigos no Calendário e gere o arquivo de novo.</p>
      {editando && <FolhaLembrete inicial={editando} aoFechar={() => setEditando(null)} />}
    </section>
  )
}
