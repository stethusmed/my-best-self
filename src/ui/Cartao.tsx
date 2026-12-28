import type { HTMLAttributes } from 'react'

export function Cartao({ className = '', ...resto }: HTMLAttributes<HTMLElement>) {
  return <section className={`cartao ${className}`} {...resto} />
}
