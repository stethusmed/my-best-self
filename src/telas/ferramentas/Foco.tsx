import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from '../../dados/banco'
import { concluirTimer, iniciarTimer, pausarTimer, retomarTimer } from '../../dados/ferramentas'
import { lerBase } from '../../dados/operacoes'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import { decorridoMs, precisaConfirmar, relogio } from '../../regras/foco'
import { ativosEm } from '../../regras/habitos'
import type { Timer } from '../../tipos'
import { useAviso } from '../../ui/Aviso'
import { Barra } from '../../ui/Barra'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { Icone } from '../../ui/Icone'
import { Lumi } from '../../ui/Lumi'
import { lerValor } from '../hoje/valor'

/** O horário atual, atualizado a cada segundo e ao voltar para o app. */
function usarAgora(ligado: boolean): number {
  const [agora, setAgora] = useState(Date.now)
  useEffect(() => {
    const bater = () => setAgora(Date.now())
    bater()
    if (!ligado) return
    const t = setInterval(bater, 1000)
    document.addEventListener('visibilitychange', bater)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', bater) }
  }, [ligado])
  return agora
}

function EmAndamento({ t, nome }: { t: Timer; nome: string }) {
  const pausado = t.pausadoEm !== undefined
  const agora = usarAgora(!pausado)
  const [reais, setReais] = useState('')
  const [erro, setErro] = useState('')
  const avisar = useAviso()
  const salvar = usarSalvar()
  const ms = decorridoMs(t, agora)
  const esquecido = precisaConfirmar(t, agora)
  const completo = t.alvoMin !== undefined && ms >= t.alvoMin * 60_000

  const concluir = async () => {
    const minutos = esquecido ? lerValor(reais) : undefined
    if (minutos === null) return setErro('Digite os minutos, com um número maior que zero.')
    try {
      const r = await concluirTimer(Date.now(), minutos)
      if (!r) return
      if (!r.minutos) avisar('Menos de 1 minuto: nada foi registrado.')
      else avisar(`${nome}: ${r.minutos} min`, r.desfazer ? { rotulo: 'Desfazer', executar: () => { r.desfazer!().catch(() => avisar('Não consegui desfazer.')) } } : undefined)
    } catch (e) {
      setErro(e instanceof Error && e.name === 'Error' ? e.message : 'Não consegui salvar. Tente de novo.')
    }
  }
  const descartar = () => salvar(async () => { await db.timer.delete('atual'); return async () => { await db.timer.put(t) } }, 'Timer descartado')

  return (
    <Cartao className="centro foco">
      <Lumi humor={completo ? 'comemorando' : pausado ? 'descansando' : 'feliz'} tamanho={96} />
      <p>{nome}</p>
      {!esquecido && <p className="foco-tempo" role="timer">{relogio(ms)}</p>}
      {t.alvoMin !== undefined && !esquecido && <div className="largo"><Barra valor={ms} maximo={t.alvoMin * 60_000} rotulo="Tempo de foco" cor="verde" /></div>}
      {completo && !esquecido && <p role="status"><strong>Tempo completo.</strong> Pode concluir ou seguir mais um pouco.</p>}
      {esquecido && <>
        <p>O timer ficou ligado por mais de 4 horas.</p>
        <label className="campo largo">Quantos minutos foram de verdade?<input inputMode="numeric" value={reais} onChange={(e) => setReais(e.target.value)} /></label>
      </>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="linha largo">
        {!esquecido && <Botao className="cresce" variante="neutro" onClick={() => salvar(() => (pausado ? retomarTimer : pausarTimer)(Date.now()))}>
          <Icone nome={pausado ? 'play_arrow' : 'pause'} />{pausado ? 'Retomar' : 'Pausar'}
        </Botao>}
        <Botao className="cresce" onClick={concluir}><Icone nome="check" />Concluir</Botao>
      </div>
      <Botao variante="texto" onClick={descartar}>Descartar</Botao>
    </Cartao>
  )
}

export function Foco() {
  const hoje = usarHoje()
  const base = useLiveQuery(lerBase)
  const t = useLiveQuery(() => db.timer.get('atual').then((x) => x ?? null))
  const [habitoId, setHabitoId] = useState('')
  const [alvo, setAlvo] = useState<number | undefined>(25)
  const salvar = usarSalvar()
  if (!base || t === undefined) return null
  const nota = <p className="pequeno suave">O tempo continua contando com a tela bloqueada ou o app fechado, mas o app não toca alarme.</p>
  if (t) return <><EmAndamento key={t.inicio} t={t} nome={base.habitos.find((h) => h.id === t.habitoId)?.nome ?? 'Foco livre'} />{nota}</>
  return (
    <Cartao className="pilha">
      <label className="campo">Para qual hábito?
        <select value={habitoId} onChange={(e) => setHabitoId(e.target.value)}>
          <option value="">Foco livre</option>
          {ativosEm(base, hoje).filter((h) => h.tipo === 'duracao').map((h) => <option key={h.id} value={h.id}>{h.nome}</option>)}
        </select>
      </label>
      <div className="segmentos" role="group" aria-label="Tempo">
        {[15, 25, 50, undefined].map((m) => <button key={m ?? 0} type="button" aria-pressed={alvo === m} onClick={() => setAlvo(m)}>{m ? `${m} min` : 'Livre'}</button>)}
      </div>
      <Botao onClick={() => salvar(() => iniciarTimer(Date.now(), habitoId || undefined, alvo))}><Icone nome="play_arrow" />Começar</Botao>
      {nota}
    </Cartao>
  )
}
