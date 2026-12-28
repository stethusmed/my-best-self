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
