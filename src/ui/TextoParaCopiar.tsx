import { useRef } from 'react'
import { useAviso } from './Aviso'
import { Botao } from './Botao'
import { Icone } from './Icone'

/** Mostra o texto e tenta copiar; se o iPhone recusar, deixa tudo selecionado. */
export function TextoParaCopiar({ rotulo, texto, botao = 'Copiar' }: { rotulo: string; texto: string; botao?: string }) {
  const campo = useRef<HTMLTextAreaElement>(null)
  const avisar = useAviso()
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto)
      avisar('Copiado')
    } catch {
      campo.current?.focus()
      campo.current?.setSelectionRange(0, texto.length)
      avisar('Texto selecionado. Toque em Copiar no menu do iPhone.')
    }
  }
  return <>
    <textarea ref={campo} className="entrada" readOnly aria-label={rotulo} value={texto} rows={6} />
    <Botao variante="neutro" onClick={copiar}><Icone nome="content_copy" />{botao}</Botao>
  </>
}
