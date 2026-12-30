import { inicioSemana, intervalo, somarDias } from './datas'
import type { Jogo } from './jogo'

/** Link que entrega ao Scriptable só o que o widget mostra. Quem recebe é public/MyBestSelf.js. */
export function linkWidget({ hoje, dias, ofensiva }: Jogo): string {
  const segunda = inicioSemana(hoje.dia)
  const feitos = new Set(dias.filter((d) => d.situacao === 'meta' || d.situacao === 'volta').map((d) => d.dia))
  return `scriptable:///run?${new URLSearchParams({
    scriptName: 'MyBestSelf',
    data: hoje.dia,
    ofensiva: String(ofensiva),
    semana: intervalo(segunda, somarDias(segunda, 6)).map((d) => (feitos.has(d) ? '1' : '0')).join(''),
    estado: hoje.situacao === 'meta' ? 'meta' : hoje.cumpridos > 0 ? 'andamento' : 'espera',
    faltam: String(Math.max(0, hoje.necessarios - hoje.cumpridos)),
  })}`
}
