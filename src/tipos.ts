/** Data local no formato AAAA-MM-DD. */
export type Dia = string
export type Tipo = 'check' | 'quantidade' | 'duracao' | 'sono'
export type Periodo = 'manhã' | 'tarde' | 'noite' | 'dia todo'
export type Frequencia = 'diaria' | 'semanal'
export type Estado = 'ativo' | 'pausado' | 'arquivado'
export type Situacao = 'novo' | 'retomada'
export type Resultado = 'nada' | 'minima' | 'completa'

export interface Habito {
  id: string
  nome: string
  tipo: Tipo
  unidade?: string
  periodo: Periodo
  ordem: number
  situacao: Situacao
  criadoEm: Dia
  /** O que é registrado aqui conta também no total deste outro hábito. */
  incluidoEm?: string
}

/** Metas e estado que valem a partir de uma data. Duração e sono em minutos. */
export interface VersaoHabito {
  id: string
  habitoId: string
  desde: Dia
  meta: number
  metaMinima: number
  frequencia: Frequencia
  vezesPorSemana?: number
  estado: Estado
}

export interface Registro {
  id: string
  habitoId: string
  data: Dia
  valor: number
  origem: 'manual' | 'timer'
  criadoEm: number
  dormiu?: string
  acordou?: string
}

export interface PercentualMeta { desde: Dia; percentual: number }

/** `semana` é sempre a segunda-feira. */
export interface DesafioSemana { id: string; semana: Dia; habitoId: string; alvo: number }

/** Tudo de que as regras do jogo precisam. */
export interface Base {
  habitos: Habito[]
  versoes: VersaoHabito[]
  registros: Registro[]
  percentuais: PercentualMeta[]
  desafios: DesafioSemana[]
}

export interface Timer { id: 'atual'; habitoId?: string; inicio: number; pausadoEm?: number; pausasMs: number; alvoMin?: number }
export interface Foco { id: string; dia: Dia; minutos: number }
export interface EntradaDiario { dia: Dia; texto: string }
/** Escalas de 1 a 5. */
export interface BemEstar { dia: Dia; humor?: number; energia?: number; qualidadeSono?: number }
export interface Livro { id: string; titulo: string; autor?: string; paginas: number; paginaAtual: number; estado: 'quero' | 'lendo' | 'lido'; habitoId?: string }
export interface ItemPlano { id: string; dia: Dia; texto: string; habitoId?: string; feito: boolean }
export interface Revisao { semana: Dia; funcionou: string; travou: string; ajustar: string }
export interface Conquista { id: string; dia: Dia }
export interface PlanoVolta { dia: Dia; habitoIds: string[] }
/** `diasSemana`: 0 = segunda, 6 = domingo. */
export interface Lembrete { id: string; texto: string; hora: string; diasSemana: number[] }
export interface Config { chave: string; valor: unknown }
