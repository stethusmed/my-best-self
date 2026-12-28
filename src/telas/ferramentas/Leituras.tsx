import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../dados/banco'
import { avancarLeitura } from '../../dados/ferramentas'
import { lerBase } from '../../dados/operacoes'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import { ativosEm } from '../../regras/habitos'
import type { Dia, Habito, Livro } from '../../tipos'
import { Barra } from '../../ui/Barra'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { Folha } from '../../ui/Folha'
import { Icone } from '../../ui/Icone'

const inteiro = (s: string) => (/^\d{1,5}$/.test(s.trim()) ? Number(s) : null)

function FolhaLivro({ inicial, emPaginas, aoFechar }: { inicial: Livro; emPaginas: Habito[]; aoFechar(): void }) {
  const [l, setL] = useState(inicial)
  const [paginas, setPaginas] = useState(inicial.paginas ? String(inicial.paginas) : '')
  const salvar = usarSalvar()
  const n = inteiro(paginas)
  const gravar = async () => {
    const pronto: Livro = { ...l, titulo: l.titulo.trim(), autor: l.autor?.trim() || undefined, paginas: n!, paginaAtual: Math.min(l.paginaAtual, n!) }
    if (await salvar(async () => { await db.livros.put(pronto) })) aoFechar()
  }
  return (
    <Folha aberta titulo="Livro" aoFechar={aoFechar}>
      <label className="campo">Título<input value={l.titulo} maxLength={120} onChange={(e) => setL({ ...l, titulo: e.target.value })} /></label>
      <label className="campo">Autor ou autora<input value={l.autor ?? ''} maxLength={120} onChange={(e) => setL({ ...l, autor: e.target.value })} /></label>
      <label className="campo">Total de páginas<input inputMode="numeric" value={paginas} onChange={(e) => setPaginas(e.target.value)} /></label>
      <label className="campo">Lista<select value={l.estado} onChange={(e) => setL({ ...l, estado: e.target.value as Livro['estado'] })}>
        <option value="quero">Quero ler</option><option value="lendo">Lendo</option><option value="lido">Lido</option>
      </select></label>
      {emPaginas.length > 0 && <label className="campo">Somar páginas em<select value={l.habitoId ?? ''} onChange={(e) => setL({ ...l, habitoId: e.target.value || undefined })}>
        <option value="">Nenhum hábito</option>{emPaginas.map((h) => <option key={h.id} value={h.id}>{h.nome}</option>)}
      </select></label>}
      <Botao disabled={!l.titulo.trim() || !n} onClick={gravar}>Salvar livro</Botao>
    </Folha>
  )
}

function Lendo({ l, habito, hoje, aoEditar }: { l: Livro; habito?: Habito; hoje: Dia; aoEditar(): void }) {
  const [texto, setTexto] = useState('')
  const [somar, setSomar] = useState(true)
  const salvar = usarSalvar()
  const pagina = inteiro(texto)
  const lidas = pagina === null ? 0 : pagina - l.paginaAtual
  const acabou = l.paginaAtual >= l.paginas
  const avancar = async () => {
    if (pagina !== null && await salvar(() => avancarLeitura(l.id, pagina, somar ? habito?.id : undefined, hoje), `${l.titulo}: página ${pagina}`)) setTexto('')
  }
  return (
    <Cartao className="pilha">
      <div className="linha"><button type="button" className="cresce item-botao" onClick={aoEditar}><strong>{l.titulo}</strong>{l.autor && <span className="pequeno suave">{l.autor}</span>}</button>
        <span className="mono suave">{l.paginaAtual} de {l.paginas}</span></div>
      <Barra valor={l.paginaAtual} maximo={l.paginas} rotulo={`Páginas de ${l.titulo}`} cor="verde" />
      {acabou ? <Botao onClick={() => salvar(async () => { await db.livros.put({ ...l, estado: 'lido' }); return async () => { await db.livros.put(l) } }, 'Livro terminado')}>Marcar como lido</Botao> : (
        <form className="pilha" noValidate onSubmit={(e) => { e.preventDefault(); avancar() }}>
          <div className="linha fim">
            <label className="campo cresce">Parei na página<input inputMode="numeric" value={texto} onChange={(e) => setTexto(e.target.value)} /></label>
            <Botao type="submit" disabled={pagina === null}>Salvar página</Botao>
          </div>
          {habito && lidas > 0 && <label className="opcao"><input type="checkbox" checked={somar} onChange={(e) => setSomar(e.target.checked)} />Somar {lidas} páginas em {habito.nome}</label>}
        </form>
      )}
    </Cartao>
  )
}

export function Leituras() {
  const hoje = usarHoje()
  const base = useLiveQuery(lerBase)
  const livros = useLiveQuery(() => db.livros.toArray())
  const [editando, setEditando] = useState<Livro | null>(null)
  if (!base || !livros) return null
  const emPaginas = ativosEm(base, hoje).filter((h) => h.tipo === 'quantidade' && /^p[áa]g/i.test(h.unidade ?? ''))
  const lista = (e: Livro['estado']) => livros.filter((l) => l.estado === e)
  return <>
    <Botao onClick={() => setEditando({ id: crypto.randomUUID(), titulo: '', paginas: 0, paginaAtual: 0, estado: 'lendo', habitoId: emPaginas[0]?.id })}><Icone nome="add" />Novo livro</Botao>
    {!livros.length && <p className="suave">Sua lista está vazia. Comece pelo livro que está na mesa de cabeceira.</p>}
    {lista('lendo').map((l) => <Lendo key={l.id} l={l} hoje={hoje} habito={emPaginas.find((h) => h.id === l.habitoId)} aoEditar={() => setEditando(l)} />)}
    {([['quero', 'Quero ler'], ['lido', 'Lidos']] as const).map(([e, titulo]) => lista(e).length > 0 && (
      <section key={e} className="bloco"><h2>{titulo}</h2>
        {lista(e).map((l) => <Cartao key={l.id}><button type="button" className="item-botao largo" onClick={() => setEditando(l)}><strong>{l.titulo}</strong><span className="pequeno suave">{[l.autor, `${l.paginas} páginas`].filter(Boolean).join(', ')}</span></button></Cartao>)}
      </section>
    ))}
    {editando && <FolhaLivro inicial={editando} emPaginas={emPaginas} aoFechar={() => setEditando(null)} />}
  </>
}
