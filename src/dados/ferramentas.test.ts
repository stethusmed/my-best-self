import { criar, duracao, limparBanco } from '../testes/tela'
import { db } from './banco'
import { avancarLeitura, concluirTimer, iniciarTimer, pausarTimer, retomarTimer } from './ferramentas'

const as = (dia: number, h: number, m = 0) => new Date(2026, 11, dia, h, m).getTime()
beforeEach(limparBanco)

describe('timer', () => {
  it('grava no dia em que começou, mesmo terminando depois da meia-noite', async () => {
    const h = await criar('Alongar', '2026-12-20', duracao(30, 5))
    await iniciarTimer(as(26, 23, 50), h)
    expect((await concluirTimer(as(27, 0, 20)))!.minutos).toBe(30)
    expect(await db.registros.toArray()).toMatchObject([{ habitoId: h, data: '2026-12-26', valor: 30, origem: 'timer' }])
    expect(await db.timer.count()).toBe(0)
  })
  it('desconta a pausa', async () => {
    await iniciarTimer(as(27, 10))
    await pausarTimer(as(27, 10, 10))
    await retomarTimer(as(27, 10, 30))
    expect((await concluirTimer(as(27, 10, 45)))!.minutos).toBe(25)
    expect(await db.focos.toArray()).toMatchObject([{ dia: '2026-12-27', minutos: 25 }])
  })
  it('esquecido ligado, só grava os minutos confirmados', async () => {
    const h = await criar('Alongar', '2026-12-20', duracao(30, 5))
    await iniciarTimer(as(26, 22), h)
    await expect(concluirTimer(as(27, 7))).rejects.toThrow('Quantos minutos foram de verdade?')
    expect(await db.timer.count()).toBe(1)
    await expect(concluirTimer(as(27, 7), 600)).rejects.toThrow('mais do que')
    await concluirTimer(as(27, 7), 40)
    expect(await db.registros.toArray()).toMatchObject([{ data: '2026-12-26', valor: 40 }])
  })
  it('concluir duas vezes grava uma, e menos de 1 minuto não grava', async () => {
    await iniciarTimer(as(27, 10))
    await Promise.all([concluirTimer(as(27, 10, 20)), concluirTimer(as(27, 10, 20))])
    expect(await db.focos.count()).toBe(1)
    await iniciarTimer(as(27, 11))
    expect((await concluirTimer(as(27, 11) + 59_000))!.minutos).toBe(0)
    expect(await db.focos.count()).toBe(1)
    expect(await db.timer.count()).toBe(0)
  })
  it('só existe um timer por vez', async () => {
    await iniciarTimer(as(27, 10))
    await expect(iniciarTimer(as(27, 11))).rejects.toThrow('Já existe')
  })
})

describe('leituras', () => {
  const livro = { id: 'l', titulo: 'Um livro', paginas: 100, paginaAtual: 10, estado: 'quero' as const }
  it('soma as páginas lidas ao hábito e permite desfazer', async () => {
    const h = await criar('Páginas', '2026-12-20', { tipo: 'quantidade', unidade: 'páginas', meta: 10, metaMinima: 2 })
    await db.livros.add(livro)
    const desfazer = await avancarLeitura('l', 25, h, '2026-12-27')
    expect(await db.livros.get('l')).toMatchObject({ paginaAtual: 25, estado: 'lendo' })
    expect(await db.registros.toArray()).toMatchObject([{ valor: 15, data: '2026-12-27' }])
    await desfazer()
    expect(await db.livros.get('l')).toMatchObject({ paginaAtual: 10, estado: 'quero' })
    expect(await db.registros.count()).toBe(0)
  })
  it('voltar páginas não soma, e a página fica dentro do livro', async () => {
    const h = await criar('Páginas', '2026-12-20', { tipo: 'quantidade', unidade: 'páginas', meta: 10, metaMinima: 2 })
    await db.livros.add(livro)
    await avancarLeitura('l', 5, h, '2026-12-27')
    expect(await db.registros.count()).toBe(0)
    await expect(avancarLeitura('l', 101, h, '2026-12-27')).rejects.toThrow('100 páginas')
  })
})
it('desfazer a conclusão devolve o timer, sem trocar um que já esteja rodando', async () => {
  await iniciarTimer(as(27, 10), undefined, 25)
  await (await concluirTimer(as(27, 10, 50)))!.desfazer!()
  expect(await db.focos.count()).toBe(0)
  expect(await db.timer.get('atual')).toMatchObject({ inicio: as(27, 10), alvoMin: 25 })
  const r = await concluirTimer(as(27, 10, 51))
  await iniciarTimer(as(27, 11))
  await r!.desfazer!()
  expect(await db.timer.get('atual')).toMatchObject({ inicio: as(27, 11) })
})
