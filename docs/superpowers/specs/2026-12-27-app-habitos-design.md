# App de hábitos: design

Data: 2026-12-27. Estado: aprovado.
Todos os exemplos usam hábitos fictícios. Itens marcados com **[proposta]** foram definidos por quem escreveu o documento e podem ser corrigidos.

## 1. Intenção

Um PWA gamificado, para uma única pessoa, instalado na Tela de Início do iPhone. O problema a resolver não é começar, é **voltar no dia seguinte a uma falha**. Quando houver dúvida entre duas soluções, vence a que facilita a volta.

**Objetivos**
- Registrar um hábito em um toque (`check`) ou dois (os demais).
- Tornar o dia após a falha o mais fácil de todos.
- Cuidar de 16 hábitos, ativos desde o primeiro dia, sem uma lista esmagadora.
- Não perder dados em silêncio.
- Entregar a versão completa, sem reduzir para um MVP.

**Fora do escopo:** servidor, conta, sincronização, push, analytics, APIs externas, Android, vários usuários, integração com o app Saúde.

**O que seria um fracasso, mesmo funcionando:** culpar, punir ou tirar XP; presumir sucesso sem registro; marcar mais do que foi feito; imitar o Duolingo.

## 2. Restrições

- Português do Brasil, fuso America/Recife, só iPhone, uso offline, custo zero.
- Vite, React, TypeScript estrito, Dexie, vite-plugin-pwa, Recharts, Vitest, GitHub Pages por GitHub Actions.
- O Pages gratuito exige repositório público. Nenhum dado pessoal entra no código, nos testes, nos documentos ou nos commits. `habitos.json`, `CLAUDE.md` e `design/` ficam no `.gitignore`.
- Datas são texto `AAAA-MM-DD` no horário local, nunca derivadas de UTC. O dia vira à meia-noite. A semana vai de segunda a domingo.
- Sem requisições externas depois de carregado: fontes locais e CSP que bloqueia outras origens.

## 3. Abordagens consideradas

| Abordagem | Vantagem | Custo |
|---|---|---|
| **A. Calcular tudo a partir dos registros (escolhida)** | Corrigir um dia ajusta tudo; não há totais para corromper | Regras mais cuidadosas, cobertas por testes |
| B. Extrato de pontos | Mostra a origem de cada XP | Correções exigem estornos; pode divergir dos registros |
| C. Totais salvos | Mais simples | Um erro estraga o número sem deixar rastro |

A foi escolhida porque corrigir dias passados é parte do uso normal, e o volume é pequeno (cerca de 6 mil registros por ano).

## 4. Dados

Três camadas: **banco** (Dexie), **regras** (funções puras, sem banco nem relógio próprio: recebem os dados e o dia de hoje) e **telas**.

| Tabela | Conteúdo |
|---|---|
| `habitos` | nome, tipo, unidade, período, ordem, situação, criado em, `incluidoEm` |
| `versoesHabito` | a partir de qual data valem: meta, mínima, frequência, vezes por semana, estado (ativo, pausado, arquivado) |
| `registros` | hábito, data, valor, origem (manual ou timer), criado em; no sono, também hora de dormir e de acordar |
| `timer` | no máximo um: hábito, início, pausas, alvo |
| `focos` | sessões de foco livre: dia e minutos |
| `diario`, `bemEstar` | um por dia; bem-estar tem humor, energia e qualidade do sono, de 1 a 5 |
| `livros` | título, autor, páginas, página atual, estado, hábito ligado |
| `planos` | itens da semana: dia, texto, hábito opcional, feito |
| `revisoes` | semana e três respostas |
| `desafios`, `conquistas` | desafios gerados na semana; conquistas com data |
| `planosVolta` | os 3 hábitos sugeridos em um dia de volta |
| `lembretes` | texto, hora, dias da semana |
| `config` | percentual da meta diária (com data de vigência), tema, último backup, sugestões adiadas |
| `copiaSeguranca` | uma cópia automática, feita antes de cada importação que sobrescreve |

