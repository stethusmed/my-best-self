# My best self Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar o PWA completo de hábitos, instalável no iPhone, em que voltar depois de uma falha é a parte mais fácil.

**Architecture:** Dexie guarda registros e versões de metas. Funções puras em `src/regras` recebem esses dados e a data de hoje e devolvem XP, ofensiva, semanas e trilha. As telas leem o resultado por um único hook e gravam só por `src/dados/operacoes.ts`.

**Tech Stack:** Vite 8, React 19, TypeScript estrito, Dexie 4 com dexie-react-hooks, vite-plugin-pwa 2, Recharts 3, Vitest 5, fake-indexeddb, Testing Library, Playwright (só para conferência visual).

**Spec:** [docs/superpowers/specs/2026-12-27-app-habitos-design.md](../specs/2026-12-27-app-habitos-design.md)

## Global Constraints

- Interface em português do Brasil, sem culpa nem punição. Nomes de código em português, como neste plano.
- Nunca ler, copiar ou citar `habitos.json` em código, testes, documentos ou commits. Hábitos de teste: Alongar, Regar as plantas, Desenhar, Nadar, Respirar, Copo da manhã, Total de chá, Sono.
- `habitos.json`, `CLAUDE.md` e `design/` nunca entram no git. Conferir `git status` antes de cada commit; usar `git add` com caminhos, nunca `git add -A`.
- Datas são `AAAA-MM-DD` no horário local. `toISOString()` é proibido para obter data. Semana de segunda a domingo.
- As funções de `src/regras` não leem relógio nem banco: `hoje` e `agora` são parâmetros.
- Nenhuma requisição a outra origem. Dependências novas além da Tech Stack: só as fontes `@fontsource-variable/{hubot-sans,commissioner,reddit-mono}`, `@material-symbols/svg-400` e `@vite-pwa/assets-generator`.
- Alvos de toque de 44 px ou mais, contraste AA, `prefers-reduced-motion`, claro e escuro, áreas seguras.
- Visual: tokens de `design/vagalume_design_system.md`, com as diferenças da seção 8 da spec. Texto branco nunca sobre `#14A38B`; no escuro, links usam `#A8A0FF`.
- Antes de cada commit: `npm test && npm run build`, ambos sem erro. Mensagens terminam com `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. App aberto durante a virada da meia-noite: ao voltar para a tela, "hoje" muda e nada é gravado no dia errado (Tarefa 6).
2. Dois toques muito rápidos: um hábito `check` fica com um registro só, e "Completa" não passa da meta (Tarefa 4).
3. Backup com JSON válido, mas estragado por dentro (registro sem hábito, data impossível): é recusado sem alterar nada (Tarefa 5).
4. Valor digitado com vírgula, como o teclado brasileiro produz ("7,5"): é aceito; texto inválido, zero e negativo são recusados (Tarefa 6).
5. Timer esquecido ligado de um dia para o outro: pede os minutos reais antes de gravar, no dia em que começou (Tarefa 11).

## Arquivos

```
src/
  tipos.ts                 tipos do banco e do domínio
  regras/  datas habitos jogo semanais constancia volta desafios conquistas trilha resumo ics
  dados/   banco operacoes importarHabitos backup compartilhar
  estado/  usarHoje usarJogo
  ui/      tokens.css base.css Icone Lumi Botao Cartao Folha Barra Aviso Cabecalho Navegacao Comemoracao
  telas/   abertura/ hoje/ trilha/ historico/ ferramentas/ ajustes/
  App.tsx main.tsx
```
Testes ao lado do arquivo: `x.test.ts(x)`. Fábricas fictícias em `src/testes/fabricas.ts`.

---

### Task 1: Base do app e identidade

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/ui/{tokens.css,base.css,Icone.tsx,Lumi.tsx,Botao.tsx,Cartao.tsx,Folha.tsx,Barra.tsx,Aviso.tsx,Cabecalho.tsx,Navegacao.tsx}`; Test `src/App.test.tsx`

**Interfaces:**
- Produces:
```ts
type Aba = 'hoje'|'trilha'|'historico'|'ferramentas'|'ajustes'           // aba atual em location.hash
type HumorLumi = 'neutro'|'feliz'|'comemorando'|'descansando'|'acolhendo'
Lumi(p:{humor:HumorLumi; tamanho?:number})
Icone(p:{nome:NomeIcone; rotulo?:string})          // sem rótulo: aria-hidden
Botao(p:{variante?:'primario'|'suave'|'neutro'|'texto'} & ButtonHTMLAttributes)
Folha(p:{aberta:boolean; titulo:string; aoFechar():void; children})      // <dialog> nativo
Barra(p:{valor:number; maximo:number; rotulo:string; cor?:'indigo'|'verde'})
useAviso(): (texto:string, acao?:{rotulo:string; executar():void}) => void   // some em 6 s
Cabecalho(p:{titulo:string; detalhe?:string; lado?:ReactNode; lumi?:HumorLumi})  // inclui o botão claro/escuro
```

