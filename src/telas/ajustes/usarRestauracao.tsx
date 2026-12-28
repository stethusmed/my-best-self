import { useState } from 'react'
import { validarBackup } from '../../dados/backup'
import { ConfirmarRestauracao } from './ConfirmarRestauracao'

type Lido = Extract<ReturnType<typeof validarBackup>, { ok: true }>

/** Valida o texto de um backup e mostra a confirmação antes de trocar os dados. */
export function usarRestauracao(aoTerminar: () => void = () => {}) {
  const [lido, setLido] = useState<Lido | null>(null)
  const [erro, setErro] = useState('')
  const ler = (texto: string) => {
    const r = validarBackup(texto)
    setErro(r.ok ? '' : r.erro)
    setLido(r.ok ? r : null)
  }
  const painel = <>
    {erro && <p className="erro" role="alert">{erro}</p>}
    {lido && <ConfirmarRestauracao backup={lido.backup} resumo={lido.resumo} aoCancelar={() => setLido(null)} aoTerminar={() => { setLido(null); aoTerminar() }} />}
  </>
  return { ler, painel }
}
