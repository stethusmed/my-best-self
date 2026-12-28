import { ProvedorAviso } from './ui/Aviso'
import { Cabecalho } from './ui/Cabecalho'
import { Navegacao, useRota } from './ui/Navegacao'

const TITULOS = { hoje: 'Hoje', trilha: 'Trilha', historico: 'Histórico', ferramentas: 'Ferramentas', ajustes: 'Ajustes' }

export function App() {
  const [aba] = useRota()
  return (
    <ProvedorAviso>
      <main key={aba}><Cabecalho titulo={TITULOS[aba]} lumi={aba === 'hoje' ? 'feliz' : undefined} /></main>
      <Navegacao atual={aba} />
    </ProvedorAviso>
  )
}