- [ ] **Step 1:** Criar o projeto na pasta atual, sem tocar nos arquivos existentes. Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`). `base: '/my-best-self/'`. No Vitest: `environment: 'jsdom'` e `TZ=America/Recife`.
- [ ] **Step 2: Teste que falha**
```tsx
it('troca de aba pela navegação', async () => {
  render(<App/>)
  await userEvent.click(screen.getByRole('link', {name:'Trilha'}))
  expect(screen.getByRole('heading', {level:1, name:'Trilha'})).toBeVisible()
  expect(screen.getByRole('link', {name:'Trilha'})).toHaveAttribute('aria-current','page')
})
it('Lumi tem nome acessível e nunca um humor triste', () => { /* um caso por HumorLumi: getByRole('img',{name:/Lumi/}) */ })
```
- [ ] **Step 3:** Rodar `npx vitest run src/App.test.tsx`. Esperado: FAIL.
- [ ] **Step 4:** Implementar. `tokens.css` traz todas as cores, raios, espaços e movimentos do design system em variáveis, com `:root`, `@media (prefers-color-scheme: dark)` e `[data-tema=claro|escuro]`. `Icone` importa os SVG de `@material-symbols/svg-400/rounded` com `?raw`. Lumi é SVG inline com formas simples e cores dos tokens. `viewport-fit=cover`; a navegação soma `env(safe-area-inset-bottom)`.
- [ ] **Step 5:** Plugin do Vite que insere, só no build, a CSP: `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'`.
- [ ] **Step 6:** Testes e build passam. Capturar as 5 abas em 390×844, claro e escuro, em `google-chrome` com Playwright, e comparar com `design/*/screen.png`.
- [ ] **Step 7:** Commit `feat: base do app, navegação e identidade visual`.

### Task 2: Datas, hábitos e valores

**Files:** Create `src/tipos.ts`, `src/regras/{datas,habitos}.ts`, `src/testes/fabricas.ts`; Test `src/regras/{datas,habitos}.test.ts`

**Interfaces:**
- Produces, em `tipos.ts`:
```ts
type Dia = string                       // AAAA-MM-DD
type Tipo = 'check'|'quantidade'|'duracao'|'sono'
type Periodo = 'manhã'|'tarde'|'noite'|'dia todo'
type Frequencia = 'diaria'|'semanal'
type Estado = 'ativo'|'pausado'|'arquivado'
interface Habito { id:string; nome:string; tipo:Tipo; unidade?:string; periodo:Periodo; ordem:number; situacao:'novo'|'retomada'; criadoEm:Dia; incluidoEm?:string }
interface VersaoHabito { id:string; habitoId:string; desde:Dia; meta:number; metaMinima:number; frequencia:Frequencia; vezesPorSemana?:number; estado:Estado }
interface Registro { id:string; habitoId:string; data:Dia; valor:number; origem:'manual'|'timer'; criadoEm:number; dormiu?:string; acordou?:string }  // duração e sono em minutos
interface PercentualMeta { desde:Dia; percentual:number }
interface DesafioSemana { id:string; semana:Dia; habitoId:string; alvo:number }   // semana = segunda-feira
interface Base { habitos:Habito[]; versoes:VersaoHabito[]; registros:Registro[]; percentuais:PercentualMeta[]; desafios:DesafioSemana[] }
```
- Produces, em `datas.ts`: `diaLocal(d:Date):Dia`, `somarDias(d:Dia,n:number):Dia`, `inicioSemana(d:Dia):Dia`, `diasEntre(a:Dia,b:Dia):number`, `intervalo(a:Dia,b:Dia):Dia[]` (inclusivo), `diaValido(s:string):boolean`, `duracaoSono(dormiu:string,acordou:string):number|null` (null se iguais)
- Produces, em `habitos.ts`: `versaoEm(versoes,habitoId,dia):VersaoHabito|undefined`, `valorNoDia(base,habitoId,dia):number`, `resultado(valor,versao):'nada'|'minima'|'completa'`, `ativosEm(base,dia,frequencia?):Habito[]`

- [ ] **Step 1: Testes que falham**
```ts
expect(diaLocal(new Date(2026,11,27,23,30))).toBe('2026-12-27')      // em UTC já seria dia 28
expect(somarDias('2026-12-31',1)).toBe('2027-01-01')
expect(somarDias('2028-02-28',1)).toBe('2028-02-29')
expect(inicioSemana('2026-12-27')).toBe('2026-12-21')                // domingo pertence à semana anterior
expect(diaValido('2026-02-30')).toBe(false)
expect(duracaoSono('23:30','06:30')).toBe(420)
expect(duracaoSono('00:30','07:00')).toBe(390)
expect(duracaoSono('07:00','07:00')).toBeNull()
```
  Em `habitos.test.ts`: a versão do dia 10 não altera o resultado do dia 9; registro em "Copo da manhã" (incluído em "Total de chá") de 300 dá 300 no primeiro e 300 no segundo; registro no total não altera o copo; mínima igual à meta devolve `'completa'`; hábito pausado hoje não aparece em `ativosEm(hoje)`, mas aparece em ontem; hábito não aparece antes de `criadoEm`.
