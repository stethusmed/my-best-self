import { AVATAR_PADRAO, avatarValido } from '../regras/avatar'
import { montarBackup, restaurarBackup, validarBackup, type Backup } from './backup'
import { db, lerConfig } from './banco'
import { criarHabito, registrarSono, somar } from './operacoes'

const HOJE = '2026-12-27'
const AGORA = new Date(2026, 11, 27, 20)
const lido = (t: string) => { const r = validarBackup(t); if (!r.ok) throw new Error(r.erro); return r }

async function encher() {
  const base = { periodo: 'tarde', situacao: 'novo', frequencia: 'diaria' } as const
  const h = await criarHabito({ ...base, nome: 'Alongar', tipo: 'duracao', unidade: 'min', meta: 20, metaMinima: 5 }, '2026-12-20')
  const s = await criarHabito({ ...base, nome: 'Sono', tipo: 'sono', meta: 420, metaMinima: 360 }, '2026-12-20')
  await somar(h, '2026-12-21', 8)
  await registrarSono(s, HOJE, '23:00', '06:00')
  await db.percentuais.add({ desde: '2026-12-20', percentual: 70 })
  await db.timer.add({ id: 'atual', habitoId: h, inicio: 5, pausasMs: 0 })
  await db.focos.add({ id: 'f', dia: HOJE, minutos: 25 })
  await db.diario.add({ dia: HOJE, texto: 'Dia bom, com "aspas" e 🌱' })
  await db.bemEstar.add({ dia: HOJE, humor: 4 })
  await db.livros.add({ id: 'l', titulo: 'Livro', paginas: 100, paginaAtual: 10, estado: 'lendo' })
  await db.planos.add({ id: 'p', dia: HOJE, texto: 'Comprar vasos', feito: false })
  await db.revisoes.add({ semana: '2026-12-21', funcionou: 'a', travou: 'b', ajustar: 'c' })
  await db.desafios.add({ id: 'd', semana: '2026-12-21', habitoId: h, alvo: 3 })
  await db.conquistas.add({ id: 'primeiro-registro', dia: HOJE })
  await db.planosVolta.add({ dia: HOJE, habitoIds: [h] })
  await db.lembretes.add({ id: 'x', texto: 'Alongar', hora: '08:00', diasSemana: [0, 2] })
  await db.config.add({ chave: 'inicio', valor: true })
}

beforeEach(async () => { await db.delete(); await db.open() })

it('exporta e restaura tudo sem perder nada', async () => {
  await encher()
  const texto = await montarBackup(AGORA)
  const { backup, resumo } = lido(texto)
  expect(resumo).toEqual({ habitos: 2, registros: 2, de: '2026-12-21', ate: HOJE })
  const tabelas = db.tables.map((t) => t.name).filter((n) => n !== 'copiaSeguranca').sort()
  expect(Object.keys(backup.dados).sort()).toEqual(tabelas)
  for (const t of tabelas) expect(backup.dados[t], t).not.toHaveLength(0)
  await db.delete(); await db.open()
  await restaurarBackup(backup)
  expect(lido(await montarBackup(AGORA)).backup.dados).toEqual(backup.dados)
})

it('guarda uma cópia do que existia antes de restaurar', async () => {
  const vazio = lido(await montarBackup(AGORA)).backup
  await encher()
  const antes = await montarBackup(AGORA)
  await restaurarBackup(vazio)
  expect(await db.habitos.count()).toBe(0)
  const copia = (await db.copiaSeguranca.get('ultima'))!
  expect(lido(copia.texto).backup.dados).toEqual(lido(antes).backup.dados)
})

it('uma falha no meio mantém o que existia', async () => {
  await encher()
  const b = lido(await montarBackup(AGORA)).backup
  const quebrado: Backup = { ...b, dados: { ...b.dados, livros: [b.dados.livros[0], b.dados.livros[0]] } }
  await expect(restaurarBackup(quebrado)).rejects.toThrow()
  expect(await db.registros.count()).toBe(2)
  expect(await db.livros.count()).toBe(1)
  expect(await db.copiaSeguranca.count()).toBe(0)
})

