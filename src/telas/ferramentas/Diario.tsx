import { useEffect, useRef, useState } from 'react'
import { db } from '../../dados/banco'
import { usarHoje } from '../../estado/usarHoje'
import type { Dia } from '../../tipos'
import { useAviso } from '../../ui/Aviso'
import { Cartao } from '../../ui/Cartao'
import { SeletorDia } from './SeletorDia'

function Texto({ dia }: { dia: Dia }) {
  const [texto, setTexto] = useState<string | null>(null)
  const [estado, setEstado] = useState<'' | 'salvo'>('')
  const pendente = useRef<string | null>(null)
  const avisar = useAviso()

  const gravar = useRef(async () => {
    const t = pendente.current
    if (t === null) return
    pendente.current = null
    try {
      await (t.trim() ? db.diario.put({ dia, texto: t }) : db.diario.delete(dia))
      setEstado('salvo')
    } catch {
      // Mantém o texto na fila, a não ser que já exista um mais novo.
      pendente.current ??= t
      avisar('Não consegui salvar o diário. Vou tentar de novo quando você escrever.')
    }
  }).current

  useEffect(() => {
    db.diario.get(dia).then((d) => setTexto(d?.texto ?? ''), () => avisar('Não consegui abrir o diário.'))
    document.addEventListener('visibilitychange', gravar)
    addEventListener('pagehide', gravar)
    return () => {
      document.removeEventListener('visibilitychange', gravar)
      removeEventListener('pagehide', gravar)
      gravar()
    }
  }, [dia, gravar, avisar])

  useEffect(() => {
    if (pendente.current === null) return
    const t = setTimeout(gravar, 500)
    return () => clearTimeout(t)
  }, [texto, gravar])

  if (texto === null) return null
  return (
    <Cartao className="pilha">
      <textarea className="entrada diario" aria-label="Texto do dia" placeholder="Como foi o dia?" value={texto}
        onChange={(e) => { pendente.current = e.target.value; setEstado(''); setTexto(e.target.value) }} onBlur={gravar} />
      <p className="pequeno suave" role="status">{estado === 'salvo' ? 'Salvo neste aparelho' : 'Salva sozinho enquanto você escreve'}</p>
    </Cartao>
  )
}

export function Diario() {
  const hoje = usarHoje()
  const [dia, setDia] = useState(hoje)
  return <><SeletorDia dia={dia} hoje={hoje} mudar={setDia} /><Texto key={dia} dia={dia} /></>
}
