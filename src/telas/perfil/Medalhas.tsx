import { useState } from 'react'
import { usarHoje } from '../../estado/usarHoje'
import { usarJogo } from '../../estado/usarJogo'
import { primeiroUso } from '../../regras/habitos'
import { DIAS_DA_MEDALHA, medalhasDoAno, MESES, type Medalha } from '../../regras/perfil'
import { Barra } from '../../ui/Barra'
import { Cartao } from '../../ui/Cartao'
import { Icone } from '../../ui/Icone'
import { DesenhoMes } from './Desenhos'
import { TopoPerfil } from './TopoPerfil'

const TONS = ['amarelo', 'verde', 'laranja', 'indigo']
const TEXTOS = { ganha: (d: string) => d, andamento: (_: string, n: number) => `${n} / ${DIAS_DA_MEDALHA}`, passada: (d: string) => d, futura: () => 'Bloqueada', antes: () => '—' }

export function GradeMedalhas({ medalhas }: { medalhas: Medalha[] }) {
  return (
    <ul className="medalhas">
      {medalhas.map((m) => (
        <li key={m.mes} className={`medalha-mes medalha-${m.estado} tom-${TONS[m.mes % 4]}`}>
          <span className="medalha-disco">{m.estado === 'futura' || m.estado === 'antes' ? <Icone nome="lock" tamanho={20} /> : <DesenhoMes mes={m.mes} tamanho={40} />}</span>
          <strong>{MESES[m.mes]}</strong>
          <span className="medalha-dias" aria-hidden={m.estado === 'antes'}>{TEXTOS[m.estado](m.dias === 1 ? '1 dia' : `${m.dias} dias`, m.dias)}</span>
          {m.estado === 'ganha' && <span className="so-leitor">Medalha ganha</span>}
          {m.estado === 'andamento' && <span className="so-leitor">dias neste mês</span>}
          {m.estado === 'antes' && <span className="so-leitor">Antes de você começar</span>}
        </li>
      ))}
    </ul>
  )
}

export function Medalhas() {
  const hoje = usarHoje()
  const dados = usarJogo(hoje)
  const atual = Number(hoje.slice(0, 4))
  const [escolhido, setEscolhido] = useState<number | null>(null)
  if (!dados) return <main aria-busy="true" />
  const primeiro = Math.min(atual, Number((primeiroUso(dados.base) ?? hoje).slice(0, 4)))
  const anos = Array.from({ length: atual - primeiro + 1 }, (_, i) => atual - i)
  const ano = escolhido ?? atual
  const medalhas = medalhasDoAno(dados.base, dados.jogo, ano)
  const ganhas = medalhas.filter((m) => m.estado === 'ganha').length
  return (
    <main>
      <TopoPerfil titulo="Medalhas" para="#perfil" nome="Perfil">
        {anos.length > 1
          ? <select className="seletor-ano mono" aria-label="Ano" value={ano} onChange={(e) => setEscolhido(Number(e.target.value))}>{anos.map((a) => <option key={a}>{a}</option>)}</select>
          : <span className="seletor-ano mono">{ano}</span>}
      </TopoPerfil>
      <Cartao className="pilha tom-amarelo">
        <p className="numero-tom">{ganhas} de 12 medalhas</p>
        <p className="pequeno suave">Cada mês cultivado vira uma marca sua</p>
        <Barra valor={ganhas} maximo={12} rotulo={`Medalhas de ${ano}`} cor="amarelo" />
      </Cartao>
      <GradeMedalhas medalhas={medalhas} />
      <p className="pequeno suave">A medalha vem com {DIAS_DA_MEDALHA} dias de meta batida ou de volta cumprida no mês, seguidos ou não.</p>
    </main>
  )
}
