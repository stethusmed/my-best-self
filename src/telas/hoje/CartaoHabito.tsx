import { useLiveQuery } from 'dexie-react-hooks'
import { useId, useState } from 'react'
import { db } from '../../dados/banco'
import { iniciarTimer } from '../../dados/ferramentas'
import { alternarCheck, limparDia, registrarNivel, somar } from '../../dados/operacoes'
import { usarSalvar } from '../../estado/usarSalvar'
import { resultado, valorNoDia, versaoEm } from '../../regras/habitos'
import type { SituacaoSemanal } from '../../regras/semanais'
import type { Base, Dia, Habito, Tipo } from '../../tipos'
import { Barra } from '../../ui/Barra'
import { Botao } from '../../ui/Botao'
import { Icone, type NomeIcone } from '../../ui/Icone'
import { FolhaSono } from './FolhaSono'
import { formatarValor, lerValor, numero, progresso, somasRapidas } from './valor'

const ICONES: Record<Tipo, NomeIcone> = { check: 'check_circle', quantidade: 'add_circle', duracao: 'schedule', sono: 'bedtime' }

function Marca({ estado }: { estado: 'nada' | 'minima' | 'completa' }) {
  return <span className={`marca marca-${estado}`}>{estado !== 'nada' && <Icone nome="check" tamanho={16} />}</span>
}

export function CartaoHabito({ habito, base, dia, semanal, hoje = false }: {
  habito: Habito; base: Base; dia: Dia; semanal?: SituacaoSemanal; hoje?: boolean
}) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const salvar = usarSalvar()
  const painel = useId()
  const timer = useLiveQuery(() => db.timer.get('atual'))
  const v = versaoEm(base, habito.id, dia)
  if (!v) return null
  const valor = valorNoDia(base, habito.id, dia)
  const estado = resultado(valor, v)
  const temRegistro = base.registros.some((r) => r.habitoId === habito.id && r.data === dia)
  const limpar = () => salvar(() => limparDia(id, dia), registrou('registros do dia removidos'))
  const { nome, id, tipo } = habito
  const registrou = (o: string) => `${nome}: ${o}`

  const ehCheck = tipo === 'check'
  const tocar = () => {
    if (ehCheck) salvar(() => alternarCheck(id, dia), estado === 'nada' ? registrou('feito') : undefined)
    else setAberto(!aberto)
  }
  const nivel = async (n: 'minima' | 'completa') => {
    if (await salvar(() => registrarNivel(id, dia, n), registrou(n === 'minima' ? 'versão mínima feita' : 'meta completa'))) setAberto(false)
  }
  const somarValor = async (n: number) => { if (await salvar(() => somar(id, dia, n), registrou(`mais ${formatarValor(habito, n)}`))) setTexto('') }
  const exato = () => {
    const n = lerValor(texto)
    if (n === null) return setErro('Digite um número maior que zero.')
    setErro('')
    somarValor(n)
  }

  const falta = Math.ceil(valor < v.meta ? v.meta - valor : v.meta)
  const abrirTimer = async () => {
    if (timer || await salvar(() => iniciarTimer(Date.now(), id, falta))) location.hash = 'ferramentas/foco'
  }

  const verbo = ehCheck ? (estado === 'nada' ? 'Concluir' : 'Desmarcar') : 'Registrar'
  const detalhe = ehCheck ? '' : progresso(habito, valor, v.meta)
  const dizer = [`${verbo} ${nome}`, detalhe, estado === 'minima' ? 'mínima feita' : estado === 'completa' && !ehCheck ? 'completa' : ''].filter(Boolean).join(', ')

  return (
    <article className={`habito habito-${estado} ${aberto ? 'aberto' : ''}`}>
      <button type="button" className="habito-topo" aria-label={dizer} aria-expanded={ehCheck ? undefined : aberto} aria-controls={ehCheck ? undefined : painel} onClick={tocar}>
        <Marca estado={estado} />
        <span className="cresce">
          <span className="habito-nome">{nome}</span>
          {detalhe && <span className="mono suave habito-valor">{detalhe}</span>}
          {semanal && <span className="mono suave habito-valor">{semanal.sessoes} de {semanal.meta} na semana</span>}
        </span>
        {estado === 'minima' && <span className="rotulo">Mínima</span>}
        {semanal && estado === 'nada' && semanal.sessoes < semanal.meta && !semanal.exigeHoje && <span className="pilula">Opcional hoje</span>}
        <Icone nome={ehCheck ? ICONES.check : aberto ? 'keyboard_arrow_up' : ICONES[tipo]} />
      </button>
      {estado === 'nada' && !ehCheck && valor > 0 && <Barra valor={valor} maximo={v.meta} rotulo={`Progresso de ${nome}`} />}
      {aberto && tipo === 'sono' && <FolhaSono habito={habito} dia={dia} aoLimpar={temRegistro ? limpar : undefined} aoFechar={() => setAberto(false)} />}
      {aberto && tipo !== 'sono' && (
        <div className="habito-painel" id={painel}>
          {estado !== 'completa' && (
            <div className="grade-2">
              {estado === 'nada' && v.metaMinima < v.meta && <Botao variante="suave" onClick={() => nivel('minima')}>Mínima</Botao>}
              <Botao onClick={() => nivel('completa')}>Completa</Botao>
            </div>
          )}
          <div className="grade-2">
            {somasRapidas(tipo, habito.unidade, v.meta).map((n) => (
              <Botao key={n} variante="neutro" className="mono" aria-label={`Somar ${formatarValor(habito, n)}`} onClick={() => somarValor(n)}>+{numero(n)}</Botao>
            ))}
            {hoje && tipo === 'duracao' && <Botao variante="neutro" className="mono" aria-label={timer ? 'Ver timer em andamento' : `Iniciar timer de ${falta} min`} onClick={abrirTimer}><Icone nome="timer" tamanho={20} />{timer ? 'Ver' : falta}</Botao>}
          </div>
          <form className="linha" noValidate onSubmit={(e) => { e.preventDefault(); exato() }}>
            <input className="entrada cresce" inputMode="decimal" autoComplete="off" placeholder="Outro valor"
              aria-label={`Outro valor${habito.unidade ? ` (${habito.unidade})` : ''}`} aria-invalid={!!erro} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <Botao variante="neutro" type="submit">Somar</Botao>
          </form>
          {erro && <p className="erro" role="alert">{erro}</p>}
          {temRegistro && (
            <Botao variante="texto" onClick={limpar}>Limpar este dia</Botao>
          )}
        </div>
      )}
    </article>
  )
}
