import type { ButtonHTMLAttributes } from 'react'

type Props = { variante?: 'primario' | 'suave' | 'neutro' | 'texto' } & ButtonHTMLAttributes<HTMLButtonElement>

export function Botao({ variante = 'primario', className = '', ...resto }: Props) {
  return <button type="button" className={`botao botao-${variante} ${className}`} {...resto} />
}
