import { useId, type ReactNode } from 'react'
import { OPCOES, PELES, type Avatar as Dados, type Campo } from '../regras/avatar'

/*
 * Grade de 176 × 176, comum a todas as peças. Pontos fixos:
 * rosto de (57, 50) a (119, 116) · orelhas em (56, 86) e (120, 86) · olhos em (75, 82) e (101, 82)
 * boca em (88, 99) · pescoço de 78 a 98 · linha do chapéu em y = 60 · ombros a partir de y = 130
 */
const ROSTO = 'M88 50C107 50 119 63 119 84C119 104 106 116 88 116C70 116 57 104 57 84C57 63 69 50 88 50Z'
const LARGURA: Record<string, number> = { estreito: 38, medio: 46, largo: 54, amplo: 62 }
const CREME = '#FFF9F0'
const TINTA = '#1F1B3A'
const AMARELO = '#FFC94A'
const PRESILHA = '#F08AB4'

/** O cabelo cabe abaixo da linha do chapéu e arredonda para fora dela. */
const SOB_O_CHAPEU = 'M0 112Q26 64 52 60H124Q150 64 176 112V176H0Z'

const torso = (w: number) =>
  `M${88 - w} 180V160C${88 - w} 146 ${98 - w} 137 74 131C77 130 78 128 78 122H98C98 128 99 130 102 131C${78 + w} 137 ${88 + w} 146 ${88 + w} 160V180Z`

