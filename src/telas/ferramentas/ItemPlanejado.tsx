import { db } from '../../dados/banco'
import { usarSalvar } from '../../estado/usarSalvar'
import { resultadoNoDia } from '../../regras/habitos'
import type { Base, ItemPlano } from '../../tipos'
import { Icone } from '../../ui/Icone'

/** Um hábito planejado fica pronto quando é registrado; uma tarefa, quando é marcada. */
export const planoFeito = (p: ItemPlano, base: Base) => (p.habitoId ? resultadoNoDia(base, p.habitoId, p.dia) !== 'nada' : p.feito)

export function ItemPlanejado({ p, base, comApagar }: { p: ItemPlano; base: Base; comApagar?: boolean }) {
  const salvar = usarSalvar()
  const nome = p.habitoId ? base.habitos.find((h) => h.id === p.habitoId)?.nome ?? p.texto : p.texto
  const feito = planoFeito(p, base)
  return (
    <div className="linha">
      {p.habitoId
        ? <p className="opcao cresce"><Icone nome={feito ? 'check_circle' : 'event_repeat'} tamanho={22} rotulo={feito ? 'Feito:' : 'Hábito:'} />{nome}</p>
        : <label className="opcao cresce"><input type="checkbox" checked={feito} onChange={(e) => { const novo = e.target.checked; salvar(async () => { await db.planos.update(p.id, { feito: novo }) }) }} />{nome}</label>}
      {comApagar && <button type="button" className="botao-icone" aria-label={`Apagar ${nome}`} onClick={() => salvar(async () => { await db.planos.delete(p.id); return async () => { await db.planos.put(p) } }, 'Item apagado')}><Icone nome="close" tamanho={20} /></button>}
    </div>
  )
}
