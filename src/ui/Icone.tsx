import { icones } from './icones'

export type NomeIcone = keyof typeof icones

export function Icone({ nome, rotulo, tamanho = 24 }: { nome: NomeIcone; rotulo?: string; tamanho?: number }) {
  return (
    <svg className="icone" width={tamanho} height={tamanho} viewBox="0 -960 960 960" fill="currentColor"
      {...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true })}>
      <path d={icones[nome]} />
    </svg>
  )
}
