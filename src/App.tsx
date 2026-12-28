import { TelaHoje } from './telas/hoje/TelaHoje'
import { ProvedorAviso } from './ui/Aviso'
import { Cabecalho } from './ui/Cabecalho'
import { Navegacao, useRota } from './ui/Navegacao'

const TITULOS = { hoje: 'Hoje', trilha: 'Trilha', historico: 'Histórico', ferramentas: 'Ferramentas', ajustes: 'Ajustes' }

export function App() {
  const [aba] = useRota()
  return (
    <ProvedorAviso>
      {aba === 'hoje' ? <TelaHoje /> : <main key={aba}><Cabecalho titulo={TITULOS[aba]} /></main>}
      <Navegacao atual={aba} />
    </ProvedorAviso>
  )
}
