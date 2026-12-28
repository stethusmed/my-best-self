import { diaLocal } from '../regras/datas'
import { minutosDe, precisaConfirmar } from '../regras/foco'
import type { Dia } from '../tipos'
import { db } from './banco'
import { somar, type Desfazer } from './operacoes'

const TABELAS_TIMER = [db.timer, db.focos, db.registros, db.habitos, db.versoesHabito]

export function iniciarTimer(agora: number, habitoId?: string, alvoMin?: number): Promise<void> {
  return db.transaction('rw', db.timer, async () => {
    if (await db.timer.get('atual')) throw new Error('Já existe um timer em andamento.')
    await db.timer.add({ id: 'atual', habitoId, inicio: agora, pausasMs: 0, alvoMin })
  })
}

export function pausarTimer(agora: number): Promise<void> {
  return db.transaction('rw', db.timer, async () => {
    const t = await db.timer.get('atual')
    if (t && t.pausadoEm === undefined) await db.timer.put({ ...t, pausadoEm: agora })
  })
}

export function retomarTimer(agora: number): Promise<void> {
  return db.transaction('rw', db.timer, async () => {
    const t = await db.timer.get('atual')
    if (t?.pausadoEm === undefined) return
    const { pausadoEm, ...resto } = t
    await db.timer.put({ ...resto, pausasMs: t.pausasMs + Math.max(0, agora - pausadoEm) })
  })
}

/** Grava os minutos no dia em que o timer começou. `null` se ele já tinha sido concluído. */
export function concluirTimer(agora: number, confirmados?: number): Promise<{ minutos: number; desfazer: Desfazer | null } | null> {
  return db.transaction('rw', TABELAS_TIMER, async () => {
    const t = await db.timer.get('atual')
    if (!t) return null
    const total = minutosDe(t, agora)
    if (precisaConfirmar(t, agora) && confirmados === undefined) throw new Error('Quantos minutos foram de verdade?')
    if (confirmados !== undefined && confirmados > total) throw new Error('Isso é mais do que o tempo que passou.')
    const minutos = Math.round(confirmados ?? total)
    await db.timer.delete('atual')
    if (minutos < 1) return { minutos: 0, desfazer: null }
    const dia = diaLocal(new Date(t.inicio))
    // Desfazer devolve o timer, para não perder o tempo medido.
    const devolver = (apagar: Desfazer): Desfazer => () => db.transaction('rw', TABELAS_TIMER, async () => {
      await apagar()
      if (!(await db.timer.get('atual'))) await db.timer.add(t)
    })
    if (t.habitoId) return { minutos, desfazer: devolver(await somar(t.habitoId, dia, minutos, 'timer')) }
    const id = crypto.randomUUID()
    await db.focos.add({ id, dia, minutos })
    return { minutos, desfazer: devolver(() => db.focos.delete(id)) }
  })
}

/** Atualiza a página do livro e, se pedido, soma as páginas lidas a um hábito. */
export function avancarLeitura(livroId: string, pagina: number, somarEm: string | undefined, dia: Dia): Promise<Desfazer> {
  return db.transaction('rw', db.livros, db.registros, db.habitos, db.versoesHabito, async () => {
    const antes = await db.livros.get(livroId)
    if (!antes) throw new Error('Livro não encontrado.')
    if (!Number.isInteger(pagina) || pagina < 0 || pagina > antes.paginas) throw new Error(`Este livro tem ${antes.paginas} páginas.`)
    await db.livros.put({ ...antes, paginaAtual: pagina, estado: antes.estado === 'quero' ? 'lendo' : antes.estado })
    const lidas = pagina - antes.paginaAtual
    const desfazer = somarEm && lidas > 0 ? await somar(somarEm, dia, lidas) : null
    return async () => { await desfazer?.(); await db.livros.put(antes) }
  })
}
