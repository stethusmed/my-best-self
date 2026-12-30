import { useState } from 'react'
import { gravarConfig } from '../../dados/banco'
import { usarPerfil } from '../../estado/usarPerfil'
import { usarSalvar } from '../../estado/usarSalvar'
import { AVATAR_PADRAO, CATEGORIAS, OPCOES, type Avatar as Dados, type Campo } from '../../regras/avatar'
import { Avatar } from '../../ui/Avatar'
import { Botao } from '../../ui/Botao'
import { Cartao } from '../../ui/Cartao'
import { Folha } from '../../ui/Folha'
import { Icone } from '../../ui/Icone'

const sair = () => { location.hash = 'perfil' }

function Grupo({ campo, titulo, avatar, aoMudar }: { campo: Campo; titulo: string; avatar: Dados; aoMudar(a: Dados): void }) {
  const opcoes = OPCOES[campo]
  const cores = opcoes[0].cor !== undefined
  return (
    <Cartao className="pilha" role="group" aria-label={titulo}>
      <div className="linha entre"><h2>{titulo}</h2><span className="pequeno suave" aria-hidden="true">{opcoes.find((o) => o.id === avatar[campo])!.nome}</span></div>
      <div className={cores ? 'cores' : 'pecas'}>
        {opcoes.map((o) => {
          const novo = { ...avatar, [campo]: o.id }
          const props = { type: 'button' as const, 'aria-pressed': avatar[campo] === o.id, onClick: () => aoMudar(novo) }
          return cores
            ? <button key={o.id} {...props} className="cor" aria-label={o.nome}><span style={{ background: o.cor }} /></button>
            : <button key={o.id} {...props} className="peca"><Avatar avatar={novo} /><span>{o.nome}</span></button>
        })}
      </div>
    </Cartao>
  )
}

function Editor({ inicial }: { inicial: Dados | null }) {
  const [avatar, setAvatar] = useState(inicial ?? AVATAR_PADRAO)
  const [aba, setAba] = useState(CATEGORIAS[0].id)
  const [saindo, setSaindo] = useState(false)
  const salvar = usarSalvar()
  const antes = inicial ?? AVATAR_PADRAO
  const mudou = (Object.keys(avatar) as Campo[]).some((c) => avatar[c] !== antes[c])
  const pronto = async () => { if (await salvar(async () => { await gravarConfig('avatar', avatar) }, 'Avatar salvo')) sair() }
  return (
    <main className="editor">
      <header className="cabecalho">
        <button type="button" className="botao-icone redondo" aria-label="Fechar sem salvar" onClick={() => (mudou ? setSaindo(true) : sair())}><Icone nome="close" tamanho={20} /></button>
        <h1 className="cresce">Edite seu avatar</h1>
        <Botao className="editor-pronto" onClick={pronto}>Pronto</Botao>
      </header>
      <div className="editor-fixo">
        <div className="editor-previa"><Avatar avatar={avatar} rotulo="Pré-visualização do seu avatar" /></div>
        <nav className="editor-abas" aria-label="Categorias do avatar">
          {CATEGORIAS.map((c) => (
            <button key={c.id} type="button" aria-pressed={c.id === aba} onClick={(e) => { setAba(c.id); window.scrollTo?.(0, 0); e.currentTarget.scrollIntoView?.({ inline: 'center', block: 'nearest' }) }}>
              <Icone nome={c.icone} tamanho={18} />{c.nome}
            </button>
          ))}
        </nav>
      </div>
      {CATEGORIAS.find((c) => c.id === aba)!.grupos.map(([campo, titulo]) => <Grupo key={`${aba}-${campo}`} campo={campo} titulo={titulo} avatar={avatar} aoMudar={setAvatar} />)}
      <Folha aberta={saindo} titulo="Sair sem salvar?" aoFechar={() => setSaindo(false)}>
        <p>As mudanças que você fez agora não serão guardadas.</p>
        <div className="linha">
          <Botao className="cresce" variante="neutro" onClick={sair}>Sair sem salvar</Botao>
          <Botao className="cresce" onClick={() => setSaindo(false)}>Continuar editando</Botao>
        </div>
      </Folha>
    </main>
  )
}

export function EditorAvatar() {
  const perfil = usarPerfil()
  return perfil ? <Editor inicial={perfil.avatar} /> : <main aria-busy="true" />
}