**O que é calculado e o que é gravado**
- Calculado a cada mudança: XP (inclusive o de desafios), nível, meta diária, ofensivas, proteções, dias de volta e passos da trilha.
- Gravado: conquistas ganhas, que ficam mesmo após uma correção, e os alvos dos desafios.
- Corrigir o passado refaz tudo, sem limite de idade: completar um dia antigo pode desfazer uma pausa, e remover um registro pode reduzir XP e passos. Só uma correção reduz esses números, nunca uma falha.
- O primeiro uso é a data da versão de hábito mais antiga. Não se registra um hábito antes da data em que foi criado.

**Regras de dados**
- Mudar meta, frequência ou estado cria uma versão válida **a partir de hoje**. O passado mantém a meta da época. O dia de hoje já usa a versão nova, inclusive ao pausar ou criar um hábito **[proposta]**.
- Tipo e unidade não mudam depois do primeiro registro. Para isso, arquiva-se e cria-se outro. Hábitos não são apagados, só arquivados.
- Cada soma é um registro separado, o que permite desfazer. "Completa" acrescenta só o que falta para a meta; "Mínima", só o que falta para a mínima.
- **Hábito incluído em outro:** dois hábitos da mesma unidade podem ser ligados, por exemplo "Copo da manhã" incluído em "Total de chá". O registro no primeiro é gravado uma vez e conta também no total do segundo. O contrário não acontece. Só um nível, sem ciclos. Cada hábito dá seu próprio XP.
- **Sono:** guarda dormir e acordar. Se a hora de dormir for maior que a de acordar, foi na véspera. Conta no dia em que acordou. Horas iguais são inválidas; acima de 16 horas, pede confirmação. Metas em horas viram minutos por dentro. O cartão de sono aparece sempre na manhã, que é quando se registra **[proposta]**.
- Se uma gravação falhar, o app avisa e não comemora.

## 5. Regras do jogo

### XP e nível
- Por hábito e por dia: meta completa 10; mínima 5; abaixo disso, 0. Quando a mínima é igual à meta, vale 10. Vale também para cada sessão de hábito semanal.
- Desafio cumprido: 20 XP **[proposta]**. Conquistas não dão XP.
- Passar do nível *n* para o seguinte custa `100 + 50 × (n − 1)` XP **[proposta]**. Com uso constante, dá o nível 10 em cerca de um mês e o 20 em cerca de quatro.
- XP nunca cai por falha. Só muda se um registro for corrigido.

### Meta diária
- Conta os hábitos **diários** ativos naquele dia. Necessários = `teto(total × percentual / 100)`, com 70% como padrão. Com 14, são 10. Basta a versão mínima.
- Hábitos semanais ficam fora dessa conta.
- Dia sem nenhum hábito diário ativo é neutro: não soma nem quebra.

### Ofensiva
O cálculo percorre os dias em ordem, do primeiro uso até hoje. Hoje nunca é falha enquanto não acabar. O primeiro dia de uso soma se a meta for batida; se não, é neutro **[proposta]**.

| Situação do dia | Efeito |
|---|---|
| Meta batida | Soma 1 e encerra qualquer pausa |
| Falhou, com proteção | Gasta 1 proteção; a ofensiva fica igual |
| Falhou, sem proteção | Entra em pausa; os 3 dias seguintes são a janela de volta |
| **Dia de volta cumprido** | Encerra a pausa; a ofensiva fica igual, sem somar |
| Fim do terceiro dia da janela sem voltar | A ofensiva recomeça do zero; o recorde fica guardado |

