import type { Dia, Lembrete } from '../tipos'
import { diaDaSemana, somarDias } from './datas'

const DIAS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

const escapar = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n')

/** O formato limita cada linha a 75 bytes; a continuação começa com um espaço. */
function dobrar(linha: string): string {
  const bytes = new TextEncoder()
  let saida = ''
  let tamanho = 0
  for (const c of linha) {
    const n = bytes.encode(c).length
    if (tamanho + n > 75) { saida += '\r\n '; tamanho = 1 }
    saida += c
    tamanho += n
  }
  return saida
}

/** Horários sem fuso: o calendário usa o horário local do aparelho. */
export function gerarIcs(lembretes: Lembrete[], hoje: Dia, agora: Date): string {
  const carimbo = agora.toISOString().replace(/[-:]|\.\d+/g, '')
  const eventos = lembretes.flatMap((l) => {
    const dias = [...l.diasSemana].sort((a, b) => a - b)
    let primeiro = hoje
    while (!dias.includes(diaDaSemana(primeiro)) && primeiro < somarDias(hoje, 7)) primeiro = somarDias(primeiro, 1)
    return [
      'BEGIN:VEVENT', `UID:${l.id}@my-best-self`, `DTSTAMP:${carimbo}`,
      `DTSTART:${primeiro.replaceAll('-', '')}T${l.hora.replace(':', '')}00`, 'DURATION:PT10M',
      `RRULE:FREQ=WEEKLY;BYDAY=${dias.map((d) => DIAS[d]).join(',')}`, `SUMMARY:${escapar(l.texto)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${escapar(l.texto)}`, 'END:VALARM', 'END:VEVENT',
    ]
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//My best self//PT-BR', 'CALSCALE:GREGORIAN', ...eventos, 'END:VCALENDAR', '']
    .map(dobrar).join('\r\n')
}
