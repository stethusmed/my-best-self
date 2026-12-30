import { useEffect, useRef, useState } from 'react'
import { inicioSemana, intervalo, somarDias } from '../../regras/datas'
import type { Jogo, ResumoDia } from '../../regras/jogo'
import { useRegistrarFolha } from '../../ui/Aviso'
import { Barra } from '../../ui/Barra'
import { Botao } from '../../ui/Botao'
import { Icone } from '../../ui/Icone'
import { NOMES_DIAS } from '../ajustes/SecaoLembretes'
import { ESTADOS, estadoDe } from '../historico/Calendario'

/** A volta vem primeiro, mesmo com o dia completo; na segunda vez do dia, ela já foi festejada. */
export function tituloCelebracao(d: ResumoDia, segunda: boolean): string {
  if (d.ehDiaDeVolta && !segunda) return 'Que bom te ver brotar de novo!'
  return d.cumpridos === d.total ? 'Jardim completo!' : 'Dia florescido!'
}

/** Conta de zero até o alvo; com movimento reduzido, já mostra o alvo. */
function usarContagem(alvo: number): number {
  const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [n, setN] = useState(0)
  useEffect(() => {
    if (parado) return
    const inicio = performance.now()
    let quadro = requestAnimationFrame(function passo(agora) {
      const p = Math.min(1, Math.max(0, (agora - inicio) / 1200))
      setN(Math.round(alvo * (1 - (1 - p) ** 3)))
      if (p < 1) quadro = requestAnimationFrame(passo)
    })
    return () => cancelAnimationFrame(quadro)
  }, [alvo, parado])
  return parado ? alvo : n
}

function Broto() {
  return (
    <svg className="broto" width="240" height="180" viewBox="0 0 240 180" fill="none" aria-hidden="true">
      <circle cx="120" cy="112" r="64" fill="#221F42" />
      <g className="broto-festa">
        <g fill="#FFC94A">
          <rect x="117" y="12" width="6" height="16" rx="3" />
          <rect x="74" y="24" width="6" height="14" rx="3" transform="rotate(-28 74 24)" />
          <rect x="160" y="24" width="6" height="14" rx="3" transform="rotate(28 160 24)" />
          <rect x="38" y="52" width="6" height="14" rx="3" transform="rotate(-56 38 52)" />
          <rect x="196" y="52" width="6" height="14" rx="3" transform="rotate(56 196 52)" />
          <path d="M148 22L150 26L154 28L150 30L148 34L146 30L142 28L146 26Z" />
          <circle cx="194" cy="118" r="3.5" />
        </g>
        <path d="M44 36C44 29 51 25 56 29C56 36 49 40 44 36Z" fill="#14A38B" />
        <path d="M190 36C190 29 197 25 202 29C202 36 195 40 190 36Z" fill="#FF8A3D" />
        <path d="M24 92C24 86 30 82 35 86C35 92 29 96 24 92Z" fill="#5B4BDB" />
        <path d="M204 94C204 88 210 84 215 88C215 94 209 98 204 94Z" fill="#14A38B" />
        <path d="M94 20L96 25L101 27L96 29L94 34L92 29L87 27L92 25Z" fill="#FFF9F0" />
        <circle cx="46" cy="118" r="3.5" fill="#FF8A3D" />
      </g>
      <g className="broto-planta">
        <rect x="111" y="96" width="18" height="24" rx="9" fill="#FFF9F0" />
        <g className="broto-folha">
          <path d="M108 106C86 106 68 88 68 64C88 64 104 82 110 102Z" fill="#FFF9F0" />
          <path d="M78 74C86 84 95 92 104 98" stroke="#14A38B" strokeWidth="2.6" strokeLinecap="round" />
        </g>
        <g className="broto-folha">
          <path d="M132 106C154 106 172 88 172 64C152 64 136 82 130 102Z" fill="#FFF9F0" />
          <path d="M162 74C154 84 145 92 136 98" stroke="#14A38B" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      </g>
      <path d="M62 162C62 129.967 87.9675 104 120 104C152.033 104 178 129.967 178 162H62Z" fill="#FFC94A" />
      <g className="broto-planta">
        <path d="M120 56C136 56 143 69 141 85C139 98 130 105 120 105C110 105 101 98 99 85C97 69 104 56 120 56Z" fill="#FFF9F0" />
        <circle cx="111" cy="77" r="3" fill="#1F1B3A" /><circle cx="112.1" cy="75.9" r="1" fill="#FFF9F0" />
        <circle cx="129" cy="77" r="3" fill="#1F1B3A" /><circle cx="130.1" cy="75.9" r="1" fill="#FFF9F0" />
        <ellipse cx="105" cy="83" rx="3.5" ry="2" fill="#FF8A3D" /><ellipse cx="135" cy="83" rx="3.5" ry="2" fill="#FF8A3D" />
        <path d="M114.5 84.5C114.5 89.5 125.5 89.5 125.5 84.5Z" fill="#1F1B3A" />
      </g>
    </svg>
  )
}

