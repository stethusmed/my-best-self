import type { Base, Dia } from '../tipos'
import type { NomeIcone } from '../ui/Icone'
import { somarDias } from './datas'
import { ativosEm, resultadoNoDia } from './habitos'
import { progressoDesafio, type Jogo } from './jogo'
import { habitosConcluidos } from './perfil'

export const VINCULOS = ['luz', 'agua', 'leitura', 'movimento'] as const
export type Vinculo = (typeof VINCULOS)[number]
/** Os hábitos que a pessoa escolheu para cada conquista. */
export type Vinculos = Partial<Record<Vinculo, string[]>>

interface Contexto { jogo: Jogo; base: Base; hoje: Dia; vinculos: Vinculos }
interface Entrada extends Contexto { revisoes: number; minutosFoco: number; livrosLidos: number }
interface Definicao { id: string; nome: string; descricao: string; icone: NomeIcone; valeu(e: Entrada): boolean }

export interface Familia {
  id: string
  nome: string
  /** `n` é o alvo do nível atual. */
  descricao(n: number): string
  cor: 'amarelo' | 'verde' | 'indigo' | 'laranja'
  unidade: [string, string]
  vinculo?: Vinculo
  niveis: { id: string; alvo: number }[]
  valor(c: Contexto): number
}

export function vinculosValidos(v: unknown): Vinculos {
  const r: Vinculos = {}
  if (typeof v !== 'object' || v === null) return r
  for (const k of VINCULOS) {
    const ids = (v as Record<string, unknown>)[k]
    if (Array.isArray(ids)) r[k] = ids.filter((x): x is string => typeof x === 'string')
  }
  return r
}

/** Dias em que ao menos um dos hábitos chegou à mínima. O que faz parte de um total vale pelo total. */
function diasCom({ jogo, base, vinculos }: Contexto, vinculo: Vinculo): number {
  const escolhidos = new Set(vinculos[vinculo])
  const ids = [...new Set(base.habitos.filter((h) => escolhidos.has(h.id)).map((h) => h.incluidoEm ?? h.id))]
  return jogo.dias.filter((d) => ids.some((id) => resultadoNoDia(base, id, d.dia) !== 'nada')).length
}

/** Dias em que todos os hábitos diários do período chegaram à mínima. */
function periodosFechados({ jogo, base }: Contexto, periodo: 'manhã' | 'noite'): number {
  return jogo.dias.filter((d) => {
    const lista = ativosEm(base, d.dia, 'diaria').filter((h) => h.periodo === periodo)
    return lista.length > 0 && lista.every((h) => resultadoNoDia(base, h.id, d.dia) !== 'nada')
  }).length
}

const niveis = (prefixo: string, ...alvos: number[]) => alvos.map((alvo) => ({ id: `${prefixo}-${alvo}`, alvo }))

export const FAMILIAS: Familia[] = [
  { id: 'raiz', nome: 'Primeira Raiz', descricao: (n) => `Complete ${n} dias seguidos no seu ritmo`, cor: 'verde', unidade: ['dia', 'dias'], niveis: niveis('ofensiva', 7, 30, 100), valor: (c) => c.jogo.recorde },
  { id: 'chuva', nome: 'Chuva Constante', descricao: (n) => `Regue ${n.toLocaleString('pt-BR')} hábitos concluídos no total`, cor: 'indigo', unidade: ['hábito', 'hábitos'], niveis: niveis('chuva', 50, 200, 1000), valor: (c) => habitosConcluidos(c.base, c.jogo) },
  { id: 'manha', nome: 'Sol da Manhã', descricao: (n) => `Cumpra ${n} manhãs no seu ritmo`, cor: 'amarelo', unidade: ['manhã', 'manhãs'], niveis: niveis('manha', 7, 30, 90), valor: (c) => periodosFechados(c, 'manhã') },
  { id: 'noite', nome: 'Jardim Noturno', descricao: (n) => `Feche ${n} noites com tranquilidade`, cor: 'laranja', unidade: ['noite', 'noites'], niveis: niveis('noite', 5, 15, 45), valor: (c) => periodosFechados(c, 'noite') },
  { id: 'madrugador', nome: 'Madrugador', descricao: () => 'Receba a luz do sol logo ao acordar', cor: 'amarelo', unidade: ['manhã', 'manhãs'], vinculo: 'luz', niveis: niveis('luz', 5, 15, 30), valor: (c) => diasCom(c, 'luz') },
  { id: 'fonte', nome: 'Fonte', descricao: () => 'Mantenha seu corpo e broto hidratados', cor: 'verde', unidade: ['dia', 'dias'], vinculo: 'agua', niveis: niveis('agua', 10, 25, 50), valor: (c) => diasCom(c, 'agua') },
  { id: 'leitor', nome: 'Leitor', descricao: () => 'Dedique minutos tranquilos à leitura', cor: 'indigo', unidade: ['dia', 'dias'], vinculo: 'leitura', niveis: niveis('leitura', 5, 15, 40), valor: (c) => diasCom(c, 'leitura') },
  { id: 'folego', nome: 'Fôlego', descricao: () => 'Caminhe ou corra no seu ritmo', cor: 'laranja', unidade: ['dia', 'dias'], vinculo: 'movimento', niveis: niveis('movimento', 5, 10, 20), valor: (c) => diasCom(c, 'movimento') },
  { id: 'recomeco', nome: 'Recomeço', descricao: () => 'Volte com leveza após uma pausa', cor: 'verde', unidade: ['volta', 'voltas'], niveis: niveis('volta', 1, 3, 10), valor: (c) => c.jogo.voltas },
]

