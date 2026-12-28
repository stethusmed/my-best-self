import { somarDias } from '../../regras/datas'
import type { Dia } from '../../tipos'
import { Icone } from '../../ui/Icone'
import { porExtenso } from '../hoje/EditarDia'

export function SeletorDia({ dia, hoje, mudar }: { dia: Dia; hoje: Dia; mudar(d: Dia): void }) {
  return (
    <div className="linha entre">
      <button type="button" className="botao-icone redondo" aria-label="Dia anterior" onClick={() => mudar(somarDias(dia, -1))}><Icone nome="chevron_left" /></button>
      <strong>{dia === hoje ? 'Hoje' : porExtenso(dia)}</strong>
      <button type="button" className="botao-icone redondo" aria-label="Próximo dia" disabled={dia >= hoje} onClick={() => mudar(somarDias(dia, 1))}><Icone nome="chevron_right" /></button>
    </div>
  )
}
