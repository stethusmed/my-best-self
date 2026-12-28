import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { db } from '../../dados/banco'
import { criarHabito, editarHabito, lerDados, mudarEstado, type DadosHabito } from '../../dados/operacoes'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import type { Estado, Habito, Periodo, Tipo } from '../../tipos'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { Icone } from '../../ui/Icone'
import { lerValor } from '../hoje/valor'

const TIPOS: [Tipo, string][] = [['check', 'Feito ou não feito'], ['quantidade', 'Quantidade'], ['duracao', 'Duração em minutos'], ['sono', 'Sono']]
const PERIODOS: [Periodo, string][] = [['manhã', 'Manhã'], ['tarde', 'Tarde'], ['noite', 'Noite'], ['dia todo', 'Dia todo']]
const NOVO: DadosHabito = { nome: '', tipo: 'check', periodo: 'dia todo', situacao: 'novo', meta: 1, metaMinima: 1, frequencia: 'diaria', vezesPorSemana: 3 }
const VOLTAR = '#ajustes/habitos'

const emTexto = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')

interface Carregado { dados: DadosHabito; estado?: Estado; temRegistros: boolean; outros: Habito[] }

export function FormHabito({ id }: { id?: string }) {
  const carregado = useLiveQuery(async (): Promise<Carregado | null> => {
    const outros = (await db.habitos.toArray()).filter((h) => h.id !== id && !h.incluidoEm)
    if (!id) return { dados: NOVO, temRegistros: false, outros }
    if (!(await db.habitos.get(id))) return null
    const estado = (await db.versoesHabito.where({ habitoId: id }).sortBy('desde')).at(-1)!.estado
    return { dados: await lerDados(id), estado, temRegistros: (await db.registros.where({ habitoId: id }).count()) > 0, outros }
  }, [id])
  if (carregado === undefined) return null
  if (carregado === null) return <Cartao><p>Este hábito não existe mais.</p><a href={VOLTAR}>Ver hábitos</a></Cartao>
  return <Campos key={id ?? 'novo'} id={id} {...carregado} />
}

