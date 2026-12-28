import { Cabecalho } from '../../ui/Cabecalho'
import { SecaoBackup } from './SecaoBackup'

export function TelaAjustes() {
  return (
    <main>
      <Cabecalho titulo="Ajustes" detalhe="Do seu jeito" />
      <SecaoBackup />
    </main>
  )
}
