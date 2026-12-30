import { useState, type ReactNode } from 'react'
import { gravarConfig } from '../../dados/banco'
import { usarHoje } from '../../estado/usarHoje'
import { usarConquistas, usarPerfil } from '../../estado/usarPerfil'
import { usarSalvar } from '../../estado/usarSalvar'
import { MAX_NOME, nomeValido } from '../../regras/avatar'
import { contar, TOTAL_DE_NIVEIS } from '../../regras/conquistas'
import { paraData } from '../../regras/datas'
import { primeiroUso } from '../../regras/habitos'
import { estagio, habitosConcluidos, medalhasDoAno, recordes } from '../../regras/perfil'
import type { Dia } from '../../tipos'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { Folha } from '../../ui/Folha'
import { Icone, type NomeIcone } from '../../ui/Icone'
import { useRota } from '../../ui/Navegacao'
import { Retrato } from '../../ui/Retrato'
import { CartaoConquista } from './CartaoConquista'
import { Conquistas } from './Conquistas'
import { EditorAvatar } from './EditorAvatar'
import { GradeMedalhas, Medalhas } from './Medalhas'
import { TopoPerfil } from './TopoPerfil'

const DESTAQUES = ['raiz', 'chuva', 'manha', 'noite']
const quando = (dia: Dia, o: Intl.DateTimeFormatOptions) => paraData(dia).toLocaleDateString('pt-BR', o)

function FolhaNome({ inicial, aoFechar }: { inicial: string; aoFechar(): void }) {
  const [nome, setNome] = useState(inicial)
  const salvar = usarSalvar()
  return (
    <Folha aberta titulo="Seu nome" aoFechar={aoFechar}>
      <form className="pilha" onSubmit={async (e) => { e.preventDefault(); if (await salvar(async () => { await gravarConfig('nome', nomeValido(nome)) })) aoFechar() }}>
        <label className="campo">Como você quer aparecer aqui<input value={nome} maxLength={MAX_NOME} autoComplete="given-name" onChange={(e) => setNome(e.target.value)} /></label>
        <p className="pequeno suave">É opcional e fica só neste aparelho e nos seus backups.</p>
        <Botao type="submit">Salvar nome</Botao>
      </form>
    </Folha>
  )
}

function Numero({ icone, tom, valor, rotulo }: { icone: NomeIcone; tom: string; valor: string; rotulo: string }) {
  return (
    <li className={`cartao pilha tom-${tom}`}>
      <span className="quadro-tom"><Icone nome={icone} tamanho={22} /></span>
      <strong className="numero-tom">{valor}</strong>
      <span className="rotulo suave">{rotulo}</span>
    </li>
  )
}

function Recorde({ icone, tom, nome, detalhe, valor }: { icone: NomeIcone; tom: string; nome: string; detalhe: string; valor?: string }) {
  return (
    <li className={`linha recorde tom-${tom}`}>
      <span className="quadro-tom circulo"><Icone nome={icone} tamanho={20} /></span>
      <span className="cresce"><strong>{nome}</strong><span className="rotulo suave">{detalhe}</span></span>
      {valor && <strong className="numero-tom">{valor}</strong>}
    </li>
  )
}

const Titulo = ({ children, para, conta, ver }: { children: ReactNode; para: string; conta: string; ver: string }) => (
  <div className="linha entre"><h2>{children}</h2><a className="ver-todas" href={para} aria-label={`${ver}, ${conta}`}><span className="mono">{conta}</span><Icone nome="chevron_right" tamanho={20} /></a></div>
)

