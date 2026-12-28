import { useLiveQuery } from 'dexie-react-hooks'
import { gravarConfig, lerConfig } from '../../dados/banco'
import { usarSalvar } from '../../estado/usarSalvar'
import { diaLocal, diasEntre, somarDias } from '../../regras/datas'
import type { Dia } from '../../tipos'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'

export function AvisoBackup({ hoje, inicio }: { hoje: Dia; inicio?: Dia }) {
  const c = useLiveQuery(async () => ({ ultimo: await lerConfig<number>('ultimoBackup'), adiado: await lerConfig<Dia>('backupAdiadoAte') }))
  const salvar = usarSalvar()
  if (!c || !inicio || (c.adiado ?? '') > hoje) return null
  const dias = diasEntre(c.ultimo ? diaLocal(new Date(c.ultimo)) : inicio, hoje)
  if (dias < 7) return null
  return (
    <Cartao className="pilha">
      <p>{c.ultimo ? `Seu último backup foi há ${dias} dias.` : 'Você ainda não fez backup.'} Leva dois toques.</p>
      <div className="linha">
        <a className="botao botao-suave" href="#ajustes/backup">Fazer backup</a>
        <Botao variante="neutro" onClick={() => salvar(async () => { await gravarConfig('backupAdiadoAte', somarDias(hoje, 1)) })}>Lembrar amanhã</Botao>
      </div>
    </Cartao>
  )
}
