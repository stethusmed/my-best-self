import { ativosEm } from '../../regras/habitos'
import { paraData } from '../../regras/datas'
import type { Base, Dia } from '../../tipos'
import { Folha } from '../../ui/Folha'
import { CartaoHabito } from './CartaoHabito'

export const porExtenso = (dia: Dia) => paraData(dia).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

export function EditarDia({ dia, base, aoFechar }: { dia: Dia; base: Base; aoFechar(): void }) {
  return (
    <Folha aberta titulo={porExtenso(dia)} aoFechar={aoFechar}>
      <p className="pequeno suave">Registre o que faltou ou corrija o que mudou. XP e ofensiva se ajustam sozinhos.</p>
      {ativosEm(base, dia).map((h) => <CartaoHabito key={h.id} habito={h} base={base} dia={dia} />)}
    </Folha>
  )
}