export const contar = (n: number, [um, varios]: [string, string]) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`

/** Um nível ganho fica, mesmo que os vínculos ou registros mudem depois. */
export function progressoFamilia(f: Familia, c: Contexto, ganhas: ReadonlySet<string>) {
  const valor = f.valor(c)
  const nivel = f.niveis.findLastIndex((n) => ganhas.has(n.id) || valor >= n.alvo) + 1
  const completa = nivel === f.niveis.length
  return { valor, nivel, completa, alvo: f.niveis[Math.min(nivel, f.niveis.length - 1)].alvo }
}

export const TOTAL_DE_NIVEIS = FAMILIAS.reduce((s, f) => s + f.niveis.length, 0)

function voltouDepoisDePausa({ jogo, base }: Entrada): boolean {
  const comRegistro = new Set(base.registros.map((r) => r.data))
  const inicio = jogo.dias[0].dia
  return jogo.dias.some((d) => d.voltaCumprida && [1, 2, 3].every((n) => {
    const antes = somarDias(d.dia, -n)
    return antes >= inicio && !comRegistro.has(antes)
  }))
}

const desafiosCumpridos = ({ base, hoje }: Entrada) => base.desafios.filter((d) => progressoDesafio(base, d, hoje).cumprido).length

/** Conquistas de uma vez só, sem níveis. */
export const MARCAS: Definicao[] = [
  { id: 'primeiro-registro', nome: 'Primeiro registro', descricao: 'Você começou', icone: 'check_circle', valeu: (e) => e.base.registros.some((r) => r.data <= e.hoje) },
  { id: 'primeira-meta', nome: 'Primeira meta', descricao: 'Um dia com a meta batida', icone: 'star', valeu: (e) => e.jogo.dias.some((d) => d.situacao === 'meta') },
  ...[3, 14, 60].map((n): Definicao => ({ id: `ofensiva-${n}`, nome: `${n} dias`, descricao: `Ofensiva de ${n} dias`, icone: 'local_fire_department', valeu: (e) => e.jogo.recorde >= n })),
  { id: 'volta-25', nome: '25 voltas', descricao: '25 dias de volta cumpridos', icone: 'favorite', valeu: (e) => e.jogo.voltas >= 25 },
  { id: 'volta-longa', nome: 'Porta sempre aberta', descricao: 'Voltou depois de 3 dias ou mais', icone: 'spa', valeu: voltouDepoisDePausa },
  ...[5, 10, 20].map((n): Definicao => ({ id: `nivel-${n}`, nome: `Nível ${n}`, descricao: `Chegou ao nível ${n}`, icone: 'trophy', valeu: (e) => e.jogo.nivel >= n })),
  { id: 'dia-completo', nome: 'Dia inteiro', descricao: 'Todos os hábitos diários em um dia', icone: 'all_inclusive', valeu: (e) => e.jogo.dias.some((d) => d.total > 0 && d.cumpridos === d.total) },
  ...[1, 10].map((n): Definicao => ({ id: `desafio-${n}`, nome: n === 1 ? 'Primeiro desafio' : `${n} desafios`, descricao: n === 1 ? 'Um desafio da semana cumprido' : `${n} desafios cumpridos`, icone: 'route', valeu: (e) => desafiosCumpridos(e) >= n })),
  ...[1, 4].map((n): Definicao => ({ id: `revisao-${n}`, nome: n === 1 ? 'Primeira revisão' : `${n} revisões`, descricao: n === 1 ? 'Uma semana revista' : `${n} semanas revistas`, icone: 'auto_stories', valeu: (e) => e.revisoes >= n })),
  { id: 'foco-1000', nome: 'Mil minutos', descricao: '1.000 minutos de foco', icone: 'hourglass_top', valeu: (e) => e.minutosFoco >= 1000 },
  { id: 'livro-1', nome: 'Primeiro livro', descricao: 'Um livro terminado', icone: 'menu_book', valeu: (e) => e.livrosLidos >= 1 },
]

/** Os ids ainda não ganhos que já valem. */
export function conquistasNovas(e: Entrada & { ganhas: string[] }): string[] {
  const nova = (id: string) => !e.ganhas.includes(id)
  return [
    ...MARCAS.filter((c) => nova(c.id) && c.valeu(e)).map((c) => c.id),
    ...FAMILIAS.flatMap((f) => {
      const valor = f.valor(e)
      return f.niveis.filter((n) => nova(n.id) && valor >= n.alvo).map((n) => n.id)
    }),
  ]
}

export function descrever(id: string): { titulo: string; texto: string } {
  const marca = MARCAS.find((c) => c.id === id)
  if (marca) return { titulo: marca.nome, texto: marca.descricao }
  const f = FAMILIAS.find((x) => x.niveis.some((n) => n.id === id))!
  const i = f.niveis.findIndex((n) => n.id === id)
  return { titulo: `${f.nome}: nível ${i + 1}`, texto: contar(f.niveis[i].alvo, f.unidade) }
}
