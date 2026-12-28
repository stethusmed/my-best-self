import type { Lembrete } from '../tipos'
import { gerarIcs } from './ics'

const AGORA = new Date(2026, 11, 27, 10)
const l = (d: Partial<Lembrete> = {}): Lembrete => ({ id: 'a1', texto: 'Alongar', hora: '08:00', diasSemana: [0, 2], ...d })
const gerar = (...ls: Lembrete[]) => gerarIcs(ls, '2026-12-27', AGORA)

it('cria um evento semanal com alarme, no horário local', () => {
  const linhas = gerar(l()).split('\r\n')
  expect(linhas).toEqual(expect.arrayContaining([
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'UID:a1@my-best-self', 'DTSTART:20261228T080000', 'DURATION:PT10M',
    'RRULE:FREQ=WEEKLY;BYDAY=MO,WE', 'SUMMARY:Alongar', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'END:VALARM', 'END:VCALENDAR',
  ]))
  expect(linhas.at(-1)).toBe('')
  expect(gerar(l()).replaceAll('\r\n', '')).not.toMatch(/[\r\n]/)
})
it('a primeira ocorrência cai em um dia escolhido, a partir de hoje', () => {
  expect(gerar(l({ diasSemana: [6] }))).toContain('DTSTART:20261227T080000')
  expect(gerar(l({ diasSemana: [2, 4] }))).toContain('DTSTART:20261230T080000')
})
it('escapa pontuação e quebras de linha', () => {
  expect(gerar(l({ texto: 'Chá, água; "luz" \\ 🌱\nfim' }))).toContain('SUMMARY:Chá\\, água\\; "luz" \\\\ 🌱\\nfim')
})
it('dobra linhas longas em 75 bytes sem cortar caracteres', () => {
  const texto = 'Respirar com calma 🌱 é ótimo '.repeat(8).trim()
  const ics = gerar(l({ texto }))
  for (const linha of ics.split('\r\n')) expect(new TextEncoder().encode(linha).length).toBeLessThanOrEqual(75)
  expect(ics.replaceAll('\r\n ', '')).toContain(`SUMMARY:${texto}`)
  expect(ics).not.toContain('\uFFFD')
})
it('junta vários lembretes', () => {
  expect(gerar(l(), l({ id: 'b2' })).match(/BEGIN:VEVENT/g)).toHaveLength(2)
})
