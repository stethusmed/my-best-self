import { useState } from 'react'
import { aplicarTema, lerTema, type Tema } from '../../ui/tema'

const OPCOES: [Tema, string][] = [['automatico', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']]

export function SecaoAparencia() {
  const [tema, setTema] = useState(lerTema)
  return (
    <section className="bloco">
      <h2>Aparência</h2>
      <div className="segmentos">
        {OPCOES.map(([t, nome]) => <button key={t} type="button" aria-pressed={tema === t} onClick={() => { aplicarTema(t); setTema(t) }}>{nome}</button>)}
      </div>
    </section>
  )
}