const linha = (cor: string, largura = 2.6) => ({ stroke: cor, strokeWidth: largura, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' })
const bolas = (...b: [number, number, number][]) => b.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)
/** Uma forma e a sua imagem no espelho do rosto. */
const Par = ({ children }: { children: ReactNode }) => <>{children}<g transform="matrix(-1 0 0 1 176 0)">{children}</g></>

const Capacete = <path d="M56 80C52 57 66 43 88 43C110 43 124 57 120 80C117 72 114 67 108 64C96 60 80 60 68 64C62 67 59 72 56 80Z" />
const LinhaCrespa = <><path d="M56 78C53 58 68 46 88 46C108 46 123 58 120 78C116 70 113 66 108 63C96 60 80 60 68 63C63 66 60 70 56 78Z" />{bolas([64, 62, 4], [72, 60, 4], [80, 59, 4], [88, 58.5, 4], [96, 59, 4], [104, 60, 4], [112, 62, 4])}</>
const Mechas = <><path d="M56 66C60 52 72 44 88 44C104 44 116 52 120 66C112 60 102 60 94 64C88 60 80 60 72 64C66 60 60 62 56 66Z" />{bolas([60, 62, 6], [69, 56, 7], [80, 54, 7], [92, 55, 7], [104, 55, 7], [115, 62, 6])}</>
const VOLUME: [number, number, number][] = [[52, 70, 18], [124, 70, 18], [46, 92, 16], [130, 92, 16], [66, 50, 19], [110, 50, 19], [88, 44, 20]]
const PONTAS: [number, number, number][] = [[42, 110, 15], [134, 110, 15], [46, 128, 14], [130, 128, 14], [54, 142, 11], [122, 142, 11]]
/** O volume que sobra dos lados quando o chapéu cobre o alto. */
const LADOS: [number, number, number][] = [[50, 82, 15], [126, 82, 15], [47, 97, 15], [129, 97, 15]]
const coroa = (cx: number, cy: number, raio: number, n: number, r: number) =>
  bolas(...Array.from({ length: n }, (_, i): [number, number, number] => [
    Math.round((cx + raio * Math.cos((i * 2 * Math.PI) / n)) * 10) / 10, Math.round((cy + raio * Math.sin((i * 2 * Math.PI) / n)) * 10) / 10, r,
  ]))
const coque = (x: number, y: number, r: number) => <><circle cx={x} cy={y} r={r} />{coroa(x, y, r - 2, 10, 4.5)}</>
const Trancas = <Par>{[72, 83, 94, 105, 116, 127].map((y) => <ellipse key={y} cx="50" cy={y} rx="7.5" ry="7" />)}<path d="M46 137H54L50 148Z" /></Par>
const Amarradores = <Par><rect x="44.5" y="131" width="11" height="6" rx="3" fill={PRESILHA} /></Par>

/** `chapeu` substitui a parte de trás quando há chapéu. */
interface Cabelo { tras?: ReactNode; chapeu?: ReactNode; frente?: ReactNode }
const CABELOS: Record<string, Cabelo> = {
  careca: {},
  raspado: { frente: <path opacity="0.6" d="M57 76C54 57 69 48 88 48C107 48 122 57 119 76C115 66 109 61 100 60H76C67 61 61 66 57 76Z" /> },
  curto: { frente: Capacete },
  topete: { frente: <>{Capacete}<path d="M61 60C54 40 72 28 97 31C116 33 124 46 117 60C104 50 80 50 61 60Z" /></> },
  chanel: {
    tras: <path d="M48 104C43 64 60 40 88 40C116 40 133 64 128 104C127 112 118 113 112 109H64C58 113 49 112 48 104Z" />,
    frente: <path d="M55 88C50 56 66 42 88 42C110 42 126 56 121 88C119 80 117 72 115 67H61C59 72 57 80 55 88Z" />,
  },
  liso: {
    tras: <path d="M46 142C41 70 58 40 88 40C118 40 135 70 130 142C122 150 110 148 106 138H70C66 148 54 150 46 142Z" />,
    frente: <path d="M55 88C50 56 66 42 88 42C110 42 126 56 121 88C118 72 110 62 94 53C86 62 66 66 55 88Z" />,
  },
  ondulado: {
    tras: <path d="M46 122C38 112 47 104 43 94C39 84 47 78 46 68C48 50 66 40 88 40C110 40 128 50 130 68C129 78 137 84 133 94C129 104 138 112 130 122C122 130 112 122 112 110H64C64 122 54 130 46 122Z" />,
    frente: <path d="M55 82C51 56 68 43 88 43C108 43 125 56 121 82C118 70 112 64 104 63C97 64 92 60 88 55C84 60 79 64 72 63C64 64 58 70 55 82Z" />,
  },
  'cachos-curtos': {
    tras: bolas([60, 60, 11], [116, 60, 11], [72, 48, 12], [104, 48, 12], [88, 44, 13], [57, 73, 7], [119, 73, 7]),
    frente: Mechas,
  },
  cachos: { tras: bolas(...VOLUME), chapeu: bolas(...LADOS), frente: Mechas },
  'cachos-longos': {
    tras: bolas(...VOLUME, ...PONTAS),
    chapeu: bolas(...LADOS, ...PONTAS),
    frente: Mechas,
  },
  'crespo-curto': { tras: <><circle cx="88" cy="68" r="35" />{coroa(88, 68, 34, 24, 4.5)}</>, frente: LinhaCrespa },
  black: { tras: <><circle cx="88" cy="66" r="48" />{coroa(88, 66, 46, 22, 7.5)}</>, chapeu: <Par><circle cx="52" cy="90" r="19" />{coroa(52, 90, 18, 14, 5.5)}</Par>, frente: LinhaCrespa },
  coques: {
    tras: <><circle cx="88" cy="70" r="33" />{coque(55, 39, 17)}{coque(121, 39, 17)}</>,
    chapeu: <><circle cx="88" cy="70" r="33" />{coque(47, 106, 14)}{coque(129, 106, 14)}</>,
    frente: LinhaCrespa,
  },
  trancas: { tras: <><circle cx="88" cy="72" r="34" />{Trancas}{Amarradores}</>, frente: <path d="M55 82C51 56 68 43 88 43C108 43 125 56 121 82C118 68 106 60 88 54C70 60 58 68 55 82Z" /> },
  dreads: {
    tras: <><circle cx="88" cy="70" r="35" /><Par>{[[44, 72, 50], [52, 62, 72], [60, 60, 70]].map(([x, y, h]) => <rect key={x} x={x - 4.5} y={y} width="9" height={h} rx="4.5" transform={`rotate(${(60 - x) / 2} ${x} ${y})`} />)}</Par></>,
    frente: <><path d="M56 78C53 57 68 43 88 43C108 43 123 57 120 78C116 70 110 62 100 60H76C66 62 60 70 56 78Z" /><Par>{[[62, 62], [70, 57], [79, 55]].map(([x, y]) => <rect key={x} x={x - 4} y={y - 10} width="8" height="17" rx="4" transform={`rotate(${(88 - x) / 2} ${x} ${y})`} />)}</Par></>,
  },
  rabo: {
    tras: <><path d="M104 40C132 26 152 48 146 78C143 96 134 104 127 100C134 84 130 66 112 60Z" /><rect x="108" y="40" width="9" height="15" rx="4.5" transform="rotate(35 112 47)" fill={PRESILHA} /></>,
    chapeu: <path d="M112 78C134 80 146 104 138 130C134 138 125 134 126 126C129 112 124 102 110 98Z" />,
    frente: Capacete,
  },
}

const abertos = (rx: number, ry: number) => (
  <Par><ellipse cx="75" cy="82" rx={rx} ry={ry} fill="#FFFFFF" /><circle cx="75.5" cy="82" r="3.9" fill={TINTA} /></Par>
)
const Brilho = <><circle cx="76.8" cy="80.6" r="1.2" fill="#FFFFFF" /><circle cx="101.8" cy="80.6" r="1.2" fill="#FFFFFF" /></>
function Olhos({ tipo, traco }: { tipo: string; traco: string }) {
  const arco = <path d="M69.5 83.5C71.5 78.5 78.5 78.5 80.5 83.5" {...linha(traco, 2.8)} />
  switch (tipo) {
    case 'amendoados': return <><Par><path d="M67.5 81.5C70 77 78 76 82 83C78 87 71 87 67.5 81.5Z" fill="#FFFFFF" /><circle cx="75.5" cy="82" r="3.8" fill={TINTA} /></Par>{Brilho}</>
    case 'cilios': return <><Par><path d="M69 79L65.5 76.5M71.5 77L69.5 73.5" {...linha(traco, 2)} /><path d="M68.5 81C70.5 75.5 79.5 75.5 81.5 81" {...linha(traco, 2.2)} /></Par>{abertos(6.2, 5.6)}{Brilho}</>
    case 'sorrindo': return <Par>{arco}</Par>
    case 'serenos': return <Par><path d="M69.5 81C71.5 86 78.5 86 80.5 81" {...linha(traco, 2.8)} /></Par>
    case 'piscadinha': return <><g><ellipse cx="75" cy="82" rx="6.2" ry="5.8" fill="#FFFFFF" /><circle cx="75.5" cy="82" r="3.9" fill={TINTA} /><circle cx="76.8" cy="80.6" r="1.2" fill="#FFFFFF" /></g><g transform="matrix(-1 0 0 1 176 0)">{arco}</g></>
    default: return <>{abertos(5.8, 5.4)}{Brilho}</>
  }
}

function Boca({ tipo, traco }: { tipo: string; traco: string }) {
  switch (tipo) {
    case 'alegre': return <><path d="M79.5 96.5H96.5C96.5 106.5 79.5 106.5 79.5 96.5Z" fill="#5A1420" /><path d="M80.5 96.5H95.5V98.5C95.5 99.3 80.5 99.3 80.5 98.5Z" fill="#FFFFFF" /></>
    case 'aberto': return <><path d="M80 97C83 105.5 93 105.5 96 97C91 99 85 99 80 97Z" fill="#5A1420" /><path d="M80 97C85 99 91 99 96 97" {...linha(traco, 1.8)} /></>
    case 'sereno': return <path d="M82.5 99.5C86 100.7 90 100.7 93.5 99.5" {...linha(traco, 2.8)} />
    case 'lado': return <path d="M81.5 100C87 102.5 92.5 101 95.5 96.5" {...linha(traco, 2.8)} />
    case 'surpresa': return <ellipse cx="88" cy="99.5" rx="3.8" ry="4.3" fill="#5A1420" stroke={traco} strokeWidth="1.4" />
    default: return <path d="M80 97.5C84 103 92 103 96 97.5" {...linha(traco, 2.8)} />
  }
}

/** Toda barba tem uma abertura onde a boca fica, por isso serve a qualquer expressão. */
const CURTA = 'M56.5 82C57 104 70 118 88 118C106 118 119 104 119.5 82C117 91 111 95 104 94C99 90 94 89 88 91C82 89 77 90 72 94C65 95 59 91 56.5 82Z'
const ABERTURA = 'M76.5 99.5C76.5 107.5 99.5 107.5 99.5 99.5C99.5 93.2 76.5 93.2 76.5 99.5Z'
const BARBAS: Record<string, ReactNode> = {
  sem: null,
  'por-fazer': <path opacity="0.38" fillRule="evenodd" d={CURTA + ABERTURA} />,
  curta: <path fillRule="evenodd" d={CURTA + ABERTURA} />,
  cheia: <path fillRule="evenodd" d={'M56.5 80C52 108 66 130 88 130C110 130 124 108 119.5 80C117 90 111 94 104 93C99 88.5 94 88 88 90C82 88 77 88.5 72 93C65 94 59 90 56.5 80Z' + ABERTURA} />,
  bigode: <path d="M88 91.5C82 87.5 74 90 70 96C76 98 83 97 88 94.8C93 97 100 98 106 96C102 90 94 87.5 88 91.5Z" />,
  cavanhaque: <path fillRule="evenodd" d={'M73.5 99C73 90 81 88.5 88 91C95 88.5 103 90 102.5 99C102.5 112 97 120 88 120C79 120 73.5 112 73.5 99Z' + ABERTURA} />,
}

function Oculos({ tipo, cor }: { tipo: string; cor: string }) {
  if (tipo === 'sem') return null
  const t = linha(cor, 2.8)
  const lente: Record<string, ReactNode> = {
    redondos: <circle cx="75" cy="82" r="10.5" {...t} />,
    quadrados: <rect x="64" y="73" width="21.5" height="18.5" rx="5" {...t} />,
    gatinho: <path d="M61.5 73L84 76.5L82.5 87C80.5 93 67 93 64.5 86.5Z" {...t} />,
    sol: <path d="M63 75H85.5V82C85.5 95 64 95 63 82Z" {...t} fill="#17142B" fillOpacity="0.9" />,
  }
  return <><Par>{lente[tipo]}<path d="M57.5 81L64 80.5" {...linha(cor, 2.4)} /></Par><path d="M85.5 80.5C87 79 89 79 90.5 80.5" {...t} />
    {tipo === 'sol' && <path d="M68 79L72 78M94 79L98 78" {...linha('#FFFFFF', 1.8)} opacity="0.6" />}</>
}

/** Todo chapéu cobre a testa até y = 60 ou mais, entre x = 55 e 121. */
const SOMBRA = 'rgb(0 0 0 / 0.18)'
const CHAPEUS: Record<string, ReactNode> = {
  sem: null,
  bone: <><path d="M53 62C51 37 67 26 88 26C109 26 125 37 123 62Z" /><path d="M88 26V54M70 30C64 38 62 46 62 55M106 30C112 38 114 46 114 55" {...linha(SOMBRA, 1.8)} /><circle cx="88" cy="26" r="3.5" /><path d="M50 62C62 52 114 52 126 62C130 69 124 71 118 68C100 62 76 62 58 68C52 71 46 69 50 62Z" /><path d="M50 62C62 52 114 52 126 62C130 69 124 71 118 68C100 62 76 62 58 68C52 71 46 69 50 62Z" fill={SOMBRA} /></>,
  gorro: <><path d="M54 58C52 36 68 25 88 25C108 25 124 36 122 58Z" /><circle cx="88" cy="23" r="9" fill={CREME} /><rect x="51" y="52" width="74" height="15" rx="7.5" /><rect x="51" y="52" width="74" height="15" rx="7.5" fill={SOMBRA} /><path d="M62 55V64M71 55V64M80 55V64M89 55V64M98 55V64M107 55V64M116 55V64" {...linha(SOMBRA, 1.8)} /></>,
  pescador: <><path d="M60 52L65 33C67 28 76 27 88 27S109 28 111 33L116 52Z" /><path d="M58 47H118C122 54 128 60 131 66C124 71 108 66 88 66S52 71 45 66C48 60 54 54 58 47Z" /><path d="M58 47H118C122 54 128 60 131 66C124 71 108 66 88 66S52 71 45 66C48 60 54 54 58 47Z" fill={SOMBRA} /></>,
  palha: <><ellipse cx="88" cy="58" rx="54" ry="10" fill="#E9C784" /><path d="M61 58C61 36 70 26 88 26C106 26 115 36 115 58C100 62 76 62 61 58Z" fill="#F2D699" /><path d="M61 58L62 47C76 51 100 51 114 47L115 58C100 62 76 62 61 58Z" /><path d="M40 60C58 67 118 67 136 60M69 38C78 41 98 41 107 38" {...linha('#C9A25C', 1.6)} /></>,
  boina: <><path d="M54 58C34 50 46 28 82 27C116 25 138 42 126 58Z" /><path d="M54 53C70 49 106 49 122 53V66C106 61 70 61 54 66Z" /><path d="M54 53C70 49 106 49 122 53V66C106 61 70 61 54 66Z" fill={SOMBRA} /><path d="M84 28C84 24 86 21 89 20" {...linha('currentColor', 3.5)} /></>,
  turbante: <><path d="M53 74C44 42 62 23 88 23C114 23 132 42 123 74C116 65 102 61 88 61C74 61 60 65 53 74Z" /><path d="M54 66C62 46 78 36 104 28M122 66C114 46 100 36 74 28M60 62C72 50 104 50 116 62" {...linha(SOMBRA, 2.2)} /><ellipse cx="88" cy="42" rx="9" ry="11" /><ellipse cx="88" cy="42" rx="9" ry="11" fill={SOMBRA} /></>,
  faixa: <><path d="M55.5 70C64 57 112 57 120.5 70L119 60C108 48 68 48 57 60Z" /><path d="M58 63C70 51 106 51 118 63" {...linha(SOMBRA, 1.8)} /></>,
}

const escurecer = 'rgb(0 0 0 / 0.16)'
function Roupa({ tipo, cor, pele, id }: { tipo: string; cor: string; pele: string; id: string }) {
  const Decote = <path d="M75 122C74 141 102 141 101 122Z" fill={pele} />
  const contraste = cor === CREME ? '#CBC6BD' : CREME
  const tudo = <rect y="118" width="176" height="62" fill={cor} />
  const conteudo: Record<string, ReactNode> = {
    camiseta: <>{tudo}{Decote}<path d="M74 129C77 140 99 140 102 129" {...linha(contraste, 3)} /></>,
    'gola-v': <>{tudo}<path d="M75 120L88 148L101 120Z" fill={pele} /><path d="M74 129L88 149L102 129" {...linha(contraste, 3)} /></>,
    regata: <path d="M61 126L60 142C60 152 54 158 54 180H122C122 158 116 152 116 142L115 126H104C104 153 72 153 72 126Z" fill={cor} />,
    camisa: <>{tudo}<path d="M77 122L88 140L99 122Z" fill={pele} /><path d="M88 140V180" {...linha(escurecer, 2)} /><Par><path d="M75 126L88 140L77 150L67 134Z" fill={cor} /><path d="M75 126L88 140L77 150L67 134Z" fill={escurecer} /></Par><circle cx="88" cy="152" r="2" fill={contraste} /><circle cx="88" cy="165" r="2" fill={contraste} /></>,
    moletom: <>{tudo}<path d="M66 130C64 154 112 154 110 130L102 124H74Z" fill={escurecer} />{Decote}<path d="M80 145V160M96 145V160" {...linha(contraste, 2.6)} /></>,
    jardineira: <><rect y="118" width="176" height="62" fill={cor === CREME ? '#A8A0FF' : CREME} />{Decote}<path d="M66 124H74L76 152H100L102 124H110L114 180H62Z" fill={cor} /><path d="M70 158H106" {...linha(escurecer, 2)} /><circle cx="72" cy="153" r="3" fill={AMARELO} stroke={TINTA} strokeOpacity="0.25" /><circle cx="104" cy="153" r="3" fill={AMARELO} stroke={TINTA} strokeOpacity="0.25" /></>,
    'gola-alta': tudo,
  }
  return <g clipPath={`url(#${id})`}>{conteudo[tipo]}</g>
}

function Fundo({ tipo, cor }: { tipo: string; cor: string }) {
  const claro = cor === AMARELO || cor === CREME
  const detalhe = claro ? '#FF8A3D' : AMARELO
  const folha = claro ? '#14A38B' : CREME
  return <>
    <rect width="176" height="176" fill={cor} />
    {tipo === 'sol' && <circle cx="88" cy="150" r="66" fill={detalhe} />}
    {tipo === 'colinas' && <><circle cx="142" cy="44" r="13" fill={detalhe} /><path d="M0 120C30 92 62 96 92 116C120 92 152 92 176 112V176H0Z" fill={folha} opacity="0.35" /><path d="M0 142C40 116 84 122 176 138V176H0Z" fill={folha} opacity="0.45" /></>}
    {tipo === 'folhas' && <g fill={folha} opacity="0.5"><Par><path d="M14 118C10 96 20 82 38 78C42 98 32 114 14 118Z" /><path d="M20 72C14 54 22 40 38 34C44 52 36 66 20 72Z" /><path d="M44 34C46 20 56 12 70 12C70 26 60 34 44 34Z" /></Par></g>}
    {tipo === 'estrelas' && <g fill={detalhe}>{([[28, 62, 5], [150, 70, 6], [44, 32, 4], [132, 30, 5], [88, 12, 3.5], [20, 98, 3.5], [158, 104, 4]] as const).map(([x, y, r]) => <path key={x} d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`} stroke={detalhe} strokeWidth="1.5" strokeLinejoin="round" />)}</g>}
  </>
}

export function Avatar({ avatar: a, rotulo }: { avatar: Dados; rotulo?: string }) {
  const id = useId()
  const cor = (campo: Campo) => OPCOES[campo].find((o) => o.id === a[campo])!.cor!
  const pele = PELES.find((p) => p.id === a.pele)!
  const cabelo = CABELOS[a.cabelo]
  const cobre = a.chapeu !== 'sem' && a.chapeu !== 'faixa'
  const recorte = cobre ? `url(#${id}-c)` : undefined
  const w = LARGURA[a.corpo]
  return (
    <svg className="avatar" viewBox="0 0 176 176" {...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true })}>
      <defs>
        <clipPath id={`${id}-f`}><circle cx="88" cy="88" r="88" /></clipPath>
        <clipPath id={`${id}-t`}><path d={torso(w)} /></clipPath>
        <clipPath id={`${id}-c`}><path d={SOB_O_CHAPEU} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-f)`}>
        <Fundo tipo={a.fundo} cor={cor('corFundo')} />
        <g fill={cor('corCabelo')} clipPath={recorte}>{(cobre && cabelo.chapeu) || cabelo.tras}</g>
        {a.roupa === 'moletom' && <><ellipse cx="88" cy="128" rx="27" ry="13" fill={cor('corRoupa')} /><ellipse cx="88" cy="128" rx="27" ry="13" fill="rgb(0 0 0 / 0.3)" /></>}
        <path d={torso(w)} fill={pele.cor} />
        <Roupa tipo={a.roupa} cor={cor('corRoupa')} pele={pele.cor} id={`${id}-t`} />
        <path d={`M${98 - w} 162V180M${78 + w} 162V180`} {...linha(escurecer, 2)} />
        <rect x="78" y="106" width="20" height="26" rx="8" fill={pele.cor} />
        <path d="M78 112H98V117C94 123 82 123 78 117Z" fill={escurecer} />
        {a.roupa === 'gola-alta' && <><rect x="74" y="117" width="28" height="17" rx="6" fill={cor('corRoupa')} /><path d="M77 124H99" {...linha(escurecer, 2)} /></>}
        <g fill={pele.cor}><circle cx="56" cy="86" r="8" /><circle cx="120" cy="86" r="8" /></g>
        <Par><path d="M53 84C54 82 57 83 57 87" {...linha(escurecer, 2)} /></Par>
        <path d={ROSTO} fill={pele.cor} />
        <Par><ellipse cx="68" cy="93" rx="5.5" ry="3.2" fill="#FF7A4D" opacity="0.45" /></Par>
        <Olhos tipo={a.olhos} traco={pele.traco} />
        <Par><path d="M68.5 72.5C71.5 70 77.5 70 80.5 72.5" {...linha(a.pele === 'ebano' ? '#150904' : '#2B1712', 2.6)} /></Par>
        <path d="M86 88.5C86.5 90.2 89.5 90.2 90 88.5" {...linha(escurecer, 2.2)} />
        <g fill={cor('corCabelo')}>{BARBAS[a.barba]}</g>
        <Boca tipo={a.boca} traco={pele.traco} />
        <g fill={cor('corCabelo')} clipPath={recorte}>{cabelo.frente}</g>
        <Oculos tipo={a.oculos} cor={cor('corOculos')} />
        <g fill={cor('corChapeu')} color={cor('corChapeu')}>{CHAPEUS[a.chapeu]}</g>
      </g>
    </svg>
  )
}

/** O broto que aparece até a pessoa criar o próprio avatar. */
export function Broto() {
  return (
    <svg className="avatar" viewBox="0 0 176 176" aria-hidden="true">
      <circle cx="88" cy="88" r="88" fill="#5B4BDB" />
      <g transform="translate(16 16) scale(1.8)">
        <path d="M16 66C16 52.7 26.7 42 40 42S64 52.7 64 66Z" fill={AMARELO} />
        <Par40><path d="M35 44C23 44 15 35 16 22C27 22 35 31 37 42Z" fill={CREME} /><path d="M22 28C27 33 31 37 35 40" {...linha('#14A38B', 2)} /></Par40>
        <path d="M40 20C48 20 52 27 51 35C50 41 45.5 45 40 45S30 41 29 35C28 27 32 20 40 20Z" fill={CREME} />
        <Par40><circle cx="35.5" cy="31" r="1.8" fill={TINTA} /><ellipse cx="32.5" cy="34.5" rx="2" ry="1.2" fill="#FF8A3D" /></Par40>
        <path d="M37 36C38.5 38 41.5 38 43 36" {...linha(TINTA, 1.8)} />
      </g>
    </svg>
  )
}
const Par40 = ({ children }: { children: ReactNode }) => <>{children}<g transform="matrix(-1 0 0 1 80 0)">{children}</g></>
