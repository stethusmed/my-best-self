import { usarPerfil } from '../estado/usarPerfil'
import type { Avatar as Dados } from '../regras/avatar'
import { Avatar, Broto } from './Avatar'

/** O avatar da pessoa, ou o broto enquanto ela não cria um. */
export const Retrato = ({ avatar }: { avatar: Dados | null }) => (avatar ? <Avatar avatar={avatar} /> : <Broto />)

export function LinkPerfil() {
  const perfil = usarPerfil()
  return <a className="botao-icone link-perfil" href="#perfil" aria-label="Meu perfil">{perfil && <Retrato avatar={perfil.avatar} />}</a>
}
