import { useState } from 'react'
import { db, gravarConfig, lerConfig } from '../../dados/banco'
import { usarConquistas } from '../../estado/usarPerfil'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import { MARCAS, TOTAL_DE_NIVEIS, vinculosValidos, type Vinculo } from '../../regras/conquistas'
import { paraData } from '../../regras/datas'
import { versaoEm } from '../../regras/habitos'
import type { Base, Dia } from '../../tipos'
import { Botao } from '../../ui/Botao'
import { Folha } from '../../ui/Folha'
import { Icone } from '../../ui/Icone'
import { CartaoConquista } from './CartaoConquista'
import { TopoPerfil } from './TopoPerfil'

const curta = (dia: Dia) => paraData(dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })

const PERGUNTAS: Record<Vinculo, string> = {
  luz: 'Quais hábitos são a sua luz da manhã?', agua: 'Quais hábitos são de beber água?',
  leitura: 'Quais hábitos são de leitura?', movimento: 'Quais hábitos são de movimento?',
}

/** O hábito que faz parte de um total é representado pelo total. */
const principais = (base: Base, ids: string[] = []) =>
  [...new Set(base.habitos.filter((h) => ids.includes(h.id)).map((h) => h.incluidoEm ?? h.id))]

function FolhaVinculo({ vinculo, base, hoje, inicial, aoFechar }: { vinculo: Vinculo; base: Base; hoje: Dia; inicial: string[]; aoFechar(): void }) {
  const [ids, setIds] = useState(inicial)
  const salvar = usarSalvar()
  const gravar = async () => {
    const certo = await salvar(() => db.transaction('rw', db.config, async () => {
      await gravarConfig('vinculos', { ...vinculosValidos(await lerConfig('vinculos')), [vinculo]: ids })
    }), 'Conquista atualizada')
    if (certo) aoFechar()
  }
  const lista = base.habitos.filter((h) => !h.incluidoEm).sort((a, b) => a.ordem - b.ordem)
  return (
    <Folha aberta titulo={PERGUNTAS[vinculo]} aoFechar={aoFechar}>
      <p className="pequeno suave">Escolha um ou mais. Dois no mesmo dia contam como um dia só.</p>
      {!lista.length && <p>Você ainda não tem hábitos.</p>}
      <div>
        {lista.map((h) => {
          const partes = base.habitos.filter((x) => x.incluidoEm === h.id).map((x) => x.nome)
          const estado = versaoEm(base, h.id, hoje)?.estado
          return (
            <label key={h.id} className="opcao">
              <input type="checkbox" checked={ids.includes(h.id)} onChange={(e) => setIds(e.target.checked ? [...ids, h.id] : ids.filter((x) => x !== h.id))} />
              <span>{h.nome}{estado && estado !== 'ativo' && <span className="suave"> ({estado})</span>}
                {partes.length > 0 && <span className="pequeno suave"><br />Já soma: {partes.join(', ')}</span>}</span>
            </label>
          )
        })}
      </div>
      {vinculo === 'agua' && <p className="pequeno suave">Se você registra um copo à parte, marque na edição dele, em Ajustes, que ele faz parte do total.</p>}
      <p className="pequeno suave">Você pode trocar quando quiser. Os níveis já ganhos continuam.</p>
      <Botao onClick={gravar}>Salvar escolha</Botao>
    </Folha>
  )
}

export function Conquistas() {
  const hoje = usarHoje()
  const dados = usarConquistas(hoje)
  const [editando, setEditando] = useState<Vinculo | null>(null)
  if (!dados) return <main aria-busy="true" />
  const { base, vinculos, dias } = dados
  const marcas = [...MARCAS].sort((a, b) => Number(dias.has(b.id)) - Number(dias.has(a.id)))
  const nome = (id: string) => base.habitos.find((h) => h.id === id)!.nome
  return (
    <main>
      <TopoPerfil titulo="Conquistas" para="#perfil" nome="Perfil"><span className="pilula pilula-xp">{dados.niveis} / {TOTAL_DE_NIVEIS} níveis</span></TopoPerfil>
      {dados.familias.map(({ familia, progresso }) => {
        const v = familia.vinculo
        const escolhidos = v ? principais(base, vinculos[v]) : []
        return (
          <CartaoConquista key={familia.id} familia={familia} progresso={progresso} semVinculo={Boolean(v) && !escolhidos.length && !progresso.nivel}>
            {v && (escolhidos.length
              ? <div className="linha entre conquista-vinculo"><span className="pequeno suave">{escolhidos.map(nome).join(', ')}</span><Botao variante="texto" aria-label={`Trocar hábitos de ${familia.nome}`} onClick={() => setEditando(v)}>Trocar</Botao></div>
              : <Botao variante="suave" aria-label={`Escolher hábitos de ${familia.nome}`} onClick={() => setEditando(v)}>Escolher hábitos</Botao>)}
          </CartaoConquista>
        )
      })}
      <section className="bloco">
        <div className="linha entre"><h2>Outras marcas</h2><span className="mono">{MARCAS.filter((m) => dias.has(m.id)).length} de {MARCAS.length}</span></div>
        <ul className="conquistas">
          {marcas.map((c) => (
            <li key={c.id} className={dias.has(c.id) ? 'ganha' : ''}>
              <span className="medalha"><Icone nome={dias.has(c.id) ? c.icone : 'lock'} /></span>
              <strong>{c.nome}</strong>
              <span>{dias.has(c.id) ? curta(dias.get(c.id)!) : c.descricao}</span>
            </li>
          ))}
        </ul>
      </section>
      {editando && <FolhaVinculo vinculo={editando} base={base} hoje={hoje} inicial={principais(base, vinculos[editando])} aoFechar={() => setEditando(null)} />}
    </main>
  )
}
