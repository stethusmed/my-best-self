import { readFileSync } from 'node:fs'
import { cenario, registrar } from '../testes/fabricas'
import { calcularJogo } from './jogo'
import { linkWidget } from './widget'

const SCRIPT = readFileSync('public/MyBestSelf.js', 'utf8')
const AsyncFunction = (async () => {}).constructor as FunctionConstructor
const QUINTA = '2026-12-24'
const parametros = (link: string) => Object.fromEntries(new URL(link).searchParams)
const doApp = (letras: string, feitosHoje = 0) => {
  const b = cenario(letras, QUINTA)
  b.habitos.slice(0, feitosHoje).forEach((h) => registrar(b, h.id, QUINTA))
  return parametros(linkWidget(calcularJogo(b, QUINTA)))
}

/** Aceita qualquer chamada do Scriptable e anota os textos e os símbolos desenhados. */
function scriptable(arquivos: Record<string, string>) {
  const textos: string[] = []
  const avisos: string[] = []
  const widgets: any[] = []
  const pilha = (): any => ({
    addStack: pilha, addSpacer() {}, addImage: () => ({}), centerAlignContent() {}, layoutVertically() {}, setPadding() {},
    addText: (t: string) => { textos.push(t); return {} }, async presentMedium() {},
  })
  const globais = {
    Color: class {}, Size: class {}, Font: { boldSystemFont() {}, semiboldSystemFont() {}, systemFont() {} },
    SFSymbol: { named: (n: string) => { textos.push(`:${n}`); return { applyFont() {} } } },
    Image: { fromData: (x: unknown) => x }, Data: { fromBase64String: (x: string) => { expect(x).toMatch(/^iVBOR/); return x } },
    ListWidget: class { constructor() { return pilha() } },
    Alert: class { title = ''; addAction() {} async presentAlert() { avisos.push(this.title) } },
    Script: { setWidget: (w: unknown) => widgets.push(w), complete() {} },
    FileManager: { local: () => ({
      documentsDirectory: () => '/d', joinPath: (a: string, b: string) => `${a}/${b}`, fileExists: (p: string) => p in arquivos,
      readString: (p: string) => arquivos[p], writeString: (p: string, t: string) => { arquivos[p] = t },
    }) },
  }
  return { globais, textos, avisos, widgets }
}

async function rodar(quando: string, arquivos: Record<string, string>, queryParameters?: Record<string, string>) {
  vi.setSystemTime(new Date(`${quando}T10:00:00`))
  const { globais, ...saida } = scriptable(arquivos)
  const nomes = { ...globais, args: { queryParameters: queryParameters ?? {} }, config: { runsInWidget: !queryParameters } }
  await new AsyncFunction(...Object.keys(nomes), SCRIPT)(...Object.values(nomes))
  return saida
}

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }) })
afterEach(() => vi.useRealTimers())

describe('link do app', () => {
  it('leva só ofensiva, semana, estado da meta e data', () => {
    expect(doApp('MMMMM', 5)).toEqual({ scriptName: 'MyBestSelf', data: QUINTA, ofensiva: '5', semana: '1110000', estado: 'andamento', faltam: '2' })
  })
  it.each([[0, 'espera', '7'], [1, 'andamento', '6'], [7, 'meta', '0']])('com %i feitos: %s', (feitos, estado, faltam) => {
    expect(doApp('MM', feitos)).toMatchObject({ estado, faltam })
  })
  it('o dia de volta conta na semana, e a falha não', () => {
    expect(doApp('MFV').semana).toBe('1010000')
  })
})

describe('script do widget', () => {
  it.each<[number, string[]]>([
    [0, [':flame.fill', '5 dias', 'Seu broto está com sede', ':checkmark', ':checkmark', ':checkmark', 'Q', 'S', 'S', 'D']],
    [5, [':flame.fill', '5 dias', 'Quase lá, faltam 2 hoje', ':checkmark', ':checkmark', ':checkmark', 'Q', 'S', 'S', 'D']],
    [7, [':flame.fill', '6 dias', 'Dia florescido! Meta batida', ':checkmark', ':checkmark', ':checkmark', ':checkmark', 'S', 'S', 'D']],
  ])('com %i hábitos feitos hoje', async (feitos, esperado) => {
    const arquivos = {}
    await rodar(QUINTA, arquivos, doApp('MMMMM', feitos))
    const { textos, widgets } = await rodar(QUINTA, arquivos)
    expect(textos).toEqual(esperado)
    expect(widgets[0].url).toBe('webapp://stethusmed.github.io/my-best-self/')
  })
  it('escreve a frase no singular e sem "quase" quando falta muito', async () => {
    expect((await rodar(QUINTA, {}, doApp('MM', 6))).textos).toContain('Quase lá, falta 1 hoje')
    expect((await rodar(QUINTA, {}, doApp('MM', 1))).textos).toContain('Faltam 6 hoje')
  })
  it('no dia seguinte espera, com a ofensiva só se a meta foi batida', async () => {
    const batida = {}
    await rodar(QUINTA, batida, doApp('MMMMM', 7))
    expect((await rodar('2026-12-25', batida)).textos.slice(0, 3)).toEqual([':flame.fill', '6 dias', 'Seu broto está com sede'])
    const aberta = {}
    await rodar(QUINTA, aberta, doApp('MMMMM', 5))
    expect((await rodar('2026-12-25', aberta)).textos.slice(0, 2)).toEqual(['Novo dia', 'Seu broto está com sede'])
  })
  it('dois dias depois não garante mais a ofensiva, e na outra semana limpa os dias', async () => {
    const arquivos = {}
    await rodar(QUINTA, arquivos, doApp('MMMMM', 7))
    const sabado = (await rodar('2026-12-26', arquivos)).textos
    expect(sabado[0]).toBe('Novo dia')
    expect(sabado.filter((t) => t === ':checkmark')).toHaveLength(4)
    expect((await rodar('2026-12-28', arquivos)).textos).toEqual(['Novo dia', 'Seu broto está com sede', 'S', 'T', 'Q', 'Q', 'S', 'S', 'D'])
  })
  it.each([
    ['ofensiva', '-1'], ['ofensiva', '5 dias'], ['semana', '111'], ['estado', 'perdida'], ['faltam', ''],
    ['data', '2026-13-40'], ['data', '2026-12-23'], ['data', '2026-12-25'],
  ])('recusa %s = "%s" e preserva o que havia', async (campo, valor) => {
    const arquivos = {}
    await rodar(QUINTA, arquivos, doApp('MMMMM', 5))
    const antes = { ...arquivos }
    const { avisos } = await rodar(QUINTA, arquivos, { ...doApp('MMMMM', 7), [campo]: valor })
    expect(avisos).toEqual(['Não consegui atualizar'])
    expect(arquivos).toEqual(antes)
  })
  it('guarda só os campos conhecidos', async () => {
    const arquivos: Record<string, string> = {}
    await rodar(QUINTA, arquivos, { ...doApp('M'), extra: 'x' })
    expect(Object.keys(JSON.parse(Object.values(arquivos)[0])).sort()).toEqual(['data', 'estado', 'faltam', 'ofensiva', 'semana'])
  })
  it.each([{}, { '/d/my-best-self-widget.json': '{quebrado' }])('sem dados válidos, espera sem ofensiva', async (arquivos) => {
    expect((await rodar(QUINTA, arquivos as Record<string, string>)).textos.slice(0, 2)).toEqual(['Novo dia', 'Seu broto está com sede'])
  })
})
