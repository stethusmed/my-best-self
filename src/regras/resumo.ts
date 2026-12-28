import type { Base, BemEstar, Dia, EntradaDiario, Revisao } from '../tipos'
import { constancia } from './constancia'
import { intervalo, somarDias } from './datas'
import { valorNoDia, versaoEm } from './habitos'
import { diasFeitosNaSemana, progressoDesafio, vezesNaSemana, type Jogo } from './jogo'

interface Entrada { base: Base; jogo: Jogo; semana: Dia; hoje: Dia; revisao?: Revisao; bemEstar: BemEstar[]; diario?: EntradaDiario[] }

const curta = (d: Dia) => `${d.slice(8)}/${d.slice(5, 7)}`
const numero = (n: number) => (Math.round(n * 10) / 10).toLocaleString('pt-BR')
const horas = (min: number) => { const m = Math.round(min); return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` }
const sinal = (n: number) => (n > 0 ? `+${n}` : String(n))
const media = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : undefined)

export function gerarResumo({ base, jogo, semana, hoje, revisao, bemEstar, diario }: Entrada): string {
  const anterior = somarDias(semana, -7)
  const domingo = somarDias(semana, 6)
  const fim = domingo < hoje ? domingo : hoje
  const primeira = !jogo.dias.some((d) => d.dia < semana)
  const entre = (s: Dia) => jogo.dias.filter((d) => d.dia >= s && d.dia <= somarDias(s, 6))

  const conta = (s: Dia) => {
    const dias = entre(s)
    const dosDias = <T,>(f: (d: Dia) => T | undefined) => intervalo(s, somarDias(s, 6)).map(f).filter((x) => x !== undefined && x !== 0) as T[]
    const escala = (campo: 'humor' | 'energia') => media(dosDias((d) => bemEstar.find((b) => b.dia === d)?.[campo]))
    return {
      total: dias.length,
      xp: dias.reduce((t, d) => t + d.xp, 0),
      metas: dias.filter((d) => d.situacao === 'meta').length,
      voltas: dias.filter((d) => d.voltaCumprida).length,
      sono: media(dosDias((d) => base.habitos.reduce((t, h) => t + (h.tipo === 'sono' ? valorNoDia(base, h.id, d) : 0), 0))),
      humor: escala('humor'), energia: escala('energia'),
    }
  }
  const a = conta(semana)
  const b = conta(anterior)
  const antes = (texto: string) => (primeira ? '' : ` (semana anterior: ${texto})`)

  const habitos = base.habitos.flatMap((h) => {
    const c = constancia(base, h.id, semana, fim)
    if (c === null) return []
    if (versaoEm(base, h.id, fim)?.frequencia === 'semanal') {
      const sessoes = (s: Dia, ate: Dia) => `${diasFeitosNaSemana(base, h.id, s, hoje)} de ${vezesNaSemana(base, h.id, ate)}`
      const havia = constancia(base, h.id, anterior, somarDias(semana, -1)) !== null
      return [`- ${h.nome}: ${sessoes(semana, fim)} na semana${havia ? antes(sessoes(anterior, somarDias(semana, -1))) : ''}`]
    }
    const p = constancia(base, h.id, anterior, somarDias(semana, -1))
    const pontos = Math.round(c * 100) - Math.round((p ?? 0) * 100)
    return [`- ${h.nome}: ${Math.round(c * 100)}%${p === null ? '' : ` (${sinal(pontos)} pontos)`}`]
  })

  const linhaMedia = (nome: string, atual: number | undefined, passada: number | undefined, f: (n: number) => string, sufixo = '') =>
    `- ${nome}: ${atual === undefined ? 'sem registro' : f(atual) + sufixo}${passada === undefined ? '' : antes(f(passada))}`
  const desafios = base.desafios.filter((d) => d.semana === semana)
  const responder = (t?: string) => t?.trim() || 'sem resposta'
  const doDiario = diario?.filter((d) => d.dia >= semana && d.dia <= domingo).sort((x, y) => x.dia.localeCompare(y.dia)) ?? []

  const partes = [
    `# Resumo da semana: ${curta(semana)} a ${curta(domingo)}`,
    ...(primeira ? ['Primeira semana registrada.'] : []),
    [
      `- XP dos hábitos: ${numero(a.xp)}${antes(`${numero(b.xp)}, ${sinal(a.xp - b.xp)}`)}`,
      `- Dias com a meta batida: ${a.metas} de ${a.total}${antes(String(b.metas))}`,
      `- Dias de volta cumpridos: ${a.voltas}${antes(String(b.voltas))}`,
      `- Ofensiva no fim da semana: ${entre(semana).at(-1)?.ofensiva ?? 0} (recorde: ${jogo.recorde})`,
      ...(desafios.length ? [`- Desafios cumpridos: ${desafios.filter((d) => progressoDesafio(base, d, hoje).cumprido).length} de ${desafios.length}`] : []),
    ].join('\n'),
    ...(habitos.length ? ['## Constância por hábito', habitos.join('\n')] : []),
    '## Médias',
    [
      linhaMedia('Sono', a.sono, b.sono, horas),
      linhaMedia('Humor', a.humor, b.humor, numero, ' de 5'),
      linhaMedia('Energia', a.energia, b.energia, numero, ' de 5'),
    ].join('\n'),
    '## Revisão',
    [
      `- **O que funcionou:** ${responder(revisao?.funcionou)}`,
      `- **O que travou:** ${responder(revisao?.travou)}`,
      `- **O que vou ajustar:** ${responder(revisao?.ajustar)}`,
    ].join('\n'),
    ...(doDiario.length ? ['## Diário', ...doDiario.flatMap((d) => [`### ${curta(d.dia)}`, d.texto.trim()])] : []),
  ]
  return partes.join('\n\n') + '\n'
}
