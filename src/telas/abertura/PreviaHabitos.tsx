import { useState } from 'react'
import { gravarHabitos, type LeituraHabitos } from '../../dados/importarHabitos'
import { usarSalvar } from '../../estado/usarSalvar'
import type { Dia } from '../../tipos'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'

export const plural = (n: number, um: string, varios: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`

export function PreviaHabitos({ leitura, hoje, aoTerminar, aoCancelar }: { leitura: LeituraHabitos; hoje: Dia; aoTerminar(): void; aoCancelar(): void }) {
  const { novos, repetidos, possiveisInclusoes } = leitura
  const [respostas, setRespostas] = useState<Record<string, boolean>>({})
  const [gravando, setGravando] = useState(false)
  const salvar = usarSalvar()
  const chave = (p: [number, number]) => p.join('-')
  const aceitas = possiveisInclusoes.filter((p) => respostas[chave(p)])
  // Depois de um "sim", as perguntas que o contradizem somem: só existe um nível de inclusão.
  const cabe = ([a, b]: [number, number]) => aceitas.every(([x, y]) => (x === a && y === b) || (x !== a && x !== b && y !== a))
  const inclusoes = aceitas.filter(cabe)

  const adicionar = async () => {
    setGravando(true)
    if (await salvar(() => gravarHabitos(novos, inclusoes, hoje))) aoTerminar()
    else setGravando(false)
  }
  return (
    <div className="pilha">
      {repetidos.length > 0 && <p className="pequeno suave">Já existem e não serão duplicados: {repetidos.join(', ')}.</p>}
      {novos.length > 0 && <Cartao><ul className="lista-simples">{novos.map((h) => <li key={h.nome}>{h.nome}</li>)}</ul></Cartao>}
      {possiveisInclusoes.filter(cabe).map((p) => (
        <Cartao key={chave(p)} className="pilha">
          <p><strong>{novos[p[0]].nome} faz parte de {novos[p[1]].nome}?</strong></p>
          <p className="pequeno suave">Se sim, você registra uma vez e conta nos dois.</p>
          <div className="segmentos">
            {([['Sim', true], ['Não', false]] as const).map(([rotulo, v]) => (
              <button key={rotulo} type="button" aria-pressed={respostas[chave(p)] === v} onClick={() => setRespostas({ ...respostas, [chave(p)]: v })}>{rotulo}</button>
            ))}
          </div>
        </Cartao>
      ))}
      {novos.length > 0
        ? <Botao disabled={gravando} onClick={adicionar}>Adicionar {plural(novos.length, 'hábito', 'hábitos')}</Botao>
        : <p>Todos os hábitos deste arquivo já estão no app.</p>}
      <Botao variante="texto" onClick={aoCancelar}>Voltar</Botao>
    </div>
  )
}
