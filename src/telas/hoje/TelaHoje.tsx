import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { db, gravarConfig, lerConfig } from '../../dados/banco'
import { mudarEstado } from '../../dados/operacoes'
import { usarHoje } from '../../estado/usarHoje'
import { usarJogo } from '../../estado/usarJogo'
import { usarSalvar } from '../../estado/usarSalvar'
import { sugestoesDeAjuste } from '../../regras/constancia'
import { somarDias } from '../../regras/datas'
import { ativosEm, primeiroUso, resultadoNoDia } from '../../regras/habitos'
import type { Jogo } from '../../regras/jogo'
import { situacaoSemanal } from '../../regras/semanais'
import { diasSemRegistro } from '../../regras/volta'
import { linkWidget } from '../../regras/widget'
import type { Base, Dia, Habito, Periodo } from '../../tipos'
import { Barra } from '../../ui/Barra'
import { Botao } from '../../ui/Botao'
import { Cabecalho } from '../../ui/Cabecalho'
import { Cartao } from '../../ui/Cartao'
import { Icone, type NomeIcone } from '../../ui/Icone'
import type { HumorLumi } from '../../ui/Lumi'
import { ItemPlanejado, planoFeito } from '../ferramentas/ItemPlanejado'
import { AvisoBackup } from './AvisoBackup'
import { BoasVindas } from './BoasVindas'
import { CartaoHabito } from './CartaoHabito'
import { DiaDaVolta } from './DiaDaVolta'
import { EditarDia } from './EditarDia'
import { RegistrarManha } from './RegistrarManha'
import { periodoAtual } from './valor'

type Grupo = Periodo | 'semana'
const GRUPOS: [Grupo, string, NomeIcone][] = [
  ['manhã', 'Manhã', 'wb_twilight'], ['tarde', 'Tarde', 'wb_sunny'], ['noite', 'Noite', 'bedtime'],
  ['dia todo', 'Dia todo', 'all_inclusive'], ['semana', 'Nesta semana', 'event_repeat'],
]

function humor(jogo: Jogo): HumorLumi {
  if (jogo.hoje.situacao === 'meta') return 'comemorando'
  if (jogo.pausa) return 'descansando'
  return jogo.hoje.cumpridos ? 'feliz' : 'neutro'
}

function Ofensiva({ jogo }: { jogo: Jogo }) {
  return <>
    {jogo.protecoes > 0 && <span className="pilula protecoes"><Icone nome="shield" tamanho={18} rotulo="Proteções de ofensiva:" />{jogo.protecoes}</span>}
    <span className="pilula pilula-fogo">
      <Icone nome={jogo.pausa ? 'pause_circle' : 'local_fire_department'} tamanho={20} rotulo={jogo.pausa ? 'Ofensiva em pausa, dias:' : 'Ofensiva, dias:'} />{jogo.ofensiva}
    </span>
  </>
}

function SugestaoAjuste({ base, hoje }: { base: Base; hoje: Dia }) {
  const adiadas = useLiveQuery(() => lerConfig<Record<string, Dia>>('sugestoesAdiadas').then((x) => x ?? {}))
  const salvar = usarSalvar()
  if (!adiadas) return null
  const s = sugestoesDeAjuste(base, hoje).find((x) => !(adiadas[x.habitoId] > hoje))
  const h = base.habitos.find((x) => x.id === s?.habitoId)
  if (!s || !h) return null
  return (
    <Cartao className="pilha">
      <p><strong>{h.nome} anda difícil.</strong> {s.tipo === 'reduzir' ? 'Que tal uma meta menor por enquanto?' : 'Que tal fazer só alguns dias por semana?'}</p>
      <div className="linha quebra">
        <a className="botao botao-suave" href={`#ajustes/${h.id}`}>Ajustar</a>
        <Botao variante="neutro" onClick={() => salvar(async () => { await mudarEstado(h.id, 'pausado', hoje); return () => mudarEstado(h.id, 'ativo', hoje) }, `${h.nome} em pausa`)}>Pausar</Botao>
        <Botao variante="neutro" onClick={() => salvar(async () => { await gravarConfig('sugestoesAdiadas', { ...adiadas, [h.id]: somarDias(hoje, 28) }) })}>Manter</Botao>
      </div>
    </Cartao>
  )
}