- [ ] **Step 2:** Rodar `npx vitest run src/regras`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. `somarDias` opera com `new Date(ano, mês-1, dia+n, 12)`.
- [ ] **Step 4:** Testes passam. Commit `feat: datas locais, versões de metas e valores do dia`.

### Task 3: Motor do jogo

**Files:** Create `src/regras/{jogo,semanais,constancia,volta}.ts`; Test um por arquivo

**Interfaces:**
- Consumes: Tarefa 2.
- Produces, em `jogo.ts`:
```ts
type SituacaoDia = 'meta'|'volta'|'protegido'|'falha'|'neutro'|'andamento'
interface ResumoDia { dia:Dia; total:number; necessarios:number; cumpridos:number; xp:number; situacao:SituacaoDia; ehDiaDeVolta:boolean; voltaCumprida:boolean; ofensiva:number; protecoes:number }
interface Jogo { dias:ResumoDia[]; hoje:ResumoDia; xpTotal:number; nivel:number; xpNoNivel:number; xpDoNivel:number; ofensiva:number; recorde:number; protecoes:number; pausa:{ultimoDia:Dia}|null; passos:number; voltas:number }
calcularJogo(base:Base, hoje:Dia):Jogo
xpDoHabito(r:'nada'|'minima'|'completa'):0|5|10
nivelPorXp(xp:number):{nivel:number; xpNoNivel:number; xpDoNivel:number}
progressoDesafio(base:Base, d:DesafioSemana, hoje:Dia):{feito:number; alvo:number; cumprido:boolean}
necessarios(total:number, percentual:number):number            // Math.ceil(total*percentual/100)
```
- Produces, em `semanais.ts`: `situacaoSemanal(base,habitoId,hoje):{sessoes:number; meta:number; exigeHoje:boolean; aindaPossivel:number; ofensiva:number; pausada:boolean}`
- Produces, em `constancia.ts`: `constancia(base,habitoId,de,ate):number|null` (0 a 1; null sem dias ativos), `porDiaDaSemana(base,de,ate):(number|null)[]` (segunda primeiro), `sugestoesDeAjuste(base,hoje):{habitoId:string; tipo:'reduzir'|'semanal'}[]`
- Produces, em `volta.ts`: `sugerirVolta(base,hoje):string[]`, `diasSemRegistro(base,hoje):number` (dias completos seguidos até ontem)

- [ ] **Step 1: Testes de `jogo` que falham.** Fábrica `cenario('MFV...')` com 10 hábitos `check` diários, primeiro dia sempre `M`, última letra = ontem: `M` cumpre 7, `V` cumpre 3, `F` nenhum, `N` todos pausados.
```ts
expect(necessarios(14,70)).toBe(10); expect(necessarios(10,70)).toBe(7); expect(necessarios(0,70)).toBe(0)
it.each([
  // cenário, ofensiva, proteções, em pausa
  ['MMMMM',        5, 0, false],
  ['MMMMMF',       5, 0, true ],
  ['MMMMMFV',      5, 0, false],
  ['MMMMMFVM',     6, 0, false],
  ['MMMMMFM',      6, 0, false],   // meta no dia de volta soma
  ['MMMMMFFFV',    5, 0, false],   // terceiro dia da janela ainda salva
  ['MMMMMFFF',     5, 0, true ],
  ['MMMMMFFFF',    0, 0, false],   // janela acabou
  ['MMMMMFVV',     5, 0, true ],   // o segundo V não é dia de volta: é falha e abre nova pausa
  ['MMMMMFVFV',    5, 0, false],   // alternar mantém, sem crescer
  ['MMMMMFNFFV',   5, 0, false],   // neutro não gasta a janela
  ['MMMMMMM',      7, 1, false],
  ['MMMMMMMF',     7, 0, false],   // proteção usada
  ['MMMMMMMFV',    7, 0, false],
  ['M'.repeat(28),28, 2, false],   // máximo de 2
])
```
  Também: primeiro dia sem meta é `neutro` e o segundo não é dia de volta; hoje sem registros é `andamento` e não altera a ofensiva; hoje com a meta batida já soma; a ofensiva em zero com falha não abre pausa, mas o dia seguinte é de volta; recorde 5 permanece após recomeço; `passos` = dias `meta` + `volta`; completar um dia antigo desfaz a pausa; mudar o percentual hoje não altera ontem; registro com data futura é ignorado; sem hábitos não há erro.
  XP: `nivelPorXp(99).nivel===1`, `(100)===2`, `(250)===3`, `(2700)===10`, `(10450)===20`. Desafio cumprido soma 20; desafio não cumprido soma 0; hábito semanal soma por sessão.
