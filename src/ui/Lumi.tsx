export type HumorLumi = 'neutro' | 'feliz' | 'comemorando' | 'descansando' | 'acolhendo'

const NOMES: Record<HumorLumi, string> = {
  neutro: 'Lumi', feliz: 'Lumi feliz', comemorando: 'Lumi comemorando',
  descansando: 'Lumi descansando', acolhendo: 'Lumi dando as boas-vindas',
}

const traco = { stroke: '#FFF9F0', strokeWidth: 2, strokeLinecap: 'round' as const, fill: 'none' }

function Rosto({ humor }: { humor: HumorLumi }) {
  if (humor === 'descansando') return <><path d="M25 25h4M35 25h4" {...traco} /><path d="M30 30h4" {...traco} /></>
  if (humor === 'neutro') return <><circle cx="27" cy="24" r="1.8" fill="#FFF9F0" /><circle cx="37" cy="24" r="1.8" fill="#FFF9F0" /><path d="M29 29c1.5 1.5 4.5 1.5 6 0" {...traco} /></>
  return <>
    <path d="M25 24c1-1.5 3-1.5 4 0M35 24c1-1.5 3-1.5 4 0" {...traco} />
    {humor === 'comemorando'
      ? <path d="M28 28h8c0 5-8 5-8 0Z" fill="#FFF9F0" />
      : <path d="M28 28.500c2 2.5 6 2.5 8 0" {...traco} />}
  </>
}

export function Lumi({ humor, tamanho = 48 }: { humor: HumorLumi; tamanho?: number }) {
  // As asas abrem conforme o ânimo.
  const asa = { neutro: 32, feliz: 32, comemorando: 58, descansando: 12, acolhendo: 48 }[humor]
  return (
    <svg className={`lumi lumi-${humor}`} width={tamanho} height={tamanho} viewBox="0 0 64 64" role="img" aria-label={NOMES[humor]}>
      <circle cx="32" cy="34" r={humor === 'comemorando' ? 29 : 24} fill="#FFC94A" opacity={humor === 'descansando' ? 0.12 : 0.24} />
      <path d="M24 14C21 8 17 8 15 10M40 14c3-6 7-6 9-4" stroke="var(--lumi-antena)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <circle cx="15" cy="10" r="2.6" fill="#FFC94A" /><circle cx="49" cy="10" r="2.6" fill="#FFC94A" />
      <ellipse className="asa" cx="16" cy="30" rx="8" ry="12" transform={`rotate(${-asa} 20 34)`} fill="#A8A0FF" />
      <ellipse className="asa" cx="48" cy="30" rx="8" ry="12" transform={`rotate(${asa} 44 34)`} fill="#A8A0FF" />
      <rect x="21" y="15" width="22" height="34" rx="11" fill="#5B4BDB" />
      <path d="M21 34h22v4a11 11 0 0 1-22 0Z" fill="#FFC94A" />
      <Rosto humor={humor} />
    </svg>
  )
}
