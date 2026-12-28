import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { restaurarBackup, type Backup, type ResumoBackup } from '../../dados/backup'
import { db } from '../../dados/banco'
import { usarSalvar } from '../../estado/usarSalvar'
import { paraData } from '../../regras/datas'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { plural } from '../abertura/PreviaHabitos'

const contar = (h: number, r: number) => `${plural(h, 'hábito', 'hábitos')}, ${plural(r, 'registro', 'registros')}`
const curta = (d: string) => paraData(d).toLocaleDateString('pt-BR')

export function ConfirmarRestauracao({ backup, resumo, aoTerminar, aoCancelar }: { backup: Backup; resumo: ResumoBackup; aoTerminar(): void; aoCancelar(): void }) {
  const atual = useLiveQuery(async () => contar(await db.habitos.count(), await db.registros.count()))
  const [gravando, setGravando] = useState(false)
  const salvar = usarSalvar()
  const trocar = async () => {
    setGravando(true)
    if (await salvar(() => restaurarBackup(backup), 'Backup restaurado')) aoTerminar()
    else setGravando(false)
  }
  return (
    <Cartao className="pilha">
      <h3>Trocar os dados deste aparelho?</h3>
      <p className="rotulo suave">Agora no app</p>
      <p>{atual}</p>
      <p className="rotulo suave">No arquivo, de {new Date(backup.exportadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</p>
      <p>{contar(resumo.habitos, resumo.registros)}</p>
      {resumo.de && <p className="pequeno suave">Registros de {curta(resumo.de)} a {curta(resumo.ate!)}</p>}
      <p className="pequeno">Tudo o que está no app será substituído. Uma cópia do que existe agora fica guardada, para você poder desfazer.</p>
      <div className="linha">
        <Botao className="cresce" variante="neutro" onClick={aoCancelar}>Cancelar</Botao>
        <Botao className="cresce" disabled={gravando} onClick={trocar}>Substituir tudo</Botao>
      </div>
    </Cartao>
  )
}