- [ ] **Step 2: Testes das outras regras que falham**
  - Semanal, meta 3: 0 sessões na sexta exige hoje; na quinta não; no sábado sem sessões, `aindaPossivel` é 2. Duas sessões no mesmo dia contam 1. Semanas cumprida, perdida, cumprida dão ofensiva 2; duas perdidas dão 0; criado na quinta e não cumprido é neutro.
  - `sugestoesDeAjuste`: 39% em duas semanas completas sugere; uma semana de 40% não; semana parcial não conta; `check` diário sugere `'semanal'`; quantidade sugere `'reduzir'`; semanal `check` abaixo de 40% sugere `'reduzir'` (menos vezes).
  - `sugerirVolta`: devolve 3 pela constância dos últimos 28 dias; exclui sono, semanais e incluídos; sem histórico, `retomada` vem antes de `novo`; com 2 hábitos devolve 2.
- [ ] **Step 3:** Rodar `npx vitest run src/regras`. Esperado: FAIL.
- [ ] **Step 4:** Implementar uma única passagem pelos dias em ordem, com os registros indexados por hábito e dia. Dia de volta = o último dia não neutro foi `falha` ou `protegido`. Volta cumprida = `cumpridos >= min(3,total)` em dia de volta.
- [ ] **Step 5:** Teste de desempenho: 16 hábitos × 3 anos em menos de 200 ms.
- [ ] **Step 6:** Testes passam. Commit `feat: XP, ofensiva com pausa, proteções e hábitos semanais`.

### Task 4: Banco e operações

**Files:** Create `src/dados/{banco,operacoes}.ts`, `src/estado/{usarHoje,usarJogo}.ts`; Modify `src/tipos.ts`; Test `src/dados/operacoes.test.ts`

**Interfaces:**
- Produces, em `tipos.ts`: `Timer`, `EntradaDiario {dia,texto}`, `BemEstar {dia,humor?,energia?,qualidadeSono?}`, `Livro {id,titulo,autor?,paginas,paginaAtual,estado:'quero'|'lendo'|'lido',habitoId?}`, `ItemPlano {id,dia,texto,habitoId?,feito}`, `Revisao {semana,funcionou,travou,ajustar}`, `Conquista {id,dia}`, `PlanoVolta {dia,habitoIds}`, `Lembrete {id,texto,hora,diasSemana:number[]}`, `Foco {id,dia,minutos}`, `Config {chave,valor}`
- Produces, em `banco.ts`: `db`, Dexie de nome `my-best-self`, versão 1, com as tabelas da seção 4 da spec.
- Produces, em `operacoes.ts`:
```ts
type Desfazer = () => Promise<void>
alternarCheck(habitoId,dia):Promise<Desfazer>
registrarNivel(habitoId,dia,'minima'|'completa'):Promise<Desfazer|null>   // null se já alcançado
somar(habitoId,dia,valor,origem?):Promise<Desfazer>
registrarSono(habitoId,dia,dormiu,acordou):Promise<Desfazer>              // substitui o do dia
criarHabito(dados,hoje), editarHabito(id,mudancas,hoje), mudarEstado(id,estado,hoje), reordenar(ids)
lerBase():Promise<Base>
usarHoje():Dia            // reavalia em visibilitychange, pageshow e na virada do dia
usarJogo():{base:Base; jogo:Jogo}|undefined
```

- [ ] **Step 1: Testes que falham** (com `fake-indexeddb/auto`)
  - `Promise.all` de dois `alternarCheck` termina com no máximo 1 registro; dois `registrarNivel('completa')` simultâneos somam exatamente a meta.
  - Valor 8 de meta 20: "completa" grava 12; mínima 5 já alcançada devolve `null`; desfazer volta a 8.
  - "Completa" em um hábito que inclui outro considera o que já veio do incluído.
  - `editarHabito` duas vezes no mesmo dia mantém uma versão só com `desde` hoje; no dia seguinte cria outra e preserva a anterior.
  - Mudar tipo ou unidade com registros existentes lança `Error('Arquive este hábito e crie outro para mudar o tipo.')`.
  - `incluidoEm` recusa ciclo, segundo nível e unidade diferente.
  - `somar` recusa zero, negativo, `NaN` e dia anterior a `criadoEm`.
- [ ] **Step 2:** Rodar `npx vitest run src/dados`. Esperado: FAIL.
- [ ] **Step 3:** Implementar, cada operação em uma transação `rw`. IDs com `crypto.randomUUID()`.
- [ ] **Step 4:** Testes passam. Commit `feat: banco local e operações de registro`.

### Task 5: Importação e backup (dados)

**Files:** Create `src/dados/{importarHabitos,backup,compartilhar}.ts`; Test um por arquivo

