import { Botao } from '../../ui/Botao'
import { Lumi } from '../../ui/Lumi'

export function BoasVindas({ ultimaChance, aoSeguir }: { ultimaChance?: number; aoSeguir(): void }) {
  return (
    <main className="centro">
      <Lumi humor="acolhendo" tamanho={144} />
      <h1>Que bom te ver de novo</h1>
      <p>Você não precisa recuperar os dias que passaram. Hoje bastam 3 hábitos pequenos, na versão mínima.</p>
      {ultimaChance ? <p className="pilula pilula-fogo">Sua ofensiva de {ultimaChance} ainda pode continuar hoje</p> : null}
      <Botao onClick={aoSeguir}>Ver meu plano de hoje</Botao>
    </main>
  )
}
