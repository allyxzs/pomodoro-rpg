# Pomodoro RPG · Farol da Vigília

Você é o guardião de um farol. A primeira adversária é uma mariposa gigante que vive de distrações. Escolha uma tarefa, acenda o relógio e use seus minutos de concentração para atacar.

## Rodar no Kali Linux

Requisitos: Node.js 18 ou superior e npm. Com o ZIP extraído, abra um terminal dentro da pasta que contém `package.json`:

```bash
npm install
npm run dev
```

Abra **http://127.0.0.1:4173** em um navegador moderno. O primeiro comando precisa de internet para obter as dependências. Depois da instalação, o jogo roda localmente, inclusive sem conexão. Para encerrar o servidor, pressione Ctrl+C. Ao editar o código, reinicie o comando e atualize a página.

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
| Pausar ou ocultar a página durante o foco | −10 HP e pausa imediata. Retome do tempo restante. Uma pausa já ativa não cobra de novo. |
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

Para gerar a versão estática, execute `npm run build` após instalar as dependências. A pasta `dist/` contém o jogo, as bibliotecas React e React DOM e as licenças correspondentes. Sirva essa pasta por HTTP em localhost ou por HTTPS.