- **Dia de volta:** todo dia cujo dia anterior foi uma falha, com ou sem proteção, e mesmo com a ofensiva em zero. É cumprido com **3 hábitos diários quaisquer** na versão mínima (ou todos, se houver menos de 3). Os 3 sugeridos são ajuda, não obrigação **[proposta]**.
- Um dia de volta cumprido não é falha: não gasta proteção, e o dia seguinte é normal. Se esse dia seguinte falhar, usa-se uma proteção ou abre-se uma nova janela de 3 dias.
- Se a meta for batida em um dia de volta, a meta prevalece: soma 1. O dia continua contando como volta nas conquistas e na trilha.
- Falhas dentro da janela não a reiniciam. Com a ofensiva em zero, uma falha não abre pausa.
- Dias neutros são pulados: não contam na janela nem mudam qual foi o dia anterior.
- Alternar falhas e voltas mantém a ofensiva, mas não a faz crescer. É intencional: voltar é o comportamento que o app quer premiar **[proposta]**.
- Proteção: ganha 1 no dia em que a ofensiva sobe para um múltiplo de 7, no máximo 2. Depois de um recomeço, os múltiplos valem de novo. Durante a pausa, nenhuma é gasta.

Exemplo sem proteções: ofensiva 5, falha (pausa em 5), 3 hábitos no dia seguinte (volta em 5), meta batida (6).

### Plano de volta
- Sugere os 3 hábitos diários com maior constância nos últimos 28 dias, na versão mínima. Empate: menor esforço, depois a ordem da lista. Sem histórico, vêm primeiro os marcados como "retomada" **[proposta]**.
- Não sugere sono, porque não dá para cumpri-lo durante o dia, nem um hábito incluído em outro.
- Cada um pode ser trocado com um toque.
- Após 3 dias completos sem nenhum registro, uma tela cheia de boas-vindas apresenta o mesmo plano. Sem proteções, esse ainda é o último dia para salvar a ofensiva.

### Hábitos semanais
- Aparecem como opcionais. Viram "hoje conta para fechar a semana" quando as sessões que faltam são iguais ou maiores que os dias restantes, incluindo hoje. Se já não couber, o app mostra o que ainda é possível, sem cobrança.
- Conta no máximo uma sessão por dia, e a versão mínima basta.
- Vale para a semana inteira a meta vigente no último dia dela (ou hoje, na semana atual). Ela não é proporcional em semanas parciais.
- Ofensiva em semanas: cada semana cumprida soma 1. Uma semana perdida pausa; cumprir a seguinte continua de onde parou; duas perdidas seguidas recomeçam **[proposta]**. Semana em que o hábito não esteve ativo todos os dias soma se for cumprida e, se não for, é neutra. Semanas neutras são puladas.

### Desafios
- Três por semana, criados na primeira abertura da semana e gravados. Saem dos 3 hábitos com menor constância nos últimos 28 dias, entre os que têm ao menos 7 dias de histórico. O alvo nunca passa dos dias que ainda restam na semana.
- Alvo para um hábito diário: os dias cumpridos na semana anterior mais 1, entre 2 e 7. Para um semanal: as sessões da semana anterior mais 1, até a meta.
- Sem histórico: 3 hábitos diários de menor esforço, em 3 dias, ou nos dias que restam na semana.
- Desafio não cumprido some sem mensagem negativa.

### Conquistas
Primeiro registro; primeira meta diária; ofensivas de 3, 7, 14, 30, 60 e 100; **1, 3, 10 e 25 dias de volta cumpridos**; volta após 3 dias ou mais sem registro; níveis 5, 10 e 20; dia com todos os diários; 1 e 10 desafios; 1 e 4 revisões; 1.000 minutos de foco; primeiro livro lido. Uma vez ganhas, não são retiradas.

### Sugestão de ajuste
Se um hábito ficar abaixo de 40% em cada uma das 2 últimas semanas completas, com o hábito ativo todos os dias, o app sugere reduzir a meta. Quando a meta já é "feito ou não", sugere torná-lo semanal ou pausar. Opções: ajustar, pausar, manter. "Manter" adia a sugestão por 4 semanas. Nada muda sozinho.

## 6. Telas

Navegação inferior: Hoje, Trilha, Histórico, Ferramentas, Ajustes.