**Interfaces:**
- Produces:
```ts
lerArquivoHabitos(texto:string, existentes:Habito[]):{ok:true; novos:HabitoImportado[]; repetidos:string[]; possiveisInclusoes:[number,number][]}|{ok:false; erro:string}
gravarHabitos(novos:HabitoImportado[], inclusoes:[number,number][], hoje:Dia):Promise<void>   // [parte, total], índices em novos
interface Backup { app:'my-best-self'; esquema:1; exportadoEm:string; dados:Record<string,unknown[]> }
montarBackup(agora:Date):Promise<string>
validarBackup(texto:string):{ok:true; backup:Backup; resumo:{habitos:number; registros:number; de?:Dia; ate?:Dia}}|{ok:false; erro:string}
restaurarBackup(b:Backup):Promise<void>
compartilharArquivo(nome:string, conteudo:string, mime:string):Promise<'compartilhado'|'baixado'|'cancelado'|'falhou'>
```
- Formato de entrada dos hábitos: `{versao:1, habitos:[{nome, situacao, tipo, periodo, frequencia, meta, metaMinima, unidade?, vezesPorSemana?}]}`. Sono vem em horas e é gravado em minutos.

- [ ] **Step 1: Testes que falham**
  - Hábitos: sono 7 vira 420; nome repetido ignorando maiúsculas e acentos vai para `repetidos`; importar não muda registros; dois `quantidade` de mesma unidade aparecem em `possiveisInclusoes`, o de menor meta como parte; `metaMinima > meta`, tipo desconhecido e semanal sem `vezesPorSemana` dão erro que cita o hábito.
  - Ida e volta: banco cheio, exportar, limpar, restaurar, exportar: `dados` idênticos em todas as tabelas, exceto `copiaSeguranca`, que não é exportada.
  - Recusados sem alterar o banco: texto que não é JSON, outro `app`, `esquema: 2` ("Este backup foi feito por uma versão mais nova do app."), registro sem hábito, data `2026-02-30`, valor negativo, tabela ausente.
  - Falha no meio da restauração mantém o banco antigo; restauração com sucesso deixa uma `copiaSeguranca` do estado anterior.
  - Compartilhar: `AbortError` dá `'cancelado'`; `canShare` falso leva a baixar.
- [ ] **Step 2:** Rodar `npx vitest run src/dados`. Esperado: FAIL.
- [ ] **Step 3:** Implementar, com validadores próprios por tabela e troca em uma transação única. O backup é montado antes do toque em "Compartilhar", porque o iOS exige que `navigator.share` venha direto do toque.
- [ ] **Step 4:** Testes passam. Commit `feat: importação de hábitos e backup com validação`.

### Task 6: Tela Hoje

**Files:** Create `src/telas/hoje/{TelaHoje,GrupoPeriodo,CartaoHabito,FolhaSono,RegistrarManha,DiaDaVolta,BoasVindas,EditarDia}.tsx`, `src/telas/hoje/valor.ts`; Test `src/telas/hoje/{TelaHoje.test.tsx,valor.test.ts}`

**Interfaces:**
- Consumes: Tarefas 1, 3 e 4.
- Produces: `lerValor(texto:string):number|null`; `periodoAtual(hora:number):Periodo` (menor que 12 manhã, menor que 18 tarde, depois noite); `somasRapidas(tipo:Tipo,unidade:string|undefined,meta:number):number[]` (ml: 200 e 500; min: 5 e 15; outros: 1 e 5, sem valores acima da meta); `EditarDia(p:{dia:Dia})`, reutilizado no Histórico.

- [ ] **Step 1: Testes que falham**
```ts
expect(lerValor('7,5')).toBe(7.5); expect(lerValor(' 10 ')).toBe(10)
for (const t of ['', 'abc', '0', '-3', '1,2,3']) expect(lerValor(t)).toBeNull()
```
  Tela:
  - Um toque em "Regar as plantas" conclui; outro desfaz.
  - "Alongar" exige dois toques: abrir e "Completa". O aviso traz "Desfazer", que funciona.
  - Às 14h só Tarde está aberta. Sono aparece em Manhã, mesmo com período noite.
  - "Registrar a manhã" abre sem nada marcado e grava só o escolhido.
  - Falha ontem: aparecem "Hoje bastam 3" e 3 cartões; trocar um sugere outro; após o terceiro, aparece a comemoração; "ver todos os hábitos" mostra a lista.
  - Três dias sem registro: tela cheia de boas-vindas antes do plano.
  - Meta de ontem não batida: "Completar ontem" abre `EditarDia` de ontem.
  - Com relógio falso em 23:59, avançar para 00:01 e disparar `visibilitychange`: um toque grava no dia novo.
  - Gravação que falha mostra "Não consegui salvar. Tente de novo." e não comemora.
