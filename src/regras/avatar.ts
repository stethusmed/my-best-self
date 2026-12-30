import type { NomeIcone } from '../ui/Icone'

export interface Opcao { id: string; nome: string; cor?: string }

/** `traco`: cor dos lábios e das pálpebras, escolhida para aparecer sobre o tom. */
export const PELES = [
  { id: 'porcelana', nome: 'Porcelana', cor: '#FDE4D0', traco: '#7A3B2C' },
  { id: 'rosado', nome: 'Rosado', cor: '#F7D0BE', traco: '#7A3B2C' },
  { id: 'pessego', nome: 'Pêssego', cor: '#F3C6A5', traco: '#6B3123' },
  { id: 'areia', nome: 'Areia', cor: '#E6BE93', traco: '#5E2B1D' },
  { id: 'dourado', nome: 'Dourado', cor: '#E0A379', traco: '#55251A' },
  { id: 'oliva', nome: 'Oliva', cor: '#C99C6B', traco: '#4A2015' },
  { id: 'ambar', nome: 'Âmbar', cor: '#C68254', traco: '#421B11' },
  { id: 'caramelo', nome: 'Caramelo', cor: '#A5633C', traco: '#32120B' },
  { id: 'castanho', nome: 'Castanho', cor: '#834928', traco: '#240B06' },
  { id: 'avela', nome: 'Avelã', cor: '#744026', traco: '#1E0804' },
  { id: 'cacau', nome: 'Cacau', cor: '#61331A', traco: '#E3A184' },
  { id: 'ebano', nome: 'Ébano', cor: '#3F2010', traco: '#D9957A' },
]

const CORES: Opcao[] = [
  { id: 'indigo', nome: 'Índigo', cor: '#5B4BDB' }, { id: 'verde', nome: 'Verde', cor: '#14A38B' },
  { id: 'amarelo', nome: 'Amarelo', cor: '#FFC94A' }, { id: 'laranja', nome: 'Laranja', cor: '#FF8A3D' },
  { id: 'rosa', nome: 'Rosa', cor: '#E0699A' }, { id: 'ceu', nome: 'Céu', cor: '#7CB8F2' },
  { id: 'creme', nome: 'Creme', cor: '#FFF9F0' }, { id: 'noite', nome: 'Noite', cor: '#1F1B3A' },
]

const opcoes = (...pares: [string, string][]): Opcao[] => pares.map(([id, nome]) => ({ id, nome }))

export const OPCOES = {
  pele: PELES as Opcao[],
  corpo: opcoes(['medio', 'Médio'], ['estreito', 'Estreito'], ['largo', 'Largo'], ['amplo', 'Amplo']),
  olhos: opcoes(['atentos', 'Atentos'], ['amendoados', 'Amendoados'], ['cilios', 'Com cílios'], ['sorrindo', 'Sorrindo'], ['serenos', 'Serenos'], ['piscadinha', 'Piscadinha']),
  boca: opcoes(['sorriso', 'Sorriso'], ['alegre', 'Alegre'], ['aberto', 'Contente'], ['sereno', 'Tranquila'], ['lado', 'De lado'], ['surpresa', 'Surpresa']),
  cabelo: opcoes(
    ['cachos', 'Cacheado'], ['cachos-curtos', 'Cacheado curto'], ['cachos-longos', 'Cacheado longo'],
    ['black', 'Crespo volumoso'], ['crespo-curto', 'Crespo curto'], ['coques', 'Coques crespos'],
    ['trancas', 'Tranças'], ['dreads', 'Dreads'], ['ondulado', 'Ondulado'],
    ['curto', 'Curto'], ['topete', 'Topete'], ['chanel', 'Chanel'], ['liso', 'Liso longo'], ['rabo', 'Rabo de cavalo'], ['raspado', 'Raspado'], ['careca', 'Careca'],
  ),
  corCabelo: [
    { id: 'cafe', nome: 'Café', cor: '#2B1D16' }, { id: 'preto', nome: 'Preto', cor: '#14101A' }, { id: 'castanho', nome: 'Castanho', cor: '#5E3820' },
    { id: 'mel', nome: 'Mel', cor: '#A8672F' }, { id: 'loiro', nome: 'Loiro', cor: '#E3B75B' }, { id: 'ruivo', nome: 'Ruivo', cor: '#B5481F' },
    { id: 'grisalho', nome: 'Grisalho', cor: '#9A97A6' }, { id: 'branco', nome: 'Branco', cor: '#ECE8F0' },
    { id: 'indigo', nome: 'Índigo', cor: '#7466EA' }, { id: 'rosa', nome: 'Rosa', cor: '#E0699A' },
  ] as Opcao[],
  oculos: opcoes(['sem', 'Sem'], ['redondos', 'Redondos'], ['quadrados', 'Quadrados'], ['gatinho', 'Gatinho'], ['sol', 'De sol']),
  corOculos: [CORES[2], CORES[7], CORES[3], CORES[1], CORES[0], CORES[6]],
  barba: opcoes(['sem', 'Sem'], ['por-fazer', 'Por fazer'], ['bigode', 'Bigode'], ['cavanhaque', 'Cavanhaque'], ['curta', 'Curta'], ['cheia', 'Cheia']),
  chapeu: opcoes(['sem', 'Sem'], ['bone', 'Boné'], ['gorro', 'Gorro'], ['pescador', 'Pescador'], ['palha', 'Palha'], ['boina', 'Boina'], ['turbante', 'Turbante'], ['faixa', 'Faixa']),
  corChapeu: CORES,
  roupa: opcoes(['camiseta', 'Camiseta'], ['gola-v', 'Gola V'], ['regata', 'Regata'], ['camisa', 'Camisa'], ['moletom', 'Moletom'], ['jardineira', 'Jardineira'], ['gola-alta', 'Gola alta']),
  corRoupa: CORES,
  fundo: opcoes(['sol', 'Sol'], ['colinas', 'Colinas'], ['folhas', 'Folhas'], ['estrelas', 'Estrelas'], ['liso', 'Liso']),
  corFundo: CORES,
}