function Campos({ id, dados, estado, temRegistros, outros }: Carregado & { id?: string }) {
  const hoje = usarHoje()
  const salvar = usarSalvar()
  const [d, setD] = useState<DadosHabito>({ ...dados, vezesPorSemana: dados.vezesPorSemana ?? 3 })
  const fator = d.tipo === 'sono' ? 60 : 1
  const [meta, setMeta] = useState(emTexto(dados.meta / fator))
  const [minima, setMinima] = useState(emTexto(dados.metaMinima / fator))
  const [erro, setErro] = useState('')
  const gravando = useRef(false)
  const [arquivando, setArquivando] = useState(false)
  const mudar = (m: Partial<DadosHabito>) => setD({ ...d, ...m })
  const totais = outros.filter((h) => h.tipo === 'quantidade' && h.unidade && h.unidade === d.unidade?.trim())
  const sufixo = d.tipo === 'sono' ? ' (horas)' : d.tipo === 'duracao' ? ' (min)' : ''

  const emMetas = (n: number) => (d.tipo === 'sono' ? Math.round(n * 60) : n)

  const enviar = async () => {
    if (gravando.current) return
    const [a, b] = d.tipo === 'check' ? [1, 1] : [lerValor(meta), lerValor(minima)]
    if (a === null || b === null) return setErro('Preencha as metas com números maiores que zero.')
    const pronto: DadosHabito = {
      ...d, meta: emMetas(a), metaMinima: emMetas(b),
      unidade: d.tipo === 'quantidade' ? d.unidade?.trim() || undefined : d.tipo === 'duracao' ? 'min' : undefined,
      incluidoEm: d.tipo === 'quantidade' && totais.some((h) => h.id === d.incluidoEm) ? d.incluidoEm : undefined,
      vezesPorSemana: d.frequencia === 'semanal' ? d.vezesPorSemana : undefined,
    }
    gravando.current = true
    try {
      if (id) await editarHabito(id, pronto, hoje)
      else await criarHabito(pronto, hoje)
      location.hash = VOLTAR
    } catch (e) {
      setErro(e instanceof Error && e.name === 'Error' ? e.message : 'Não consegui salvar. Tente de novo.')
    } finally {
      gravando.current = false
    }
  }
  const trocarEstado = (novo: Estado, texto: string) => salvar(async () => { await mudarEstado(id!, novo, hoje); return () => mudarEstado(id!, estado!, hoje) }, texto)

  return (
    <form className="pilha formulario" noValidate onSubmit={(e) => { e.preventDefault(); enviar() }}>
      <label className="campo">Nome<input value={d.nome} maxLength={60} onChange={(e) => mudar({ nome: e.target.value })} /></label>
      <label className="campo">Tipo
        <select value={d.tipo} disabled={temRegistros} onChange={(e) => {
          const tipo = e.target.value as Tipo
          const [m, n] = { check: ['1', '1'], quantidade: ['5', '1'], duracao: ['20', '5'], sono: ['7', '6'] }[tipo]
          mudar({ tipo, unidade: undefined }); setMeta(m); setMinima(n)
        }}>{TIPOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
      </label>
      {temRegistros && <p className="pequeno suave">Já há registros. Para mudar o tipo ou a unidade, arquive este e crie outro.</p>}
      {d.tipo === 'quantidade' && <label className="campo">Unidade<input value={d.unidade ?? ''} disabled={temRegistros} maxLength={20} placeholder="ml, páginas, vezes" autoCapitalize="none" onChange={(e) => mudar({ unidade: e.target.value })} /></label>}
      {d.tipo !== 'check' && (
        <div className="linha">
          <label className="campo cresce">Meta mínima{sufixo}<input inputMode="decimal" value={minima} onChange={(e) => setMinima(e.target.value)} /></label>
          <label className="campo cresce">Meta completa{sufixo}<input inputMode="decimal" value={meta} onChange={(e) => setMeta(e.target.value)} /></label>
        </div>
      )}
      {id && <p className="pequeno suave">Mudanças de meta valem a partir de hoje. Os dias anteriores ficam como estavam.</p>}
      {totais.length > 0 && (
        <label className="campo">Faz parte de
          <select value={d.incluidoEm ?? ''} onChange={(e) => mudar({ incluidoEm: e.target.value || undefined })}>
            <option value="">Nenhum outro</option>{totais.map((h) => <option key={h.id} value={h.id}>{h.nome}</option>)}
          </select>
        </label>
      )}
      {d.tipo !== 'sono' && <label className="campo">Período<select value={d.periodo} onChange={(e) => mudar({ periodo: e.target.value as Periodo })}>{PERIODOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>}
      <fieldset className="pilha">
        <legend className="campo">Frequência</legend>
        <div className="segmentos">
          <button type="button" aria-pressed={d.frequencia === 'diaria'} onClick={() => mudar({ frequencia: 'diaria' })}>Todo dia</button>
          <button type="button" aria-pressed={d.frequencia === 'semanal'} onClick={() => mudar({ frequencia: 'semanal' })}>Alguns dias por semana</button>
        </div>
      </fieldset>
      {d.frequencia === 'semanal' && <label className="campo">Vezes por semana<select value={d.vezesPorSemana} onChange={(e) => mudar({ vezesPorSemana: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n}>{n}</option>)}</select></label>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <Botao type="submit">Salvar hábito</Botao>
      {estado && (
        <div className="linha quebra">
          {estado === 'ativo' && <Botao className="cresce" variante="neutro" onClick={() => trocarEstado('pausado', 'Hábito em pausa')}><Icone nome="pause" />Pausar</Botao>}
          {estado !== 'ativo' && <Botao className="cresce" variante="neutro" onClick={() => trocarEstado('ativo', 'Hábito ativo de novo')}><Icone nome="play_arrow" />Retomar</Botao>}
          {estado !== 'arquivado' && <Botao className="cresce" variante="neutro" onClick={() => setArquivando(true)}>Arquivar</Botao>}
        </div>
      )}
      {arquivando && estado !== 'arquivado' && (
        <Cartao className="pilha">
          <p>O hábito sai do seu dia, mas o histórico fica guardado. Você pode retomá-lo quando quiser.</p>
          <Botao variante="suave" onClick={async () => { if (await trocarEstado('arquivado', 'Hábito arquivado')) location.hash = VOLTAR }}>Sim, arquivar</Botao>
        </Cartao>
      )}
    </form>
  )
}
