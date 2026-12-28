import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../dados/banco'
import { usarHoje } from '../../estado/usarHoje'
import { usarSalvar } from '../../estado/usarSalvar'
import type { BemEstar as Dados, Dia } from '../../tipos'
import { Cartao } from '../../ui/Cartao'
import { SeletorDia } from './SeletorDia'

type Campo = 'humor' | 'energia' | 'qualidadeSono'
export const ESCALAS: [Campo, string, string[]][] = [
  ['humor', 'Humor', ['Pesado', 'Baixo', 'Neutro', 'Bom', 'Leve']],
  ['energia', 'Energia', ['Esgotada', 'Baixa', 'Média', 'Boa', 'Alta']],
  ['qualidadeSono', 'Qualidade do sono', ['Ruim', 'Agitado', 'Razoável', 'Bom', 'Ótimo']],
]

export function BemEstar() {
  const hoje = usarHoje()
  // Sem escolha, acompanha o dia atual, mesmo se o app ficar aberto na virada.
  const [escolhido, setEscolhido] = useState<Dia | null>(null)
  const dia = escolhido ?? hoje
  const d = useLiveQuery(() => db.bemEstar.get(dia).then((x) => x ?? { dia }), [dia]) as Dados | undefined
  const salvar = usarSalvar()
  const marcar = (campo: Campo, n: number) => salvar(() => db.transaction('rw', db.bemEstar, async () => {
    const { [campo]: antes, ...resto } = (await db.bemEstar.get(dia)) ?? { dia }
    await db.bemEstar.put(antes === n ? resto as Dados : { ...resto, [campo]: n } as Dados)
  }))
  return <>
    <SeletorDia dia={dia} hoje={hoje} mudar={(d) => setEscolhido(d === hoje ? null : d)} />
    {d && ESCALAS.map(([campo, nome, rotulos]) => (
      <Cartao key={campo} className="pilha">
        <div className="linha entre"><h3>{nome}</h3><span className="pequeno suave">{d[campo] ? rotulos[d[campo] - 1] : 'Sem registro'}</span></div>
        <div className="segmentos" role="group" aria-label={nome}>
          {rotulos.map((r, i) => <button key={r} type="button" aria-label={`${i + 1}, ${r}`} aria-pressed={d[campo] === i + 1} onClick={() => marcar(campo, i + 1)}>{i + 1}</button>)}
        </div>
      </Cartao>
    ))}
  </>
}