- [ ] **Step 2:** Rodar `npx vitest run src/telas/hoje`. Esperado: FAIL.
- [ ] **Step 3:** Implementar conforme `design/1._hoje`, `2._hoje_h_bito_aberto` e `3._hoje_dia_da_volta`. O topo mostra ofensiva (ou "Ofensiva de N em pausa") e proteções. A troca de sugestão grava em `planosVolta`. A sugestão de ajuste da Tarefa 3 aparece como cartão com "Ajustar", "Pausar" e "Manter"; "Manter" grava em `config` por 28 dias. O botão de timer entra na Tarefa 11.
- [ ] **Step 4:** Testes passam. Capturas em claro e escuro, comparadas às telas do Stitch.
- [ ] **Step 5:** Commit `feat: tela Hoje com registro rápido e dia de volta`.

### Task 7: Primeira abertura e backup na tela

**Files:** Create `src/telas/abertura/{Instalar,Comecar,PreviaHabitos}.tsx`, `src/telas/ajustes/{TelaAjustes,SecaoBackup}.tsx`; Test `src/telas/abertura/abertura.test.tsx`, `src/telas/ajustes/SecaoBackup.test.tsx`

**Interfaces:**
- Consumes: Tarefa 5. Produces: `modoInstalado():boolean` (`navigator.standalone` ou `display-mode: standalone`); `TelaAjustes` com seções que a Tarefa 9 completa.

- [ ] **Step 1: Testes que falham**
  - iPhone fora do modo instalado vê os passos de instalação, com "Abrir como App da Web", e nenhum seletor de arquivo. "Usar mesmo assim" avisa que os dados do Safari são separados.
  - Instalado e vazio: três opções, "Importar meus hábitos", "Restaurar um backup" e "Criar do zero". `persist()` é chamado uma vez.
  - A prévia pergunta "Copo da manhã faz parte de Total de chá?" e grava a ligação só se a resposta for sim.
  - Restaurar mostra os números atuais e os do arquivo e só troca após "Substituir tudo".
  - `'cancelado'` e `'falhou'` não mudam "último backup"; `'baixado'` pergunta "Conseguiu salvar?" antes de mudar.
  - Último backup há 7 dias mostra o aviso em Hoje; dispensar o esconde por 1 dia. Sem backup, conta a partir do primeiro uso.
- [ ] **Step 2:** Rodar os testes. Esperado: FAIL.
- [ ] **Step 3:** Implementar. A tela informa que o arquivo não é criptografado e inclui o diário. Último recurso: texto do backup com "Copiar".
- [ ] **Step 4:** Testes passam. Commit `feat: primeira abertura, importação e backup`.

### Task 8: PWA e primeira publicação

**Files:** Create `public/logo.png` (cópia de `design/logo.png`), `pwa-assets.config.ts`, `src/ui/AvisoAtualizacao.tsx`, `.github/workflows/publicar.yml`, `README.md`; Modify `vite.config.ts`, `index.html`

- [ ] **Step 1:** Configurar `VitePWA`: `registerType: 'prompt'`, nome "My best self", `lang: 'pt-BR'`, `display: 'standalone'`, `start_url` e `scope` `/my-best-self/`, cores `#FFF9F0`, precache de `js,css,html,svg,png,woff2`. Gerar ícones 180, 192, 512 e maskable a partir da logo, sem transparência e com margem segura no maskable. `AvisoAtualizacao` usa `useRegisterSW` e só recarrega no toque.
- [ ] **Step 2:** Workflow em push para `main`: `npm ci`, `npm test`, `npm run build`, publicação no Pages com permissões mínimas (`contents: read`, `pages: write`, `id-token: write`).
- [ ] **Step 3: Verificar offline.** `npm run build && npm run preview`; no Playwright, abrir, esperar o service worker, ficar offline, recarregar. Esperado: a tela Hoje aparece e um registro feito offline continua lá após recarregar.
- [ ] **Step 4: Verificar privacidade.** `git ls-files` não lista `habitos.json`, `CLAUDE.md` nem `design/`. Comparar os nomes de `habitos.json` com os arquivos versionados e o histórico, imprimindo só a contagem. Esperado: 0.
- [ ] **Step 5:** Commit `feat: PWA offline e publicação automática`.
- [ ] **Step 6: Pedir autorização ao usuário** para criar o repositório público `my-best-self` e publicar. Só depois: `gh repo create my-best-self --public --source . --push`, ativar o Pages por Actions e conferir que o endereço responde 200.
- [ ] **Step 7: Teste no iPhone, feito pelo usuário:** instalar; importar hábitos; fechar e reabrir; modo avião; compartilhar um backup em Arquivos e restaurá-lo. Corrigir o que falhar antes de seguir.

### Task 9: Hábitos, lembretes e ajustes

**Files:** Create `src/telas/ajustes/{ListaHabitos,FormHabito,SecaoLembretes,SecaoAparencia}.tsx`, `src/regras/ics.ts`; Modify `TelaAjustes.tsx`; Test `src/regras/ics.test.ts`, `src/telas/ajustes/FormHabito.test.tsx`

**Interfaces:** Produces `gerarIcs(lembretes:Lembrete[], hoje:Dia, agora:Date):string`