### Hoje
```
┌─────────────────────────────┐
│ (mascote) Ofensiva 12  Nv 4 │
│ ██████░░░░ 6 de 10 na meta  │
├─────────────────────────────┤
│ Manhã                4 de 4 │
│ ▼ Tarde              1 de 3 │
│  ● Regar as plantas         │
│  ○ Desenhar  3 de 5 esboços │
│    [Mínima][Completa][+1]   │
│ Noite                0 de 3 │
│ Dia todo             1 de 4 │
│ Nesta semana   Nadar 1 de 3 │
└─────────────────────────────┘
```
- Só o período atual começa aberto: manhã até 12h, tarde até 18h, depois noite **[proposta]**. "Dia todo" fica recolhido, com contagem. Os hábitos cumpridos encolhem.
- `check`: um toque conclui, outro desfaz. Quantidade e duração: um toque abre os botões na própria linha, o segundo registra. Toda ação mostra "Desfazer". Há também um campo para valor exato.
- **Registrar a manhã:** uma folha lista os hábitos da manhã e o sono, para registrar tudo de uma vez, depois. Nada vem marcado.
- **Ontem:** enquanto a meta de ontem não estiver batida, um aviso discreto permite completar os registros. Qualquer dia passado também pode ser corrigido pelo Histórico.
- **Dia de volta:** mostra só os 3 sugeridos e "ver todos os hábitos". Depois do terceiro, comemora a volta e oferece continuar.
- Itens planejados para hoje aparecem em uma linha recolhida.

### Trilha
- Cada dia com meta batida **ou dia de volta cumprido** avança um passo. A trilha nunca anda para trás e não depende da ofensiva **[proposta]**.
- A cada 7 passos, um marco. Os dias de volta têm uma pedra especial.
- Mostra também nível, desafios da semana, conquistas, proteções e recorde.

### Histórico
- Calendário do mês, com estados: meta batida, dia de volta, protegido, parcial, sem registro. Os estados usam forma além de cor. Tocar em um dia abre a edição.
- Gráficos de 4 semanas, 12 semanas ou tudo: constância por hábito, XP por semana, padrão por dia da semana, sono, humor e energia.
- Constância = dias cumpridos na versão mínima ÷ dias em que o hábito estava ativo. No semanal = sessões ÷ meta, até 100%.

### Ferramentas
- **Foco:** um timer por vez, calculado pelo horário de início e salvo no banco. Continua certo com a tela bloqueada ou o app fechado, mas não toca alarme nessa situação, e a tela avisa isso. Conta no dia em que começou. Acima de 4 horas, pede para confirmar os minutos. Pode ser livre, sem hábito.
- **Diário:** um texto por dia, com salvamento automático.
- **Bem-estar:** três escalas de 1 a 5.
- **Leituras:** quero ler, lendo, lido. Ao avançar páginas, pode somá-las a um hábito medido em páginas.
- **Semana:** tarefas e hábitos por dia. Não dá XP.
- **Revisão:** o que funcionou, o que travou, o que vou ajustar. Disponível a partir de domingo e para semanas passadas.

**Copiar resumo:** Markdown com constância por hábito, XP, ofensiva, médias de sono, humor e energia, respostas e comparação com a semana anterior. O diário só entra se a opção for marcada, e ela sempre começa desmarcada. Se a cópia falhar, o texto aparece para seleção manual.

### Ajustes
Criar, editar, reordenar, pausar e arquivar hábitos; percentual da meta; backup; lembretes; tema claro, escuro ou automático.

### Primeira abertura
1. No iPhone, fora do modo instalado: explicar a instalação, incluindo a opção "Abrir como App da Web" ligada, antes de permitir registros. Há uma saída discreta, "usar mesmo assim", com aviso.
2. Instalado: pedir `navigator.storage.persist()` e oferecer importar a lista de hábitos, restaurar um backup ou criar do zero.
3. Ao importar a lista: validar, mostrar uma prévia, avisar sobre nomes repetidos (que não são duplicados) e perguntar se algum hábito faz parte de outro da mesma unidade. Todos entram ativos.

