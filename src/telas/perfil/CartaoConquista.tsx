import type { ReactNode } from 'react'
import { contar, type Familia, type progressoFamilia } from '../../regras/conquistas'
import { Barra } from '../../ui/Barra'
import { DesenhoFamilia } from './Desenhos'

interface Props { familia: Familia; progresso: ReturnType<typeof progressoFamilia>; compacto?: boolean; semVinculo?: boolean; children?: ReactNode }

export function CartaoConquista({ familia: f, progresso: p, compacto, semVinculo, children }: Props) {
  // Com todos os níveis ganhos, mostra o total real, sem um alvo já vencido.
  const conta = p.completa ? contar(p.valor, f.unidade) : `${p.valor.toLocaleString('pt-BR')} / ${contar(p.alvo, f.unidade)}`
  return (
    <article className={`cartao conquista tom-${f.cor}`}>
      <span className={`conquista-desenho ${f.id === 'recomeco' ? 'conquista-escura' : ''}`}><DesenhoFamilia id={f.id} /></span>
      <div className="cresce pilha">
        <div className="linha entre quebra">
          <h3>{f.nome}</h3>
          {compacto ? <span className="mono">{p.completa ? conta : `${p.valor.toLocaleString('pt-BR')} / ${p.alvo.toLocaleString('pt-BR')}`}</span> : <span className="pilula pilula-tom">{p.nivel ? `Nível ${p.nivel} de ${f.niveis.length}` : 'Começando'}</span>}
        </div>
        <p className="pequeno suave">{f.descricao(p.alvo)}</p>
        {!semVinculo && <>
          <Barra valor={p.completa ? 1 : p.valor} maximo={p.completa ? 1 : p.alvo} rotulo={`${f.nome}: ${conta}`} cor={f.cor} />
          {!compacto && (
            <div className="linha entre">
              <span className="niveis" role="img" aria-label={`${p.nivel} de ${f.niveis.length} níveis alcançados`}>{f.niveis.map((n, i) => <i key={n.id} className={i < p.nivel ? 'cheio' : ''} />)}</span>
              <span className="mono">{conta}</span>
            </div>
          )}
        </>}
        {children}
      </div>
    </article>
  )
}
