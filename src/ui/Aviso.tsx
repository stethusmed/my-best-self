import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface Acao { rotulo: string; executar(): void }
interface Mensagem { n: number; texto: string; acao?: Acao }
type Avisar = (texto: string, acao?: Acao) => void

const Contexto = createContext<Avisar>(() => {})
export const useAviso = () => useContext(Contexto)

type Registrar = (folha: HTMLElement) => () => void
const Folhas = createContext<Registrar>(() => () => {})
/** Uma folha modal bloqueia o que está fora dela, então o aviso precisa aparecer dentro da que estiver por cima. */
export const useRegistrarFolha = () => useContext(Folhas)

export function ProvedorAviso({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<Mensagem | null>(null)
  const avisar = useCallback<Avisar>((texto, acao) => setMsg((a) => ({ n: (a?.n ?? 0) + 1, texto, acao })), [])
  const [folhas, setFolhas] = useState<HTMLElement[]>([])
  const registrar = useCallback<Registrar>((folha) => {
    setFolhas((a) => [...a, folha])
    return () => setFolhas((a) => a.filter((x) => x !== folha))
  }, [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 6000)
    return () => clearTimeout(t)
  }, [msg])
  const area = (
    <div className="aviso-area" role="status">
      {msg && (
        <div className="aviso" key={msg.n}>
          <span>{msg.texto}</span>
          {msg.acao && <button type="button" onClick={() => { msg.acao!.executar(); setMsg(null) }}>{msg.acao.rotulo}</button>}
        </div>
      )}
    </div>
  )
  const folha = folhas.at(-1)
  return (
    <Contexto value={avisar}>
      <Folhas value={registrar}>{children}</Folhas>
      {folha ? createPortal(area, folha) : area}
    </Contexto>
  )
}