function Perfil() {
  const hoje = usarHoje()
  const perfil = usarPerfil()
  const dados = usarConquistas(hoje)
  const [nomeando, setNomeando] = useState(false)
  if (!perfil || !dados) return <main aria-busy="true" />
  const { base, jogo } = dados
  const desde = primeiroUso(base)
  const r = recordes(base, jogo)
  // O semestre atual, como no resumo do design.
  const semestre = Number(hoje.slice(5, 7)) > 6 ? 6 : 0
  const medalhas = medalhasDoAno(base, jogo, Number(hoje.slice(0, 4))).slice(semestre, semestre + 6)
  return (
    <main>
      <TopoPerfil titulo="Perfil" para="#hoje" nome="Hoje"><a className="botao-icone redondo" href="#ajustes" aria-label="Abrir Ajustes"><Icone nome="settings" tamanho={20} /></a></TopoPerfil>
      <Cartao className="identidade" aria-label="Identidade">
        <span className="identidade-avatar"><Retrato avatar={perfil.avatar} /></span>
        <button type="button" className="identidade-nome" onClick={() => setNomeando(true)} aria-label={perfil.nome ? `${perfil.nome}, mudar nome` : undefined}>
          {perfil.nome ? <h2>{perfil.nome}</h2> : 'Adicionar nome'}
        </button>
        {desde && <p className="pequeno suave">Aqui desde {desde.slice(0, 4)}</p>}
        <a className="botao botao-neutro" href="#perfil/avatar"><Icone nome="palette" tamanho={18} />{perfil.avatar ? 'Editar avatar' : 'Criar avatar'}</a>
      </Cartao>

      <section className="bloco">
        <h2>Visão geral</h2>
        <ul className="grade-numeros">
          <Numero icone="local_fire_department" tom="laranja" valor={contar(jogo.ofensiva, ['dia', 'dias'])} rotulo={jogo.pausa ? 'Ofensiva em pausa' : 'Ofensiva atual'} />
          <Numero icone="star" tom="amarelo" valor={`${jogo.xpTotal.toLocaleString('pt-BR')} XP`} rotulo="XP total" />
          <Numero icone="eco" tom="indigo" valor={`Nível ${jogo.nivel} · ${estagio(jogo.nivel)}`} rotulo="Estágio atual" />
          <Numero icone="check_circle" tom="verde" valor={habitosConcluidos(base, jogo).toLocaleString('pt-BR')} rotulo="Hábitos concluídos" />
        </ul>
      </section>

      <section className="bloco">
        <h2>Recordes pessoais</h2>
        <ul className="cartao recordes">
          <Recorde icone="local_fire_department" tom="laranja" nome="Maior ofensiva" valor={r.ofensiva && contar(r.ofensiva.dias, ['dia', 'dias'])}
            detalhe={r.ofensiva ? `Em ${quando(r.ofensiva.dia, { month: 'long', year: 'numeric' })}` : 'Começa no primeiro dia de meta batida'} />
          <Recorde icone="date_range" tom="verde" nome="Melhor semana" valor={r.semana && `${r.semana.feitos} de ${r.semana.total}`}
            detalhe={r.semana ? `${Math.round((r.semana.feitos / r.semana.total) * 100)}% de constância` : 'Aparece depois da primeira semana inteira'} />
          <Recorde icone="wb_sunny" tom="amarelo" nome="Melhor dia" valor={r.dia && contar(r.dia.feitos, ['hábito', 'hábitos'])}
            detalhe={r.dia ? `+${r.dia.xp} XP em ${quando(r.dia.dia, { day: 'numeric', month: 'long' })}` : 'Aparece com o primeiro registro'} />
        </ul>
      </section>

      <section className="bloco">
        <Titulo para="#perfil/medalhas" ver="Ver todas as medalhas" conta={`${medalhas.filter((m) => m.estado === 'ganha').length} de 6`}>Medalhas mensais</Titulo>
        <GradeMedalhas medalhas={medalhas} />
      </section>

      <section className="bloco">
        <Titulo para="#perfil/conquistas" ver="Ver todas as conquistas" conta={`${dados.niveis} de ${TOTAL_DE_NIVEIS} níveis`}>Conquistas</Titulo>
        {dados.familias.filter((f) => DESTAQUES.includes(f.familia.id)).map((f) => <CartaoConquista key={f.familia.id} {...f} compacto />)}
        <a className="botao botao-neutro" href="#perfil/conquistas">Ver todas as conquistas</a>
      </section>
      {nomeando && <FolhaNome inicial={perfil.nome} aoFechar={() => setNomeando(false)} />}
    </main>
  )
}

export function TelaPerfil() {
  const [, detalhe] = useRota()
  if (detalhe === 'avatar') return <EditorAvatar />
  if (detalhe === 'medalhas') return <Medalhas />
  if (detalhe === 'conquistas') return <Conquistas />
  return <Perfil />
}
