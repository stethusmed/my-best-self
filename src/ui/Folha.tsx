import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useRegistrarFolha } from './Aviso'
import { Icone } from './Icone'

export function Folha({ aberta, titulo, aoFechar, children }: { aberta: boolean; titulo: string; aoFechar(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const registrar = useRegistrarFolha()
  useEffect(() => {
    const d = ref.current
    if (!aberta || !d) return
    if (!d.open) d.showModal()
    return registrar(d)
  }, [aberta, registrar])
  if (!aberta) return null
  return (
    <dialog ref={ref} className="folha" aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); aoFechar() }}
      onClick={(e) => { if (e.target === e.currentTarget) aoFechar() }}>
      <div className="folha-corpo">
        <header className="folha-topo">
          <h2 id={id}>{titulo}</h2>
          <button type="button" className="botao-icone" aria-label="Fechar" onClick={aoFechar}><Icone nome="close" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
