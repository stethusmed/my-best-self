import { useEffect, useState } from 'react'
import { diaLocal, somarDias, paraData } from '../regras/datas'
import type { Dia } from '../tipos'

/** O dia de hoje, atualizado à meia-noite e sempre que o app volta para a tela. */
export function usarHoje(): Dia {
  const [hoje, setHoje] = useState(() => diaLocal(new Date()))
  useEffect(() => {
    const conferir = () => setHoje(diaLocal(new Date()))
    const amanha = paraData(somarDias(hoje, 1)).setHours(0, 0, 1)
    const t = setTimeout(conferir, Math.max(1000, amanha - Date.now()))
    document.addEventListener('visibilitychange', conferir)
    addEventListener('pageshow', conferir)
    return () => {
      clearTimeout(t)
      document.removeEventListener('visibilitychange', conferir)
      removeEventListener('pageshow', conferir)
    }
  }, [hoje])
  return hoje
}
