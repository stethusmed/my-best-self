import { useId } from 'react'
import { Icone, type NomeIcone } from './Icone'

/** Botão que abre o seletor de arquivos e devolve o texto. */
export function SeletorArquivo({ rotulo, icone, aoLer, variante = 'neutro' }: { rotulo: string; icone: NomeIcone; aoLer(texto: string): void; variante?: 'primario' | 'neutro' }) {
  const id = useId()
  return (
    <span className="seletor">
      <input id={id} className="so-leitor" type="file" accept=".json,application/json" onChange={async (e) => {
        const campo = e.currentTarget
        const arquivo = campo.files?.[0]
        // Um arquivo ilegível vira texto vazio, que a validação recusa com uma mensagem.
        if (arquivo) aoLer(await arquivo.text().catch(() => ''))
        campo.value = ''
      }} />
      <label htmlFor={id} className={`botao botao-${variante}`}><Icone nome={icone} />{rotulo}</label>
    </span>
  )
}
