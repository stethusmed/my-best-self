import { useState } from 'react'
import { Botao } from '../../ui/Botao'
import { TextoParaCopiar } from '../../ui/TextoParaCopiar'

/** Copiar o arquivo pelo Safari pode pegar só um pedaço; daqui ele vai inteiro. */
export function SecaoWidget() {
  const [script, setScript] = useState('')
  const [erro, setErro] = useState('')
  const carregar = async () => {
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}MyBestSelf.js`)
      if (!r.ok) throw new Error(String(r.status))
      setScript(await r.text())
      setErro('')
    } catch {
      setErro('Não consegui carregar o script. Confira a internet e tente de novo.')
    }
  }
  return (
    <section className="bloco">
      <h2>Widget</h2>
      <p className="pequeno suave">No app Scriptable, crie um script com o nome MyBestSelf e cole o texto copiado aqui, no lugar de tudo o que houver nele.</p>
      {script
        ? <TextoParaCopiar rotulo="Script do widget" texto={script} botao="Copiar script" />
        : <Botao variante="neutro" onClick={carregar}>Mostrar script do widget</Botao>}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </section>
  )
}
