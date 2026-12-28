import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Botao } from './Botao'

/** Mostra que há versão nova. Nunca recarrega sozinho, para não interromper um registro. */
export function AvisoAtualizacao() {
  const { needRefresh: [ha, setHa], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registro) { atual = registro },
  })
  useEffect(() => {
    // No iPhone o app instalado quase nunca recarrega: confere ao voltar para a tela.
    const conferir = () => { if (document.visibilityState === 'visible') atual?.update().catch(() => {}) }
    document.addEventListener('visibilitychange', conferir)
    return () => document.removeEventListener('visibilitychange', conferir)
  }, [])
  if (!ha) return null
  return (
    <div className="atualizacao" role="status">
      <span className="cresce">Há uma versão nova do app.</span>
      <Botao variante="texto" onClick={() => setHa(false)}>Depois</Botao>
      <Botao onClick={() => updateServiceWorker(true)}>Atualizar</Botao>
    </div>
  )
}

let atual: ServiceWorkerRegistration | undefined
