# Pomodoro RPG · Farol da Vigília — v1.1.0

[![CI](https://github.com/allyxzs/pomodoro-rpg/actions/workflows/ci.yml/badge.svg)](https://github.com/allyxzs/pomodoro-rpg/actions)
[![Node 20 | 22](https://img.shields.io/badge/node-20%20%7C%2022-blue.svg)](https://nodejs.org/)
[![Version 1.1.0](https://img.shields.io/badge/version-1.1.0-brightgreen.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Você é o guardião de um farol. A primeira adversária é uma mariposa gigante que vive de distrações. Escolha uma tarefa, acenda o relógio e use seus minutos de concentração para atacar.

> **v1.1.0 é um super update medido** (o repositório estava parado desde 2026-11-23). O que mudou de verdade — tudo verificado rodando o código, nada afirmado sem medir — está no [CHANGELOG.md](CHANGELOG.md). Resumo: **recarregar ou fechar a aba durante o foco não custa mais −10 HP** (na 1.0.0 custava, com a mensagem enganosa "Você saiu da aba."); o build sem `npm install` agora avisa em vez de quebrar com stack cru; e há testes de verdade, lint e CI.

![Demonstração](assets/demo.gif)

## Exemplo medido

Foco de 15 minutos concluído no Chromium headless em 2026-12-10
(`npm run dev`, `http://127.0.0.1:4173`):

| | Antes | Depois |
| --- | --- | --- |
| XP | 0 | **15** (+15) |
| Vida do chefe (Mariposa da Distração) | 75 / 75 | **60 / 75** (15 de dano) |
| Ciclos | 0 | **1** |
| Fase | Em foco | Descanso disponível (5:00) |

Diário: "Foco concluído. +15 XP. 15 de dano em Mariposa da Distração."

Derrotar o chefe (chefe com 10 HP + foco de 15 min, 95 XP): **+55 XP**
(15 + 40 de bônus), nível 2 ("Vigia"), próximo chefe Arraia do Depois
com 100 HP. Os testes em `tests/` reproduzem esses números com `npm test`.

## Rodar no Kali Linux

Requisitos: Node.js 18 ou superior e npm. Com o ZIP extraído, abra um terminal dentro da pasta que contém `package.json`:

```bash
npm install
npm run dev
```

Abra **http://127.0.0.1:4173** em um navegador moderno. O primeiro comando precisa de internet para obter as dependências (React 18.3.1). Depois da instalação, o jogo roda localmente, inclusive sem conexão — o React está vendado em `vendor/`. Para encerrar o servidor, pressione Ctrl+C. Ao editar o código, reinicie o comando e atualize a página.

Para gerar a versão estática, execute `npm run build` após instalar as dependências. A pasta `dist/` contém o jogo, as bibliotecas React e React DOM, as licenças correspondentes e a `LICENSE` do projeto. Sirva essa pasta por HTTP em localhost ou por HTTPS. Para publicar no GitHub Pages, sirva a raiz do repositório (Deploy from branch): o `index.html` usa caminhos relativos e o React vendado já está no repositório.

## Sua primeira vigília

1. Escreva uma missão curta, como “revisar as duas primeiras páginas”.
2. Escolha 15, 25 ou 50 minutos e clique em **Iniciar foco**.
3. Mantenha o jogo visível. Você pode trabalhar em outra janela com o farol visível lado a lado. A regra usa o evento de visibilidade do navegador: trocar de aba ou minimizar costuma ocultar a página; apenas perder o foco do teclado não causa dano.
4. Ao concluir, veja o ataque no diário e escolha se quer iniciar o descanso ou seguir para outra missão.

| Evento | Efeito |
| --- | --- |
| Completar um foco | +1 XP por minuto programado. Dano igual aos minutos, mais 5 por nível acima do primeiro. |
| Acumular 100 XP | Sobe um nível. A patente evolui até Mestre do farol. |
| Derrotar o chefe | +40 XP extras e início do próximo encontro. Três criaturas se alternam com vida crescente, até 300 HP. |
| Pausar ou ocultar a aba por mais de ~2 s durante o foco | −10 HP e pausa imediata. Retome do tempo restante. Uma pausa já ativa não cobra de novo. |
| Recarregar ou fechar a aba durante o foco | Não cobra HP. O prazo salvo é reconciliado na volta; se o fim já passou, o foco conclui. |
| Chegar a zero HP | O ciclo atual é interrompido. Reacender restaura sua vida e conserva o XP e o progresso da batalha. |
| Completar um descanso | Recupera até 15 HP, com limite de 100. O descanso dura 5 minutos, ou 15 após cada quarto foco. Pular não cura. |

## Salvamento e relógio

Missão, tempo, progresso e os seis registros mais recentes ficam no `localStorage` deste navegador. Use o mesmo perfil e endereço para continuar. Limpar os dados do site apaga o progresso. Apenas uma aba por origem pode assumir o jogo, usando a Web Locks API. Para trocar de aba de jogo, feche a anterior e recarregue a nova.

O relógio compara o horário atual com o fim previsto do ciclo, para evitar acúmulo de atraso entre atualizações da tela. Se o sistema encerrar o navegador sem emitir um evento de saída, o jogo reconcilia o prazo salvo no próximo acesso. A animação respeita a preferência de movimento reduzido do sistema.

## Estrutura

- `src/game.js` — regras do relógio, combate e progressão.
- `src/app.js` — interface React, visibilidade da página, exclusão mútua entre abas e persistência.
- `src/sea.js` — cenário e criaturas em pixel art desenhados com a Canvas API.
- `scripts/site.mjs` — preparação dos recursos e servidor local.
- `vendor/` — React 18.3.1 vendado (builds de produção do npm, com licenças; ver `vendor/README.md`).

## Testes

```sh
npm test        # testes do Node (node --test tests/*.test.mjs), zero dependências
npm run lint    # node --check em todos os .js/.mjs
npm run build   # gera dist/
```

Os testes cobrem as regras (`tests/game.test.mjs` — nível, dano por nível, derrota do chefe, descansos de 5 e 15 min, pausa, HP zero, revive, validação de save) e o build/integridade (`tests/site.test.mjs` — build em cópia temporária, limpeza do `dist/`, erro amigável sem `node_modules`, hashes do vendor, referências existentes). O CI (`.github/workflows/ci.yml`, Node 20 e 22) roda lint, testes, build e smoke test HTTP dos arquivos servidos.

## Limites honestos

- **Não há sons.** O jogo não toca nenhum efeito ou música; nada no README promete isso.
- Fechar ou recarregar a aba durante o foco não cobra HP nem pausa: o foco pode concluir enquanto a aba está fechada, porque o relógio é reconciliado pelo prazo salvo. Quem quiser a penalidade precisa manter a aba aberta e oculta por mais de ~2 s.
- Ocultar a aba por menos de ~2 s não cobra HP (a penalidade tem um atraso curto para não punir um recarregamento).
- O progresso vive só no `localStorage` deste navegador e perfil; outra origem, outro perfil ou limpar os dados do site apaga tudo. Um save adulterado é descartado e um guardião novo começa (com aviso).
- Só uma aba por origem joga por vez (Web Locks). Abrir uma segunda aba mostra o aviso; ela não assume o turno sozinha — é preciso fechar a anterior e recarregar.
- As fontes DM Sans e IBM Plex Mono citadas no CSS não são carregadas: o navegador usa a fonte do sistema quando elas não existem.
- O jogo precisa de HTTP local ou HTTPS: abrir o `index.html` direto com `file://` não funciona (módulo ES e Web Locks exigem origem segura).
- A animação do canvas é simples (cenário em pixel art desenhado por código, chefe com balanço) e o descanso não tem animação própria.
