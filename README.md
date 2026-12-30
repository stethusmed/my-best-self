# My best self

PWA pessoal de hábitos, em português, para iPhone. Funciona offline e guarda tudo só no aparelho: sem servidor, sem conta e sem analytics.

App publicado: https://stethusmed.github.io/my-best-self/

## Instalar no iPhone

1. Deixe o arquivo com a sua lista de hábitos no app **Arquivos** do iPhone (por AirDrop, cabo ou iCloud Drive). Ele nunca entra neste repositório.
2. Abra o endereço acima no **Safari**.
3. Toque em **Compartilhar** (se não aparecer, toque antes em **•••**) e em **Adicionar à Tela de Início**.
4. Deixe **Abrir como App da Web** ligado, se a opção aparecer, e toque em **Adicionar**.
5. Abra pelo ícone novo, e só então toque em **Importar meus hábitos**. O que é registrado no Safari fica separado do app instalado.

## Backup

- Em **Ajustes > Backup > Fazer backup agora**, salve em Arquivos ou no Drive. O app lembra a cada 7 dias.
- **Apagar o ícone do app apaga os dados.** Só o backup os traz de volta.
- O arquivo não é criptografado e inclui o diário.
- Para restaurar, use **Restaurar um backup**. O app mostra o que será trocado, pede confirmação e guarda uma cópia do que havia antes.

## Lembretes

O app não envia notificações. Em **Ajustes > Lembretes**, gere o arquivo `.ics` e abra no Calendário. Para mudar os horários, apague os eventos antigos antes de adicionar os novos.

## Widget (Scriptable)

1. Instale o **Scriptable** pela App Store (grátis).
2. No Safari, abra https://stethusmed.github.io/my-best-self/MyBestSelf.js, segure sobre o texto, toque em **Selecionar Tudo** e em **Copiar**.
3. No Scriptable, toque em **+**, cole e dê ao script o nome exato `MyBestSelf`.
4. No My best self, em **Hoje**, toque em **Atualizar widget** e aceite abrir o Scriptable. A prévia do widget aparece.
5. Na Tela de Início, adicione o widget **médio** do Scriptable. Segure sobre ele, toque em **Editar Widget** e, em **Script**, escolha `MyBestSelf`.

O widget só sabe o que o último toque em **Atualizar widget** enviou, e o iOS decide quando redesenhá-lo. Em outro dia, ele volta ao estado de espera e só mantém a ofensiva se a última atualização foi ontem, com a meta batida.

O script fica em `public/MyBestSelf.js`. Para mudar o broto, edite os SVGs de `widget/` e rode `node scripts/widget.mjs`, que exporta os PNGs e os embute no script (se pedir o navegador, rode antes `npx playwright install chromium --only-shell`).

## Publicar

O repositório precisa ser público para usar o GitHub Pages gratuito.

1. Em **Settings > Pages**, a origem deve ser **GitHub Actions** (só na primeira vez).
2. Envie para `main`. A Action roda os testes, faz o build e publica.
3. No iPhone, com internet, abra o app. Quando houver versão nova, aparece um botão para atualizar. Os dados continuam no aparelho.

`habitos.json`, `CLAUDE.md`, `design/`, backups e arquivos `.ics` ficam fora do git.

## Desenvolvimento

```bash
npm install
npm run dev      # desenvolvimento
npm test         # testes
npm run build    # tipos e build
npm run preview  # serve o build
```

`scripts/icones.mjs` regenera os ícones da interface (Material Symbols, Apache 2.0).
