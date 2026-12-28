import { baseVazia, comHabito, registrar } from '../testes/fabricas'
import type { Base } from '../tipos'
import { intervalo } from './datas'
import { calcularJogo } from './jogo'
import { gerarResumo } from './resumo'

const HOJE = '2026-12-27'
function base(desde = '2026-12-14'): Base {
  const b = baseVazia()
  comHabito(b, { nome: 'Alongar', tipo: 'duracao', criadoEm: desde }, { meta: 20, metaMinima: 5 })
  comHabito(b, { nome: 'Sono', tipo: 'sono', criadoEm: desde }, { meta: 420, metaMinima: 360 })
  comHabito(b, { nome: 'Nadar', criadoEm: desde }, { frequencia: 'semanal', vezesPorSemana: 3 })
  return b
}
const resumo = (b: Base, extra = {}) => gerarResumo({ base: b, jogo: calcularJogo(b, HOJE), semana: '2026-12-21', hoje: HOJE, bemEstar: [], ...extra })

it('compara a semana com a anterior', () => {
  const b = base()
  for (const d of intervalo('2026-12-14', '2026-12-17')) { registrar(b, 'Alongar', d, 5); registrar(b, 'Sono', d, 400) }
  for (const d of intervalo('2026-12-21', '2026-12-27')) registrar(b, 'Alongar', d, 20)
  for (const d of intervalo('2026-12-21', '2026-12-25')) registrar(b, 'Sono', d, 435)
  registrar(b, 'Nadar', '2026-12-22'); registrar(b, 'Nadar', '2026-12-24')
  b.desafios.push({ id: 'd', semana: '2026-12-21', habitoId: 'Alongar', alvo: 5 })
  const texto = resumo(b, {
    revisao: { semana: '2026-12-21', funcionou: 'Alongar logo cedo.', travou: '', ajustar: 'Dormir antes das 23h.' },
    bemEstar: [{ dia: '2026-12-15', humor: 3 }, { dia: '2026-12-22', humor: 4 }, { dia: '2026-12-23', humor: 5 }],
  })
  expect(texto).toBe(`# Resumo da semana: 21/12 a 27/12

- XP dos hábitos: 140 (semana anterior: 40, +100)
- Dias com a meta batida: 5 de 7 (semana anterior: 4)
- Dias de volta cumpridos: 1 (semana anterior: 0)
- Ofensiva no fim da semana: 9 (recorde: 9)
- Desafios cumpridos: 1 de 1

## Constância por hábito

- Alongar: 100% (+43 pontos)
- Sono: 71% (+14 pontos)
- Nadar: 2 de 3 na semana (semana anterior: 0 de 3)

## Médias

- Sono: 7h15 (semana anterior: 6h40)
- Humor: 4,5 de 5 (semana anterior: 3)
- Energia: sem registro

## Revisão

- **O que funcionou:** Alongar logo cedo.
- **O que travou:** sem resposta
- **O que vou ajustar:** Dormir antes das 23h.
`)
})
it('na primeira semana, não compara com nada', () => {
  const texto = resumo(base('2026-12-24'))
  expect(texto).toContain('Primeira semana registrada.')
  expect(texto).not.toMatch(/semana anterior|pontos|NaN|undefined|null/)
  expect(texto).toContain('- Humor: sem registro')
})
it('o diário só entra quando é passado', () => {
  const diario = [{ dia: '2026-12-22', texto: 'Dia calmo.\nReguei as plantas.' }, { dia: '2026-12-10', texto: 'Outra semana' }]
  expect(resumo(base())).not.toContain('Diário')
  const texto = resumo(base(), { diario })
  expect(texto).toContain('## Diário\n\n### 22/12\n\nDia calmo.\nReguei as plantas.\n')
  expect(texto).not.toContain('Outra semana')
})
