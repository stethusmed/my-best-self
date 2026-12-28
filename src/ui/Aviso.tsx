import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

interface Acao { rotulo: string; executar(): void }
interface Mensagem { n: number; texto: string; acao?: Acao }
type Avisar = (texto: string, acao?: Acao) => void

const Contexto = createContext<Avisar>(() => {})
export const useAviso = () => useContext(Contexto)

export function ProvedorAviso({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<Mensagem | null>(null)
  const avisar = useCallback<Avisar>((texto, acao) => setMsg((a) => ({ n: (a?.n ?? 0) + 1, texto, acao })), [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 6000)
    return () => clearTimeout(t)
  }, [msg])
  return (
    <Contexto value={avisar}>
      {children}
      <div className="aviso-area" role="status">
        {msg && (
          <div className="aviso" key={msg.n}>
            <span>{msg.texto}</span>
            {msg.acao && <button type="button" onClick={() => { msg.acao!.executar(); setMsg(null) }}>{msg.acao.rotulo}</button>}
          </div>
        )}
      </div>
    </Contexto>
  )
}
