import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { db, gravarConfig, lerConfig } from './dados/banco'
import { Acompanhar } from './estado/Acompanhar'
import { Comecar } from './telas/abertura/Comecar'
import { ehIphone, modoInstalado } from './telas/abertura/instalado'
import { Instalar } from './telas/abertura/Instalar'
import { TelaAjustes } from './telas/ajustes/TelaAjustes'
import { TelaFerramentas } from './telas/ferramentas/TelaFerramentas'
import { TelaHistorico } from './telas/historico/TelaHistorico'
import { TelaHoje } from './telas/hoje/TelaHoje'
import { TelaPerfil } from './telas/perfil/TelaPerfil'
import { TelaTrilha } from './telas/trilha/TelaTrilha'
import { ProvedorAviso } from './ui/Aviso'
import { AvisoAtualizacao } from './ui/AvisoAtualizacao'
import { Navegacao, useRota } from './ui/Navegacao'

function Telas() {
  const [aba, detalhe] = useRota()
  const estado = useLiveQuery(async () => ({
    habitos: await db.habitos.count(), comecou: await lerConfig<boolean>('comecou'), mesmoAssim: await lerConfig<boolean>('usarMesmoAssim'),
  }))
  if (!estado) return <main aria-busy="true" />
  if (ehIphone() && !modoInstalado() && !estado.mesmoAssim) return <Instalar aoContinuar={() => gravarConfig('usarMesmoAssim', true)} />
  if (!estado.habitos && !estado.comecou) return <Comecar aoCriar={async () => { await gravarConfig('comecou', true); location.hash = 'ajustes/novo' }} />
  return <>
    {aba === 'hoje' && <TelaHoje />}
    {aba === 'trilha' && <TelaTrilha />}
    {aba === 'historico' && <TelaHistorico />}
    {aba === 'ferramentas' && <TelaFerramentas />}
    {aba === 'ajustes' && <TelaAjustes />}
    {aba === 'perfil' && <TelaPerfil />}
    <Acompanhar />
    {/* O editor ocupa a tela toda, para não sair dele sem querer. */}
    {!(aba === 'perfil' && detalhe === 'avatar') && <Navegacao atual={aba} />}
  </>
}

export function App() {
  useEffect(() => { navigator.storage?.persist?.().catch(() => {}) }, [])
  return <ProvedorAviso><AvisoAtualizacao /><Telas /></ProvedorAviso>
}