- [ ] **Step 1: Testes que falham**
  - `.ics`: linhas terminam em `\r\n`; `DTSTART:20261228T080000` sem `Z`; `RRULE:FREQ=WEEKLY;BYDAY=MO,WE`; `VALARM` com `TRIGGER:PT0M`; a primeira ocorrência cai em um dia escolhido; o texto `Chá, água; "luz" 🌱` sai com vírgula e ponto e vírgula escapados; nenhuma linha passa de 75 bytes nem corta um caractere; o `UID` é estável.
  - Formulário: mínima maior que a meta não salva e explica; tipo e unidade ficam bloqueados quando há registros; semanal pede de 1 a 7 vezes; arquivar pede confirmação e diz que o histórico fica guardado.
- [ ] **Step 2:** Rodar os testes. Esperado: FAIL.
- [ ] **Step 3:** Implementar conforme `design/7._ajustes` e as diferenças da spec. Reordenar com botões "Subir" e "Descer". Percentual da meta de 10% a 100%, em passos de 5. A tela explica que o calendário não sabe o que foi feito e como apagar eventos antigos.
- [ ] **Step 4:** Testes passam. Commit `feat: gerenciar hábitos, lembretes e aparência`.

### Task 10: Trilha, desafios e conquistas

**Files:** Create `src/regras/{desafios,conquistas,trilha}.ts`, `src/telas/trilha/TelaTrilha.tsx`, `src/ui/Comemoracao.tsx`; Modify `src/estado/usarJogo.ts`; Test um por regra e `Comemoracao.test.tsx`

**Interfaces:**
- Produces:
```ts
gerarDesafios(base:Base, hoje:Dia):{habitoId:string; alvo:number}[]
conquistasNovas(e:{jogo:Jogo; base:Base; hoje:Dia; revisoes:number; minutosFoco:number; livrosLidos:number; ganhas:string[]}):string[]
marcos(jogo:Jogo):{nome:string; passos:{tipo:'meta'|'volta'|'futuro'}[]; estado:'concluido'|'atual'|'futuro'}[]
```
- IDs de conquistas: `primeiro-registro`, `primeira-meta`, `ofensiva-{3,7,14,30,60,100}`, `volta-{1,3,10,25}`, `volta-longa`, `nivel-{5,10,20}`, `dia-completo`, `desafio-{1,10}`, `revisao-{1,4}`, `foco-1000`, `livro-1`.

- [ ] **Step 1: Testes que falham**
  - Desafios: com 2 dias na semana anterior, alvo 3; com 0, alvo 2; com 7, alvo 7; semanal com meta 3 e 2 sessões, alvo 3; ignora hábitos com menos de 7 dias de histórico, completando pelo menor esforço; sem histórico no sábado, alvo 2; o alvo nunca passa dos dias que ainda restam na semana; nunca repete um hábito; reabrir na mesma semana não gera outros.
  - Conquistas: não repete as ganhas; correção não retira; volta após 3 dias sem registro dá `volta-longa`; ofensiva usa o recorde.
  - Trilha: 9 passos dão um marco concluído e um atual com 2 de 7; a falha não reduz passos.
  - Comemoração: com `prefers-reduced-motion` é estática; dura até 1 s; várias ao mesmo tempo viram uma só, com lista; fica em uma região `aria-live="polite"`.
- [ ] **Step 2:** Rodar os testes. Esperado: FAIL.
- [ ] **Step 3:** Implementar conforme `design/4._trilha` e as diferenças da spec. O marco atual fica aberto, com 7 pedras. Dez nomes de marcos ligados à natureza, com número romano ao repetir. A gravação de desafios e conquistas é idempotente e fica em um efeito de `usarJogo`.
- [ ] **Step 4:** Testes passam. Commit `feat: trilha, desafios, conquistas e comemorações`.

### Task 11: Ferramentas

**Files:** Create `src/telas/ferramentas/{TelaFerramentas,Foco,Diario,BemEstar,Leituras,Semana}.tsx`, `src/regras/foco.ts`; Modify `CartaoHabito.tsx`, `TelaHoje.tsx`, `operacoes.ts`; Test `src/regras/foco.test.ts`, `src/telas/ferramentas/ferramentas.test.tsx`

**Interfaces:**
- Produces: `interface Timer {id:'atual'; habitoId?:string; inicio:number; pausadoEm?:number; pausasMs:number; alvoMin?:number}`; `decorridoMs(t:Timer,agora:number):number`; `precisaConfirmar(t:Timer,agora:number):boolean` (mais de 4 h); `iniciarTimer`, `pausarTimer`, `retomarTimer`, `concluirTimer(agora,minutosConfirmados?)`, `avancarLeitura(livroId,pagina,somarNoHabito,dia)`.
- Foco livre é gravado na tabela `focos`, criada na Tarefa 4.

