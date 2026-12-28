import { db } from './banco'
import { gravarHabitos, lerArquivoHabitos } from './importarHabitos'
import { criarHabito, somar } from './operacoes'

const HOJE = '2026-12-27'
const alongar = { nome: 'Alongar', situacao: 'novo', tipo: 'duracao', periodo: 'tarde', frequencia: 'diaria', meta: 20, metaMinima: 5, unidade: 'min' }
const cha = { nome: 'Total de chá', situacao: 'retomada', tipo: 'quantidade', periodo: 'dia todo', frequencia: 'diaria', meta: 900, metaMinima: 300, unidade: 'ml' }
const copo = { ...cha, nome: 'Copo da manhã', periodo: 'manhã', meta: 300, metaMinima: 100 }
const sono = { ...alongar, nome: 'Sono', tipo: 'sono', meta: 7, metaMinima: 6.5, unidade: 'horas' }
const arquivo = (...habitos: unknown[]) => JSON.stringify({ versao: 1, habitos })
const ler = (texto: string, existentes: never[] = []) => {
  const r = lerArquivoHabitos(texto, existentes)
  if (!r.ok) throw new Error(r.erro)
  return r
}

beforeEach(async () => { await db.delete(); await db.open() })

it('converte o sono de horas para minutos', () => {
  expect(ler(arquivo(sono)).novos[0]).toMatchObject({ meta: 420, metaMinima: 390, unidade: undefined })
  expect(ler(arquivo({ ...sono, meta: 6.67 })).novos[0]).toMatchObject({ meta: 400 })
})
it('separa nomes repetidos, sem diferenciar maiúsculas e acentos', () => {
  const r = ler(arquivo(alongar, { ...alongar, nome: ' ALÔNGAR ' }, cha), [{ nome: 'total de cha' }] as never[])
  expect(r.novos.map((h) => h.nome)).toEqual(['Alongar'])
  expect(r.repetidos).toEqual(['ALÔNGAR', 'Total de chá'])
})
it('percebe que um hábito pode fazer parte de outro', () => {
  expect(ler(arquivo(cha, alongar, copo)).possiveisInclusoes).toEqual([[2, 0]])
  expect(ler(arquivo(cha, { ...copo, unidade: 'xícaras' })).possiveisInclusoes).toEqual([])
})
it('grava hábitos e ligações sem mexer nos registros', async () => {
  const antigo = await criarHabito({ nome: 'Desenhar', tipo: 'check', periodo: 'noite', situacao: 'novo', meta: 1, metaMinima: 1, frequencia: 'diaria' }, HOJE)
  await somar(antigo, HOJE, 1)
  const r = ler(arquivo(copo, cha))
  await gravarHabitos(r.novos, r.possiveisInclusoes, HOJE)
  const hs = await db.habitos.toArray()
  expect(hs).toHaveLength(3)
  expect(hs.find((h) => h.nome === 'Copo da manhã')!.incluidoEm).toBe(hs.find((h) => h.nome === 'Total de chá')!.id)
  expect(await db.registros.count()).toBe(1)
})
it.each([
  ['não é JSON', 'oi', 'JSON'],
  ['sem hábitos', '{"versao":1}', 'lista de hábitos'],
  ['outra versão', '{"versao":2,"habitos":[]}', 'versão'],
  ['mínima maior que a meta', arquivo({ ...alongar, metaMinima: 30 }), 'Alongar'],
  ['tipo desconhecido', arquivo({ ...alongar, tipo: 'outro' }), 'Alongar'],
  ['período desconhecido', arquivo({ ...alongar, periodo: 'madrugada' }), 'Alongar'],
  ['semanal sem vezes', arquivo({ ...alongar, frequencia: 'semanal' }), 'Alongar'],
  ['sem nome', arquivo({ ...alongar, nome: 3 }), 'item 1'],
])('recusa: %s', (_, texto, trecho) => {
  const r = lerArquivoHabitos(texto, [])
  expect(r.ok).toBe(false)
  expect(!r.ok && r.erro).toContain(trecho)
})
