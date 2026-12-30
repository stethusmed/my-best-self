# Perfil, avatar, medalhas e conquistas

Aprovado em 30/12/2026. Complementa o [design do app](2026-12-27-app-habitos-design.md), que continua valendo.

## Objetivo
Um lugar para a pessoa se reconhecer no app e ver o que já cultivou, só com números dos próprios registros. Sem amigos, seguidores, servidor ou número fictício.

## Abordagens
- **Escolhida: guardar avatar, nome e vínculos em `config`.** A tabela já existe e já entra no backup, então o banco não muda.
- Tabela nova: exigiria migração sem ganho, pois há um só perfil.
- Avatar pronto em imagem: não permitiria combinar peças nem mudar cores.

## Telas
- **Perfil** (`#perfil`): abre pelo avatar no topo de Hoje, no lugar do botão de tema. Nome opcional. Visão geral, recordes, medalhas do semestre e quatro conquistas.
- **Editor** (`#perfil/avatar`): prévia fixa, uma categoria por aba. "Pronto" salva; o X descarta e confirma se algo mudou.
- **Medalhas** (`#perfil/medalhas`): os 12 meses, com troca de ano.
- **Conquistas** (`#perfil/conquistas`): lista única. A Trilha fica com um link.

## Regras
- **Hábitos concluídos:** cada hábito, em cada dia, na versão mínima ou acima.
- **Melhor semana:** maior constância dos hábitos diários entre semanas inteiras já encerradas. Empate: mais hábitos.
- **Melhor dia:** mais hábitos cumpridos. Empate: mais XP.
- **Medalha do mês:** 20 dias com meta batida ou volta cumprida.
- **Estágio:** Semente (1), Broto (4), Muda (8), Árvore jovem (13), Árvore florida (20).
- **Conquistas com níveis:** nove, com três níveis cada. "Primeira Raiz" e "Recomeço" usam os identificadores que já existiam (`ofensiva-7/30/100`, `volta-1/3/10`), então o que foi ganho continua. As demais viram "Outras marcas". Nível ganho não se perde.
- **Vínculos:** Madrugador, Fonte, Leitor e Fôlego contam os dias em que ao menos um dos hábitos escolhidos chegou à mínima. Dois hábitos no mesmo dia contam uma vez. A pessoa escolhe e troca quando quiser; o app não adivinha pelo nome.
- **Hábito incluído em outro:** vale sempre pelo total de que faz parte.

## Avatar
Uma grade de 176 × 176 com pontos fixos para olhos, orelhas, queixo, topo da cabeça e ombros. Toda peça é desenhada nessa grade. A roupa é recortada pelo contorno do corpo; o chapéu recorta o cabelo; a barba deixa uma abertura para a boca. Peça desconhecida em um backup vira a peça padrão.

## Backup
O arquivo passa para o esquema 2 e o app continua aceitando o 1. Um arquivo do esquema 1 não conhecia o perfil, então avatar, nome e vínculos atuais ficam. Um do esquema 2 é restaurado como está.

## Fora do escopo
Compartilhar o avatar como imagem, liberar peças por nível.