export type Campo = keyof typeof OPCOES
export type Avatar = Record<Campo, string>

const CAMPOS = Object.keys(OPCOES) as Campo[]
export const AVATAR_PADRAO: Avatar = {
  pele: 'caramelo', corpo: 'medio', olhos: 'atentos', boca: 'sorriso', cabelo: 'cachos', corCabelo: 'cafe', oculos: 'sem', corOculos: 'amarelo',
  barba: 'sem', chapeu: 'sem', corChapeu: 'laranja', roupa: 'camiseta', corRoupa: 'verde', fundo: 'sol', corFundo: 'indigo',
}

/** Aceita o que veio do banco ou de um backup. Peça desconhecida vira a padrão. */
export function avatarValido(v: unknown): Avatar | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null
  const lido = v as Record<string, unknown>
  return Object.fromEntries(CAMPOS.map((c) => [c, OPCOES[c].some((o) => o.id === lido[c]) ? lido[c] : AVATAR_PADRAO[c]])) as Avatar
}

export const MAX_NOME = 40
export const nomeValido = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, MAX_NOME) : '')

export const CATEGORIAS: { id: string; nome: string; icone: NomeIcone; grupos: [Campo, string][] }[] = [
  { id: 'pele', nome: 'Pele', icone: 'palette', grupos: [['pele', 'Pele']] },
  { id: 'corpo', nome: 'Corpo', icone: 'accessibility_new', grupos: [['corpo', 'Corpo']] },
  { id: 'rosto', nome: 'Olhos e expressão', icone: 'sentiment_satisfied', grupos: [['olhos', 'Olhos'], ['boca', 'Expressão']] },
  { id: 'cabelo', nome: 'Cabelo', icone: 'face', grupos: [['cabelo', 'Cabelo'], ['corCabelo', 'Cor do cabelo']] },
  { id: 'oculos', nome: 'Óculos', icone: 'eyeglasses', grupos: [['oculos', 'Óculos'], ['corOculos', 'Cor da armação']] },
  { id: 'barba', nome: 'Barba', icone: 'face_6', grupos: [['barba', 'Barba'], ['corCabelo', 'Cor da barba e do cabelo']] },
  { id: 'chapeu', nome: 'Chapéus', icone: 'styler', grupos: [['chapeu', 'Chapéus'], ['corChapeu', 'Cor do chapéu']] },
  { id: 'roupa', nome: 'Roupa', icone: 'checkroom', grupos: [['roupa', 'Roupa'], ['corRoupa', 'Cor da roupa']] },
  { id: 'fundo', nome: 'Fundo', icone: 'wallpaper', grupos: [['fundo', 'Fundo'], ['corFundo', 'Cor do fundo']] },
]
