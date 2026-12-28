import { Icone } from './Icone'

export function Voltar({ para, nome }: { para: string; nome: string }) {
  return <a className="voltar" href={para}><Icone nome="chevron_left" />{nome}</a>
}