## 7. Backup, lembretes e atualização

- **Exportar:** JSON com versão do esquema e todas as tabelas, exceto a cópia de segurança. Usa a folha de compartilhamento; se o iPhone não aceitar o tipo de arquivo, tenta baixar; por último, copia o texto. Só atualiza "último backup" quando o compartilhamento termina ou a pessoa confirma que salvou. O app avisa que o arquivo não é criptografado e inclui o diário.
- **Importar:** valida estrutura, tipos, datas e ligações; recusa versões mais novas e migra as antigas; compara o que existe com o que vai entrar; pede confirmação; guarda a cópia automática; troca tudo em uma única transação.
- **Aviso** após 7 dias sem backup, dispensável por 1 dia.
- **Lembretes:** arquivo `.ics` com horário local, repetição e alarme. O app explica que o calendário não sabe se o hábito foi feito e que, para mudar horários, é preciso apagar os eventos antigos.
- **Atualização:** quando há versão nova, o app mostra um botão. Nunca recarrega sozinho.

## 8. Identidade visual

- O app se chama **My best self**; "Vagalume", nas telas do Stitch, era só um nome provisório. A logo é do usuário e gera os ícones do app. O mascote é **Lumi**, um vagalume. Telas e tokens vieram do Stitch e ficam em `design/`, fora do git. Valem para cor, tipografia, forma e disposição; as regras deste documento prevalecem.
- Diferenças em relação às telas do Stitch:
  - Trilha: os cartões do caminho são marcos de 7 passos, não níveis. O nível aparece no topo.
  - Desafios: 20 XP cada, com os alvos da seção 5.
  - Calendário: começa na segunda e usa os cinco estados da seção 6.
  - Backup: não se chama "automático", porque não é.
  - Lembretes: uma lista e "Gerar arquivo", sem chaves de ligar, que sugeririam push.
  - Aparência: ganha a opção "Automático".
  - Ícone de cada hábito: definido pelo tipo.
- Fontes: Hubot Sans, Commissioner e Reddit Mono, servidas pelo próprio app.
- O mascote é redesenhado em SVG no código, com estados: neutro, feliz, comemorando, descansando (pausa) e acolhendo (volta). Nunca triste ou decepcionado.
- Alvos de toque de 44 px ou mais, áreas seguras, claro e escuro, contraste AA, VoiceOver com rótulos. Animações de até 1 segundo, trocadas por estado estático com `prefers-reduced-motion`.

## 9. Riscos

| Risco | Resposta |
|---|---|
| Apagar o ícone apaga os dados; não há backup automático em segundo plano | Aviso semanal, exportação em dois toques, explicação na instalação |
| Compartilhar `.json` ou `.ics` pode falhar no app instalado | Caminhos alternativos e teste no iPhone logo após a primeira publicação |
| Todos os hábitos no primeiro dia aumentam a chance de falha cedo | Plano de volta já no dia seguinte à primeira falha e sugestão de ajuste |
| Outros sites Pages da mesma conta dividem a origem no navegador | Nome próprio para o banco; o aviso de instalação reduz o uso no Safari |
| Relógio do aparelho alterado | Registros com data futura são ignorados nos cálculos |

## 10. Verificação

- Vitest, com dados fictícios: XP, níveis, meta diária, ofensiva, pausa, janela de volta, proteções, virada de dia, semana, mês e ano, versões de metas, hábito incluído, sono após a meia-noite, desafios, resumo, `.ics`, importação e exportação de ida e volta, arquivos inválidos.
- Testes e build passam antes de cada commit de etapa e antes de publicar.
- Publicação cedo, com telas básicas, para testar no iPhone: instalação, uso offline, persistência, compartilhamento, timer com tela bloqueada.

## 11. A critério de quem constrói

Organização dos arquivos, componentes, textos curtos, valores dos botões de soma, nomes dos marcos e detalhes das animações, desde que respeitem as seções acima.
