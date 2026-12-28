import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { db, gravarConfig, lerConfig } from '../../dados/banco'
import { usarHoje } from '../../estado/usarHoje'
import { usarJogo } from '../../estado/usarJogo'
import { usarSalvar } from '../../estado/usarSalvar'
import { diaDaSemana, inicioSemana, paraData, somarDias } from '../../regras/datas'
import type { Jogo } from '../../regras/jogo'
import { gerarResumo } from '../../regras/resumo'
import type { Base, Dia, Revisao as Dados } from '../../tipos'
import { useAviso } from '../../ui/Aviso'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { TextoParaCopiar } from '../../ui/TextoParaCopiar'

const curta = (d: Dia) => paraData(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
const PERGUNTAS = [['funcionou', 'O que funcionou?'], ['travou', 'O que travou?'], ['ajustar', 'O que vou ajustar?']] as const
const chaveRascunho = (semana: Dia) => `rascunhoRevisao-${semana}`

function Perguntas({ semana }: { semana: Dia }) {
  const inicial = useLiveQuery(async () => (await lerConfig<Dados>(chaveRascunho(semana))) ?? (await db.revisoes.get(semana)) ?? { semana, funcionou: '', travou: '', ajustar: '' })
  const [editado, setEditado] = useState<Dados | null>(null)
  const avisar = useAviso()
  const salvar = usarSalvar()
  const r = editado ?? inicial
  if (!r) return null
  const mudar = (m: Partial<Dados>) => {
    const novo = { ...r, ...m }
    setEditado(novo)
    gravarConfig(chaveRascunho(semana), novo).catch(() => avisar('Não consegui guardar o rascunho.'))
  }
  const concluir = () => salvar(() => db.transaction('rw', db.revisoes, db.config, async () => {
    await db.revisoes.put(r)
    await db.config.delete(chaveRascunho(semana))
  }), 'Revisão salva')
  return (
    <Cartao className="pilha">
      {PERGUNTAS.map(([campo, pergunta]) => <label key={campo} className="campo">{pergunta}<textarea rows={3} value={r[campo]} onChange={(e) => mudar({ [campo]: e.target.value })} /></label>)}
      <Botao onClick={concluir}>Salvar revisão</Botao>
    </Cartao>
  )
}

function Resumo({ semana, hoje, base, jogo }: { semana: Dia; hoje: Dia; base: Base; jogo: Jogo }) {
  // O diário começa sempre de fora: a escolha não fica guardada.
  const [comDiario, setComDiario] = useState(false)
  const d = useLiveQuery(async () => ({ revisao: await db.revisoes.get(semana), bemEstar: await db.bemEstar.toArray(), diario: await db.diario.toArray() }), [semana])
  const texto = useMemo(() => d && gerarResumo({ base, jogo, semana, hoje, revisao: d.revisao, bemEstar: d.bemEstar, diario: comDiario ? d.diario : undefined }), [d, base, jogo, semana, hoje, comDiario])
  if (texto === undefined) return null
  return (
    <section className="bloco">
      <h2>Resumo para o chat</h2>
      <label className="opcao"><input type="checkbox" checked={comDiario} onChange={(e) => setComDiario(e.target.checked)} />Incluir o diário desta semana</label>
      <TextoParaCopiar rotulo="Resumo da semana" botao="Copiar resumo" texto={texto} />
      <p className="pequeno suave">O texto traz os nomes dos seus hábitos e as respostas salvas. Confira antes de colar em outro lugar.</p>
    </section>
  )
}

export function Revisao() {
  const hoje = usarHoje()
  const dados = usarJogo(hoje)
  const [escolhida, setEscolhida] = useState<Dia | null>(null)
  if (!dados) return null
  const { base, jogo } = dados
  const primeira = inicioSemana(jogo.dias[0].dia)
  const ultima = diaDaSemana(hoje) === 6 ? inicioSemana(hoje) : somarDias(inicioSemana(hoje), -7)
  const semanas: Dia[] = []
  for (let s = ultima; s >= primeira; s = somarDias(s, -7)) semanas.push(s)
  if (!semanas.length) return <Cartao><p>Sua primeira revisão abre no domingo, {curta(somarDias(inicioSemana(hoje), 6))}.</p></Cartao>
  const semana = escolhida ?? semanas[0]
  return <>
    <label className="campo">Semana
      <select value={semana} onChange={(e) => setEscolhida(e.target.value)}>
        {semanas.map((s) => <option key={s} value={s}>{curta(s)} a {curta(somarDias(s, 6))}</option>)}
      </select>
    </label>
    <Perguntas key={semana} semana={semana} />
    <Resumo key={`r${semana}`} semana={semana} hoje={hoje} base={base} jogo={jogo} />
  </>
}