function TimerAtivo({ base }: { base: Base }) {
  const t = useLiveQuery(() => db.timer.get('atual'))
  if (!t) return null
  return (
    <a className="cartao linha item-link" href="#ferramentas/foco">
      <Icone nome="timer" /><span className="cresce"><strong>{base.habitos.find((h) => h.id === t.habitoId)?.nome ?? 'Foco livre'}</strong><span className="pequeno suave">{t.pausadoEm ? 'Timer em pausa' : 'Timer em andamento'}</span></span><Icone nome="chevron_right" />
    </a>
  )
}

function Planejado({ base, hoje }: { base: Base; hoje: Dia }) {
  const itens = useLiveQuery(() => db.planos.where({ dia: hoje }).toArray(), [hoje])
  const [aberto, setAberto] = useState(false)
  if (!itens?.length) return null
  return (
    <section className="grupo">
      <button type="button" className={`grupo-topo ${aberto ? 'aberto' : ''}`} aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <Icone nome="date_range" /><span className="cresce">Planejado para hoje</span>
        <span className="mono">{itens.filter((p) => planoFeito(p, base)).length} de {itens.length}</span>
        <Icone nome={aberto ? 'keyboard_arrow_up' : 'keyboard_arrow_down'} />
      </button>
      {aberto && <Cartao>{itens.map((p) => <ItemPlanejado key={p.id} p={p} base={base} />)}</Cartao>}
    </section>
  )
}

