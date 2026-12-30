import type { ReactNode } from 'react'

const TINTA = '#1F1B3A'
const CREME = '#FFF9F0'
const AMARELO = '#FFC94A'
const VERDE = '#14A38B'
const LARANJA = '#FF8A3D'
const linha = (cor: string, largura: number) => ({ stroke: cor, strokeWidth: largura, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' })

const Svg = ({ tamanho, children }: { tamanho: number; children: ReactNode }) =>
  <svg width={tamanho} height={tamanho} viewBox="0 0 36 36" aria-hidden="true">{children}</svg>

/** Um desenho por mês, de janeiro a dezembro. */
const MESES: ReactNode[] = [
  <><path d="M18 10C21.5 14 21.5 20 18 25C14.5 20 14.5 14 18 10Z" fill={AMARELO} /><circle cx="18" cy="26" r="2" fill={LARANJA} /></>,
  <><path d="M18 25C13 25 10 20 11 14C16 14 19 18 18 25Z" fill={VERDE} /><path d="M18 25C23 25 26 20 25 14C20 14 17 18 18 25Z" fill={CREME} /></>,
  <path d="M18 10L20.5 15.5H26L21.5 19L23 24.5L18 21.5L13 24.5L14.5 19L10 15.5H15.5Z" fill={LARANJA} />,
  <path d="M18 9.5C18 9.5 24 16.5 24 20.5C24 23.8 21.3 26.5 18 26.5S12 23.8 12 20.5C12 16.5 18 9.5 18 9.5Z" fill={AMARELO} />,
  <>{[0, 72, 144, 216, 288].map((g) => <ellipse key={g} cx="18" cy="13" rx="3.2" ry="4" transform={`rotate(${g} 18 18)`} fill={CREME} />)}<circle cx="18" cy="18" r="2.8" fill={AMARELO} /></>,
  <><path d="M18 9C20 13 24 15 23 20C22.5 23 20.5 24 18 24S13.5 23 13 20C12.5 17 15.5 16 18 9Z" fill={LARANJA} /><path d="M18 16C19 18 20.5 19 20 21.5C19.5 23 16.5 23 16 21.5C15.5 19.5 17 18.5 18 16Z" fill={AMARELO} /><path d="M12 26.5H24" {...linha(CREME, 2)} /></>,
  <><path d="M21 10C15 10.5 12 14.5 12 18.5S15.5 26 21 26C17.5 24 16.5 21 16.5 18S18 12 21 10Z" fill={AMARELO} /><circle cx="24" cy="15" r="1.3" fill={CREME} /><circle cx="23" cy="20.5" r="1" fill={CREME} /></>,
  <path d="M10 15H20C23.5 15 23.5 10.5 20.5 10.5M10 19H24C27 19 27 23.5 24 23.5M12 23H18C20.5 23 20.5 26.5 18 26.5" {...linha(CREME, 2)} />,
  <><path d="M18 26V17" {...linha(VERDE, 2.2)} /><path d="M18 18C13 18 11 15 11 11.5C15 11.5 18 14 18 18Z" fill={VERDE} /><path d="M18 20C22 20 25 17.5 25 14C21 14 18 16 18 20Z" fill={AMARELO} /></>,
  <><path d="M17 18C13 10 9 12 10 16C10.5 18 13 19 17 18C12 19 12 24 14.5 24.5C16.5 24.5 17 21 17 18Z" fill={LARANJA} /><path d="M19 18C23 10 27 12 26 16C25.5 18 23 19 19 18C24 19 24 24 21.5 24.5C19.5 24.5 19 21 19 18Z" fill={AMARELO} /><path d="M18 14V24" {...linha(CREME, 1.8)} /></>,
  <><path d="M12.5 21H24C26 21 27 19.5 27 18S25.5 15.3 24 15.3C23.5 12.5 21.5 11 19 11C16 11 14 13 13.8 15.5C11.5 15.5 10 16.8 10 18.5S11 21 12.5 21Z" fill={CREME} /><path d="M14 24L13.5 26M18.5 24L18 26M23 24L22.5 26" {...linha(AMARELO, 2)} /></>,
  <><circle cx="18" cy="18" r="4.5" fill={AMARELO} /><path d="M18 9.5V11M18 25V26.5M9.5 18H11M25 18H26.5M12 12L13 13M23 23L24 24M24 12L23 13M13 23L12 24" {...linha(LARANJA, 2)} /></>,
]
export const DesenhoMes = ({ mes, tamanho = 36 }: { mes: number; tamanho?: number }) =>
  <Svg tamanho={tamanho}><circle cx="18" cy="18" r="13" fill={TINTA} />{MESES[mes]}</Svg>

/** Desenhos das conquistas com níveis, pelo id da família. */
const FAMILIAS: Record<string, ReactNode> = {
  raiz: <><path d="M18 5C22.5 9 24.5 13.5 24.5 17.5S21.8 24 18 24S11.5 21.5 11.5 17.5S13.5 9 18 5Z" fill={TINTA} /><path d="M18 24V31M18 26.5L13.5 29.5M18 27.5L22.5 30.5" {...linha(TINTA, 2.5)} /></>,
  chuva: <><path d="M10.5 21H26C28.8 21 31 18.7 31 15.9S29 11 26.3 10.7C25.4 7.5 22.6 5.5 19.5 5.5C15.7 5.5 12.5 8.6 12.5 12.5C10 13 8 15 8 17.7C8 19.7 9 21 10.5 21Z" fill={CREME} /><path d="M13 25L11.8 29M19 25L17.8 29M25 25L23.8 29" {...linha(AMARELO, 2.8)} /></>,
  manha: <><circle cx="18" cy="17" r="6.5" fill={TINTA} /><path d="M18 5V7.5M9.5 8.5L11.3 10.3M26.5 8.5L24.7 10.3M6 17H8.5M27.5 17H30" {...linha(TINTA, 2.5)} /><path d="M5 27C9.5 22.5 14 22 18 24.5C22 22 26.5 22.5 31 27V30H5Z" fill={TINTA} /></>,
  noite: <><path d="M22.5 8C17.3 8.7 13.5 13 13.5 18.3S17.3 28 22.5 28.5C16.9 29.5 11.5 25.6 10.5 20S13.3 8.8 19 7.8C20.2 7.6 21.4 7.7 22.5 8Z" fill={TINTA} /><path d="M20.5 18C20.5 14 24.5 11.5 28.5 12.8C28.5 16.8 24.5 19.3 20.5 18Z" fill={TINTA} /></>,
  madrugador: <><path d="M18 5V9M9.5 8.5L11.8 11.5M26.5 8.5L24.2 11.5" {...linha(TINTA, 2.5)} /><path d="M9 24C9 19 13 15 18 15S27 19 27 24Z" fill={TINTA} /><path d="M5 27C10 23 14 23 18 25C22 23 26 23 31 27V30H5Z" fill={TINTA} /></>,
  fonte: <><path d="M18 6C18 6 27 16.5 27 22A9 9 0 0 1 9 22C9 16.5 18 6 18 6Z" fill={TINTA} /><path d="M12.5 22.5C14.5 21 16.5 21 18.5 22.5S22 24 23.5 22.5" {...linha(VERDE, 2.2)} /></>,
  leitor: <><path d="M7 11C11 9.5 15 10.5 18 13C21 10.5 25 9.5 29 11V26C25 24.5 21 25.5 18 28C15 25.5 11 24.5 7 26Z" fill={CREME} /><path d="M18 13V28" {...linha('#5B4BDB', 2)} /><path d="M18 12C18 8 21 6 24 7C24 10 21 12 18 12Z" fill={AMARELO} /></>,
  folego: <><path d="M8 27C13 27 14 19 19 19S24 11 29 11" {...linha(TINTA, 3.2)} /><path d="M8 14H15M10 19H14" {...linha(TINTA, 2.4)} /><circle cx="28" cy="24" r="3" fill={TINTA} /></>,
  recomeco: <><path d="M11 22C10 16 14 11 20 11C24 11 27 13.5 28 17" {...linha('#62DAC0', 2.8)} /><path d="M18 26C18 20 22 17 27 18C27 23 23 26 18 26Z" fill={CREME} /><circle cx="11" cy="25" r="2.2" fill={AMARELO} /></>,
}
export const DesenhoFamilia = ({ id }: { id: string }) => <Svg tamanho={34}>{FAMILIAS[id]}</Svg>
