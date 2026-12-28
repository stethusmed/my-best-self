import type { Base, Dia } from '../tipos'
import type { NomeIcone } from '../ui/Icone'
import { somarDias } from './datas'
import { progressoDesafio, type Jogo } from './jogo'

interface Entrada { jogo: Jogo; base: Base; hoje: Dia; revisoes: number; minutosFoco: number; livrosLidos: number }
interface Definicao { id: string; nome: string; descricao: string; icone: NomeIcone; valeu(e: Entrada): boolean }

function voltouDepoisDePausa({ jogo, base }: Entrada): boolean {
  const comRegistro = new Set(base.registros.map((r) => r.data))
  const inicio = jogo.dias[0].dia
  return jogo.dias.some((d) => d.voltaCumprida && [1, 2, 3].every((n) => {
    const antes = somarDias(d.dia, -n)
    return antes >= inicio && !comRegistro.has(antes)
  }))
}

const desafiosCumpridos = ({ base, hoje }: Entrada) => base.desafios.filter((d) => progressoDesafio(base, d, hoje).cumprido).length

export const CONQUISTAS: Definicao[] = [
  { id: 'primeiro-registro', nome: 'Primeiro registro', descricao: 'Você começou', icone: 'check_circle', valeu: (e) => e.base.registros.some((r) => r.data <= e.hoje) },
  { id: 'primeira-meta', nome: 'Primeira meta', descricao: 'Um dia com a meta batida', icone: 'star', valeu: (e) => e.jogo.dias.some((d) => d.situacao === 'meta') },
  ...[3, 7, 14, 30, 60, 100].map((n): Definicao => ({ id: `ofensiva-${n}`, nome: `${n} dias`, descricao: `Ofensiva de ${n} dias`, icone: 'local_fire_department', valeu: (e) => e.jogo.recorde >= n })),
  ...[1, 3, 10, 25].map((n): Definicao => ({ id: `volta-${n}`, nome: n === 1 ? 'Você voltou' : `${n} voltas`, descricao: n === 1 ? 'Primeiro dia de volta cumprido' : `${n} dias de volta cumpridos`, icone: 'favorite', valeu: (e) => e.jogo.voltas >= n })),
  { id: 'volta-longa', nome: 'Porta sempre aberta', descricao: 'Voltou depois de 3 dias ou mais', icone: 'spa', valeu: voltouDepoisDePausa },
  ...[5, 10, 20].map((n): Definicao => ({ id: `nivel-${n}`, nome: `Nível ${n}`, descricao: `Chegou ao nível ${n}`, icone: 'trophy', valeu: (e) => e.jogo.nivel >= n })),
  { id: 'dia-completo', nome: 'Dia inteiro', descricao: 'Todos os hábitos diários em um dia', icone: 'all_inclusive', valeu: (e) => e.jogo.dias.some((d) => d.total > 0 && d.cumpridos === d.total) },
  ...[1, 10].map((n): Definicao => ({ id: `desafio-${n}`, nome: n === 1 ? 'Primeiro desafio' : `${n} desafios`, descricao: n === 1 ? 'Um desafio da semana cumprido' : `${n} desafios cumpridos`, icone: 'route', valeu: (e) => desafiosCumpridos(e) >= n })),
  ...[1, 4].map((n): Definicao => ({ id: `revisao-${n}`, nome: n === 1 ? 'Primeira revisão' : `${n} revisões`, descricao: n === 1 ? 'Uma semana revista' : `${n} semanas revistas`, icone: 'auto_stories', valeu: (e) => e.revisoes >= n })),
  { id: 'foco-1000', nome: 'Mil minutos', descricao: '1.000 minutos de foco', icone: 'hourglass_top', valeu: (e) => e.minutosFoco >= 1000 },
  { id: 'livro-1', nome: 'Primeiro livro', descricao: 'Um livro terminado', icone: 'menu_book', valeu: (e) => e.livrosLidos >= 1 },
]

export function conquistasNovas(e: Entrada & { ganhas: string[] }): string[] {
  return CONQUISTAS.filter((c) => !e.ganhas.includes(c.id) && c.valeu(e)).map((c) => c.id)
}