export function TelaHoje() {
  const hoje = usarHoje()
  const dados = usarJogo(hoje)
  const [mudados, setMudados] = useState<Partial<Record<Grupo, boolean>>>({})
  // A folha vale só para o dia em que foi aberta: se o dia virar, ela fecha e nada vai para o dia errado.
  const [folhaAberta, setFolhaAberta] = useState<{ qual: 'manha' | 'ontem'; dia: Dia } | null>(null)
  const folha = folhaAberta?.dia === hoje ? folhaAberta.qual : null
  const setFolha = (qual: 'manha' | 'ontem' | null) => setFolhaAberta(qual && { qual, dia: hoje })
  const [verTodosEm, setVerTodosEm] = useState('')
  const [recebidoEm, setRecebidoEm] = useState('')
  // Se a volta já estava cumprida ao abrir, a tela começa normal.
  const jaVoltou = useRef<{ dia: Dia; sim: boolean }>(undefined)
  if (!dados) return <main aria-busy="true" />
  const { base, jogo } = dados
  if (jaVoltou.current?.dia !== hoje) jaVoltou.current = { dia: hoje, sim: jogo.hoje.voltaCumprida }

  const ontem = jogo.dias.at(-2)
  const avisoOntem = ontem && ontem.total > 0 && ontem.situacao !== 'meta' && <>
    <Botao variante="texto" onClick={() => setFolha('ontem')}>Completar ontem</Botao>
    {folha === 'ontem' && <EditarDia dia={ontem.dia} base={base} aoFechar={() => setFolha(null)} />}
  </>

  // Com a meta batida, a celebração do dia já festeja a volta.
  if (jogo.hoje.ehDiaDeVolta && jogo.hoje.situacao !== 'meta' && !jaVoltou.current.sim && verTodosEm !== hoje) {
    const semHoje = !base.registros.some((r) => r.data === hoje)
    if (semHoje && recebidoEm !== hoje && diasSemRegistro(base, hoje) >= 3)
      return <BoasVindas ultimaChance={jogo.pausa ? jogo.ofensiva : undefined} aoSeguir={() => setRecebidoEm(hoje)} />
    return <DiaDaVolta base={base} jogo={jogo} dia={hoje} ontem={avisoOntem} aoVerTodos={() => setVerTodosEm(hoje)} />
  }

  const ativos = ativosEm(base, hoje)
  const semanais = new Set(ativosEm(base, hoje, 'semanal').map((h) => h.id))
  const grupoDe = (h: Habito): Grupo => (semanais.has(h.id) ? 'semana' : h.tipo === 'sono' ? 'manhã' : h.periodo)
  const feito = (h: Habito) => resultadoNoDia(base, h.id, hoje) !== 'nada'
  const agora = periodoAtual(new Date().getHours())
  const { cumpridos, necessarios, xp, situacao, total } = jogo.hoje

  return (
    <main>
      <Cabecalho titulo="Hoje" detalhe={`Nível ${jogo.nivel} · ${jogo.xpTotal.toLocaleString('pt-BR')} XP`} lumi={humor(jogo)} lado={<Ofensiva jogo={jogo} />} perfil />
      {total > 0 && (
        <Cartao className="pilha">
          <div className="linha entre">
            <strong className="pequeno">{situacao === 'meta' ? `Meta do dia batida: ${cumpridos} de ${total}` : `${cumpridos} de ${necessarios} para a meta`}</strong>
            {xp > 0 && <span className="pilula pilula-xp">+{xp} XP hoje</span>}
          </div>
          <Barra valor={cumpridos} maximo={necessarios} rotulo="Meta do dia" cor="verde" />
          <a className="botao botao-suave" href={linkWidget(jogo)}>Atualizar widget</a>
        </Cartao>
      )}
      <TimerAtivo base={base} />
      {!ativos.length && (
        <Cartao className="centro"><p>Nenhum hábito ativo hoje.</p><a className="botao botao-primario" href="#ajustes">Escolher hábitos</a></Cartao>
      )}
      {GRUPOS.map(([grupo, nome, icone]) => {
        const lista = ativos.filter((h) => grupoDe(h) === grupo)
        if (!lista.length) return null
        const situacoes = new Map(grupo === 'semana' ? lista.map((h) => [h.id, situacaoSemanal(base, h.id, hoje)]) : [])
        const exige = [...situacoes.values()].some((s) => s.exigeHoje)
        const aberto = mudados[grupo] ?? (grupo === agora || exige)
        const pendentes = lista.filter((h) => !feito(h))
        return (
          <section key={grupo} className="grupo">
            <button type="button" className={`grupo-topo ${aberto ? 'aberto' : ''}`} aria-expanded={aberto} onClick={() => setMudados({ ...mudados, [grupo]: !aberto })}>
              <Icone nome={icone} /><span className="cresce">{nome}</span>
              <span className="mono">{lista.length - pendentes.length} de {lista.length}</span>
              <Icone nome={aberto ? 'keyboard_arrow_up' : 'keyboard_arrow_down'} />
            </button>
            {aberto && <>
              {grupo === 'manhã' && pendentes.length > 1 && <Botao variante="suave" onClick={() => setFolha('manha')}>Registrar a manhã</Botao>}
              {lista.map((h) => {
                const s = situacoes.get(h.id)
                return (
                  <div key={`${h.id}-${hoje}`} className="pilha">
                    {s?.exigeHoje && <p className="rotulo destaque">{s.aindaPossivel < s.meta ? `Ainda dá para fazer ${s.aindaPossivel} de ${s.meta}` : 'Hoje conta para fechar a semana'}</p>}
                    <CartaoHabito habito={h} base={base} dia={hoje} semanal={s} hoje />
                  </div>
                )
              })}
            </>}
          </section>
        )
      })}
      <Planejado base={base} hoje={hoje} />
      <AvisoBackup hoje={hoje} inicio={primeiroUso(base)} />
      <SugestaoAjuste base={base} hoje={hoje} />
      {avisoOntem}
      {folha === 'manha' && (
        <RegistrarManha base={base} dia={hoje} habitos={ativos.filter((h) => grupoDe(h) === 'manhã' && !feito(h))} aoFechar={() => setFolha(null)} />
      )}
    </main>
  )
}