- [ ] **Step 1: Testes que falham**
  - Timer: começar, "fechar" por 25 min e reabrir dá 25 min; pausas são descontadas; começou 23:50 e terminou 00:20, grava 30 min no dia do início; com 9 h, `concluirTimer` sem minutos confirmados recusa e a tela pergunta "Quantos minutos foram de verdade?"; menos de 1 min não grava; relógio atrasado nunca dá negativo; concluir duas vezes grava uma.
  - Diário: o texto é salvo ao digitar (500 ms), ao sair da tela e em `visibilitychange`.
  - Leituras: ir da página 10 para a 25 com a opção marcada soma 15 ao hábito em páginas; voltar páginas não soma; chegar ao fim oferece "Marcar como lido".
  - Semana: hábito planejado para hoje aparece na linha "Planejado para hoje" e não dá XP.
- [ ] **Step 2:** Rodar os testes. Esperado: FAIL.
- [ ] **Step 3:** Implementar conforme `design/6._ferramentas`. O botão de timer do cartão mostra os minutos que faltam. A tela de foco avisa: "Com a tela bloqueada, o tempo continua contando, mas não toca alarme."
- [ ] **Step 4:** Testes passam. Commit `feat: foco, diário, bem-estar, leituras e semana`.

### Task 12: Histórico

**Files:** Create `src/telas/historico/{TelaHistorico,Calendario,Graficos}.tsx`, `src/regras/series.ts`; Test `src/regras/series.test.ts`, `src/telas/historico/Calendario.test.tsx`

**Interfaces:** Produces `xpPorSemana(jogo):{semana:Dia; xp:number}[]`, `serieBemEstar(base,bemEstar,de,ate):{dia:Dia; sonoMin?:number; humor?:number; energia?:number}[]`

- [ ] **Step 1: Testes que falham:** dezembro de 2026 começa em uma terça, com a segunda como primeira coluna; cada estado tem nome acessível ("8 de dezembro, protegido") e forma própria; tocar em um dia passado abre `EditarDia`; dias futuros e anteriores ao primeiro uso ficam desativados; dias sem dados viram lacuna, não zero; a semana sem XP entre duas com XP aparece com 0.
- [ ] **Step 2:** Rodar os testes. Esperado: FAIL.
- [ ] **Step 3:** Ler a skill `dataviz` e implementar conforme `design/5._hist_rico`. Recharts carregado com `lazy`. Períodos: 4 semanas, 12 semanas, tudo. Cada gráfico tem um resumo em texto.
- [ ] **Step 4:** Testes passam. Commit `feat: histórico com calendário e gráficos`.

### Task 13: Revisão semanal e resumo

**Files:** Create `src/regras/resumo.ts`, `src/telas/ferramentas/Revisao.tsx`; Test `src/regras/resumo.test.ts`, `src/telas/ferramentas/Revisao.test.tsx`

**Interfaces:** Produces `gerarResumo(e:{base:Base; jogo:Jogo; semana:Dia; hoje:Dia; revisao?:Revisao; bemEstar:BemEstar[]; diario?:EntradaDiario[]}):string`

- [ ] **Step 1: Testes que falham:** o Markdown de uma semana fictícia é igual a um texto esperado completo, com constância por hábito, XP, ofensiva, médias, respostas e diferença para a semana anterior; sem semana anterior escreve "Primeira semana registrada"; médias sem dados aparecem como "sem registro", nunca `NaN`; o diário não aparece sem a opção, que sempre começa desmarcada; se `clipboard.writeText` falhar, o texto aparece selecionável; a semana atual só abre a partir de domingo, e as passadas estão sempre disponíveis.
- [ ] **Step 2:** Rodar os testes. Esperado: FAIL.
- [ ] **Step 3:** Implementar. O texto é gerado antes do toque, porque o iOS exige a cópia direto do toque.
- [ ] **Step 4:** Testes passam. Commit `feat: revisão semanal e resumo para copiar`.

### Task 14: Verificação final e guia

**Files:** Modify `README.md` e o que a verificação apontar

- [ ] **Step 1:** Percorrer a spec seção por seção e apontar onde cada item está no código. Corrigir faltas.
- [ ] **Step 2:** No Playwright, em 390×844 e 320×568, claro e escuro, percorrer: importar 16 hábitos fictícios, registrar, falhar, voltar, usar o timer, fazer a revisão, exportar e restaurar. Sem erros no console, sem rolagem horizontal, alvos de 44 px ou mais.
- [ ] **Step 3:** Rodar a verificação `mcp__21st__check` nos arquivos de tela, que não contêm dados pessoais, e aplicar o que for pertinente.
- [ ] **Step 4:** Repetir a verificação de privacidade da Tarefa 8, Step 4. `npm test && npm run build`.
- [ ] **Step 5:** Escrever no README como publicar, instalar no iPhone, fazer backup e atualizar. Commit `docs: guia de publicação e instalação`.
- [ ] **Step 6:** Com autorização, enviar ao GitHub, conferir a publicação e pedir ao usuário o teste final no iPhone: atualização pelo botão, timer com a tela bloqueada, `.ics` no Calendário, copiar o resumo, VoiceOver na tela Hoje.
