import Dexie, { type EntityTable, type Table } from 'dexie'
import type {
  BemEstar, Config, Conquista, DesafioSemana, EntradaDiario, Foco, Habito, ItemPlano, Lembrete, Livro, PercentualMeta,
  PlanoVolta, Registro, Revisao, Timer, VersaoHabito,
} from '../tipos'

export interface CopiaSeguranca { id: 'ultima'; texto: string; feitaEm: number }

class Banco extends Dexie {
  habitos!: EntityTable<Habito, 'id'>
  versoesHabito!: EntityTable<VersaoHabito, 'id'>
  registros!: EntityTable<Registro, 'id'>
  percentuais!: EntityTable<PercentualMeta, 'desde'>
  timer!: Table<Timer, string>
  focos!: EntityTable<Foco, 'id'>
  diario!: EntityTable<EntradaDiario, 'dia'>
  bemEstar!: EntityTable<BemEstar, 'dia'>
  livros!: EntityTable<Livro, 'id'>
  planos!: EntityTable<ItemPlano, 'id'>
  revisoes!: EntityTable<Revisao, 'semana'>
  desafios!: EntityTable<DesafioSemana, 'id'>
  conquistas!: EntityTable<Conquista, 'id'>
  planosVolta!: EntityTable<PlanoVolta, 'dia'>
  lembretes!: EntityTable<Lembrete, 'id'>
  config!: EntityTable<Config, 'chave'>
  copiaSeguranca!: Table<CopiaSeguranca, string>

  constructor() {
    super('my-best-self')
    this.version(1).stores({
      habitos: 'id', versoesHabito: 'id, habitoId, desde', registros: 'id, habitoId, data, [habitoId+data]',
      percentuais: 'desde', timer: 'id', focos: 'id, dia', diario: 'dia', bemEstar: 'dia', livros: 'id',
      planos: 'id, dia', revisoes: 'semana', desafios: 'id, semana', conquistas: 'id', planosVolta: 'dia',
      lembretes: 'id', config: 'chave', copiaSeguranca: 'id',
    })
  }
}

export const db = new Banco()

export async function lerConfig<T>(chave: string): Promise<T | undefined> {
  return (await db.config.get(chave))?.valor as T | undefined
}
export const gravarConfig = (chave: string, valor: unknown) => db.config.put({ chave, valor })