describe('perfil no backup', () => {
  const AVATAR = { ...AVATAR_PADRAO, cabelo: 'black', pele: 'ebano' }
  const criarPerfil = () => db.config.bulkPut([{ chave: 'avatar', valor: AVATAR }, { chave: 'nome', valor: 'Alguém' }, { chave: 'vinculos', valor: { agua: ['x'] } }])
  const chaves = async () => (await db.config.toCollection().primaryKeys()).filter((c) => c !== 'inicio').sort()
  /** Como o app gravava antes do perfil existir. */
  const antigo = async () => JSON.stringify({ ...JSON.parse(await montarBackup(AGORA)), esquema: 1 })
  const TUDO = ['avatar', 'nome', 'vinculos']

  it('novo com avatar: volta igual em um aparelho vazio e troca o que havia', async () => {
    await encher(); await criarPerfil()
    const b = lido(await montarBackup(AGORA)).backup
    expect(b.esquema).toBe(2)
    await db.delete(); await db.open()
    await restaurarBackup(b)
    expect(avatarValido(await lerConfig('avatar'))).toEqual(AVATAR)
    expect(await lerConfig('nome')).toBe('Alguém')
    await db.config.put({ chave: 'avatar', valor: AVATAR_PADRAO })
    await restaurarBackup(b)
    expect(await lerConfig('avatar')).toEqual(AVATAR)
  })
  it('novo sem avatar: restaura exatamente o arquivo, e a cópia desfaz', async () => {
    await encher()
    const b = lido(await montarBackup(AGORA)).backup
    await criarPerfil()
    await restaurarBackup(b)
    expect(await chaves()).toEqual([])
    await restaurarBackup(lido((await db.copiaSeguranca.get('ultima'))!.texto).backup)
    expect(await lerConfig('avatar')).toEqual(AVATAR)
  })
  it('antigo, com avatar no aparelho: traz os registros e mantém o perfil', async () => {
    await encher()
    const b = lido(await antigo()).backup
    await db.delete(); await db.open()
    await criarPerfil()
    await restaurarBackup(b)
    expect(await db.registros.count()).toBe(2)
    expect(await lerConfig('inicio')).toBe(true)
    expect(await chaves()).toEqual(TUDO)
    expect(await lerConfig('avatar')).toEqual(AVATAR)
  })
  it('antigo, sem avatar no aparelho: traz tudo e não inventa perfil', async () => {
    await encher()
    const b = lido(await antigo()).backup
    await db.delete(); await db.open()
    await restaurarBackup(b)
    expect(await db.registros.count()).toBe(2)
    expect(await db.conquistas.toArray()).toEqual([{ id: 'primeiro-registro', dia: HOJE }])
    expect(await chaves()).toEqual([])
  })
})

describe('recusa arquivos estragados', () => {
  type Dados = Record<string, Record<string, unknown>[]>
  const com = (mudar: (b: { app: string; esquema: number; dados: Dados }) => void) => async () => {
    await encher()
    const b = JSON.parse(await montarBackup(AGORA))
    mudar(b)
    return JSON.stringify(b)
  }
  it.each<[string, () => Promise<string>, string]>([
    ['texto solto', async () => 'oi', 'não é um backup'],
    ['nulo', async () => 'null', 'não é um backup'],
    ['outro app', com((b) => { b.app = 'outro' }), 'não é um backup'],
    ['versão mais nova', com((b) => { b.esquema = 3 }), 'Este backup foi feito por uma versão mais nova do app.'],
    ['tabela ausente', com((b) => { delete b.dados.diario }), 'diario'],
    ['registro sem hábito', com((b) => { b.dados.registros[0].habitoId = 'sumiu' }), 'registros'],
    ['data impossível', com((b) => { b.dados.registros[0].data = '2026-02-30' }), 'registros'],
    ['valor negativo', com((b) => { b.dados.registros[0].valor = -5 }), 'registros'],
    ['valor em texto', com((b) => { b.dados.registros[0].valor = '5' }), 'registros'],
    ['hábito sem versão', com((b) => { b.dados.versoesHabito = [] }), 'habitos'],
    ['humor fora da escala', com((b) => { b.dados.bemEstar[0].humor = 9 }), 'bemEstar'],
    ['linha que não é objeto', com((b) => { b.dados.livros = [null as never] }), 'livros'],
  ])('%s', async (_, montar, trecho) => {
    const r = validarBackup(await montar())
    expect(r.ok).toBe(false)
    expect(!r.ok && r.erro).toContain(trecho)
  })
})
