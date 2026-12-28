import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { db, gravarConfig, lerConfig } from './dados/banco'
import { Acompanhar } from './estado/Acompanhar'
import { Comecar } from './telas/abertura/Comecar'
import { ehIphone, modoInstalado } from './telas/abertura/instalado'
import { Instalar } from './telas/abertura/Instalar'
import { TelaAjustes } from './telas/ajustes/TelaAjustes'
import { TelaFerramentas } from './telas/ferramentas/TelaFerramentas'
import { TelaHoje } from './telas/hoje/TelaHoje'
import { TelaTrilha } from './telas/trilha/TelaTrilha'
import { ProvedorAviso } from './ui/Aviso'
import { AvisoAtualizacao } from './ui/AvisoAtualizacao'
import { Cabecalho } from './ui/Cabecalho'
import { Navegacao, useRota } from './ui/Navegacao'

function Telas() {
  const [aba] = useRota()
  const estado = useLiveQuery(async () => ({
    habitos: await db.habitos.count(), comecou: await lerConfig<boolean>('comecou'), mesmoAssim: await lerConfig<boolean>('usarMesmoAssim'),
  }))
  if (!estado) return <main aria-busy="true" />
  if (ehIphone() && !modoInstalado() && !estado.mesmoAssim) return <Instalar aoContinuar={() => gravarConfig('usarMesmoAssim', true)} />
  if (!estado.habitos && !estado.comecou) return <Comecar aoCriar={async () => { await gravarConfig('comecou', true); location.hash = 'ajustes/novo' }} />
  return <>
    {aba === 'hoje' && <TelaHoje />}
    {aba === 'trilha' && <TelaTrilha />}
    {aba === 'historico' && <main><Cabecalho titulo="Histórico" /></main>}
    {aba === 'ferramentas' && <TelaFerramentas />}
    {aba === 'ajustes' && <TelaAjustes />}
    <Acompanhar />
    <Navegacao atual={aba} />
  </>
}

export function App() {
  useEffect(() => { navigator.storage?.persist?.().catch(() => {}) }, [])
  return <ProvedorAviso><AvisoAtualizacao /><Telas /></ProvedorAviso>
}
