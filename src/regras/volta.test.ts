import { baseVazia, comHabito, registrar } from '../testes/fabricas'
import { diasSemRegistro, sugerirVolta } from './volta'

const HOJE = '2026-12-27'

it('sugere os 3 mais constantes, sem sono, semanais nem incluídos', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Sono', tipo: 'sono' })
  comHabito(b, { nome: 'Nadar' }, { frequencia: 'semanal', vezesPorSemana: 2 })
  comHabito(b, { nome: 'Total', tipo: 'quantidade' })
  comHabito(b, { nome: 'Copo', tipo: 'quantidade', incluidoEm: 'Total' })
  comHabito(b, { nome: 'Alongar' }); comHabito(b, { nome: 'Regar' }); comHabito(b, { nome: 'Desenhar' })
  for (const d of ['2026-12-20', '2026-12-21', '2026-12-22']) for (const h of ['Sono', 'Nadar', 'Copo', 'Desenhar']) registrar(b, h, d)
  registrar(b, 'Regar', '2026-12-20')
  expect(sugerirVolta(b, HOJE)).toEqual(['Total', 'Desenhar', 'Regar'])
})
it('sem histórico, começa pelos de retomada e pelo menor esforço', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'Novo', criadoEm: HOJE })
  comHabito(b, { nome: 'Longo', criadoEm: HOJE, situacao: 'retomada', tipo: 'duracao' }, { meta: 60, metaMinima: 30 })
  comHabito(b, { nome: 'Curto', criadoEm: HOJE, situacao: 'retomada', tipo: 'duracao' }, { meta: 60, metaMinima: 5 })
  expect(sugerirVolta(b, HOJE)).toEqual(['Curto', 'Longo', 'Novo'])
})
it('devolve menos de 3 quando não há mais', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'A' }); comHabito(b, { nome: 'B' })
  expect(sugerirVolta(b, HOJE)).toHaveLength(2)
})
it('conta os dias completos sem registro', () => {
  const b = baseVazia()
  comHabito(b, { nome: 'A', criadoEm: '2026-12-01' })
  registrar(b, 'A', '2026-12-23')
  expect(diasSemRegistro(b, HOJE)).toBe(3)
  const novo = baseVazia()
  comHabito(novo, { nome: 'A', criadoEm: '2026-12-25' })
  expect(diasSemRegistro(novo, HOJE)).toBe(2)
  expect(diasSemRegistro(baseVazia(), HOJE)).toBe(0)
})