function Semana({ jogo }: { jogo: Jogo }) {
  const segunda = inicioSemana(jogo.hoje.dia)
  return (
    <section className="cartao pilha" aria-labelledby="celebracao-semana">
      <div className="linha entre">
        <h2 id="celebracao-semana" className="titulo-cartao">Sua semana</h2>
        <span className="rotulo celebracao-verde">{jogo.ofensiva} {jogo.ofensiva === 1 ? 'dia' : 'dias seguidos'}</span>
      </div>
      <ol className="celebracao-semana">
        {intervalo(segunda, somarDias(segunda, 6)).map((dia, i) => {
          const ehHoje = dia === jogo.hoje.dia
          const r = jogo.dias.find((d) => d.dia === dia)
          const estado = r ? estadoDe(r) : 'vazio'
          const icone = ehHoje ? 'eco' : ESTADOS[estado].icone
          return (
            <li key={dia}>
              <span className="rotulo" aria-hidden="true">{ehHoje ? 'Hoje' : NOMES_DIAS[i][0].toUpperCase()}</span>
              <span className={`celebracao-dia ${ehHoje ? 'celebracao-hoje' : `casa-${estado}`}`}>{icone ? <Icone nome={icone} tamanho={18} /> : <i />}</span>
              <span className="so-leitor">{NOMES_DIAS[i]}{ehHoje && ', hoje'}: {dia > jogo.hoje.dia ? 'a caminho' : ESTADOS[estado].nome}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** Tela cheia da meta do dia. É sempre noturna, como no design, mesmo com o app no modo claro. */
export function Celebracao({ jogo, segunda, aoFechar }: { jogo: Jogo; segunda: boolean; aoFechar(): void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const registrar = useRegistrarFolha()
  const { hoje, nivel, xpNoNivel, xpDoNivel, ofensiva } = jogo
  const xp = usarContagem(hoje.xp)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    // Focar o botão rolaria telas pequenas até o fim, escondendo o broto.
    d.querySelector('h1')!.focus({ preventScroll: true })
    return registrar(d)
  }, [registrar])
  return (
    <dialog ref={ref} className="celebracao noite" aria-labelledby="celebracao-titulo" onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <div className="celebracao-corpo">
        <Broto />
        <header className="centro">
          <h1 id="celebracao-titulo" tabIndex={-1}>{tituloCelebracao(hoje, segunda)}</h1>
          <p className="suave">Você regou seus hábitos e eles agradecem.</p>
        </header>
        <section className="cartao pilha" aria-label="XP conquistado hoje">
          <div className="linha entre">
            <div>
              <p className="rotulo suave">XP do dia</p>
              <p className="celebracao-xp"><span aria-hidden="true">+{xp} XP</span><span className="so-leitor">{hoje.xp} XP</span></p>
            </div>
            <span className="pilula celebracao-nivel"><Icone nome="star" tamanho={16} />Nível {nivel}</span>
          </div>
          <Barra valor={xpNoNivel} maximo={xpDoNivel} rotulo={`Progresso para o nível ${nivel + 1}`} cor="amarelo" />
          <div className="linha entre rotulo">
            <span className="suave">{xpNoNivel} / {xpDoNivel} XP</span>
            <span>Faltam {xpDoNivel - xpNoNivel} XP para o Nível {nivel + 1}</span>
          </div>
        </section>
        <div className="celebracao-dupla">
          <section className="cartao" aria-label="Ofensiva">
            <span className="ficha celebracao-fogo"><Icone nome="local_fire_department" /></span>
            <p className="celebracao-laranja">Ofensiva: {ofensiva} {ofensiva === 1 ? 'dia' : 'dias'}</p>
            <p className="rotulo suave">{ofensiva === 1 ? 'Um bom começo' : 'Ritmo firme'}</p>
          </section>
          <section className="cartao" aria-label="Hábitos">
            <span className="ficha celebracao-feitos"><Icone nome="check_circle" /></span>
            <p className="celebracao-verde">Hábitos: {hoje.cumpridos} de {hoje.total}</p>
            <p className="rotulo suave">Meta batida</p>
          </section>
        </div>
        <Semana jogo={jogo} />
        <footer>
          <Botao onClick={aoFechar}><Icone nome="celebration" tamanho={20} />Colher XP</Botao>
          <a href="#hoje" onClick={aoFechar}>Ver resumo do dia</a>
        </footer>
      </div>
    </dialog>
  )
}
