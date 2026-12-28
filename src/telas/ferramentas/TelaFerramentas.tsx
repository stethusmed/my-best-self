import { useLiveQuery } from 'dexie-react-hooks'
import type { ReactNode } from 'react'
import { db } from '../../dados/banco'
import { lerBase } from '../../dados/operacoes'
import { usarHoje } from '../../estado/usarHoje'
import { valorNoDia } from '../../regras/habitos'
import { Cabecalho } from '../../ui/Cabecalho'
import { Icone, type NomeIcone } from '../../ui/Icone'
import { useRota } from '../../ui/Navegacao'
import { Voltar } from '../../ui/Voltar'
import { horas } from '../hoje/valor'
import { BemEstar, ESCALAS } from './BemEstar'
import { Diario } from './Diario'
import { Foco } from './Foco'
import { Leituras } from './Leituras'
import { Revisao } from './Revisao'
import { Semana } from './Semana'

interface Ferramenta { rota: string; nome: string; texto: string; icone: NomeIcone; cor: string; tela: ReactNode }
const FERRAMENTAS: Ferramenta[] = [
  { rota: 'foco', nome: 'Foco', texto: 'Timer para os seus hábitos', icone: 'hourglass_top', cor: 'indigo', tela: <Foco /> },
  { rota: 'diario', nome: 'Diário', texto: 'Notas rápidas do dia', icone: 'edit_note', cor: 'amarelo', tela: <Diario /> },
  { rota: 'bem-estar', nome: 'Humor e energia', texto: 'Três toques por dia', icone: 'sentiment_satisfied', cor: 'verde', tela: <BemEstar /> },
  { rota: 'leituras', nome: 'Leituras', texto: 'Livros e páginas lidas', icone: 'menu_book', cor: 'laranja', tela: <Leituras /> },
  { rota: 'semana', nome: 'Semana', texto: 'Planeje os 7 dias', icone: 'date_range', cor: 'indigo', tela: <Semana /> },
  { rota: 'revisao', nome: 'Revisão', texto: 'Um olhar leve para a semana', icone: 'auto_stories', cor: 'verde', tela: <Revisao /> },
]

function ComoEsta() {
  const hoje = usarHoje()
  const d = useLiveQuery(async () => ({ base: await lerBase(), bem: await db.bemEstar.get(hoje) }), [hoje])
  if (!d) return null
  const sono = d.base.habitos.find((h) => h.tipo === 'sono' && valorNoDia(d.base, h.id, hoje) > 0)
  const escala = (campo: 'humor' | 'energia') => { const n = d.bem?.[campo]; return n ? ESCALAS.find((e) => e[0] === campo)![2][n - 1] : '–' }
  return (
    <a className="cartao pilha item-link" href="#ferramentas/bem-estar">
      <h2 className="titulo-cartao">Como você está hoje?</h2>
      <dl className="numeros tres">
        <div><dt>Humor</dt><dd>{escala('humor')}</dd></div>
        <div><dt>Sono</dt><dd>{sono ? horas(valorNoDia(d.base, sono.id, hoje)) : '–'}</dd></div>
        <div><dt>Energia</dt><dd>{escala('energia')}</dd></div>
      </dl>
    </a>
  )
}

export function TelaFerramentas() {
  const [, rota] = useRota()
  const f = FERRAMENTAS.find((x) => x.rota === rota)
  if (f) return <main key={f.rota}><Voltar para="#ferramentas" nome="Ferramentas" /><Cabecalho titulo={f.nome} />{f.tela}</main>
  return (
    <main>
      <Cabecalho titulo="Ferramentas" detalhe="Apoio diário no seu ritmo" />
      <div className="ferramentas">
        {FERRAMENTAS.map((x) => (
          <a key={x.rota} className="cartao" href={`#ferramentas/${x.rota}`}>
            <span className={`ficha ficha-${x.cor}`}><Icone nome={x.icone} /></span><strong>{x.nome}</strong><span className="pequeno suave">{x.texto}</span>
          </a>
        ))}
      </div>
      <ComoEsta />
    </main>
  )
}
