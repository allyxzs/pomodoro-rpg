# CHANGELOG — Pomodoro RPG · Farol da Vigília

## 1.1.0 — 2026-12-10

Super update medido: o jogo foi rodado de verdade no Chromium headless
(timer, batalha, XP, pausa, reload, save inválido, segunda aba, mobile) e o
build foi executado com e sem `node_modules`. Tudo abaixo tem evidência nas
sondas em `capturas/` (`probe-1.0.0.txt`, `probe2-1.0.0.txt`) e nos testes
(`npm test`); nada foi afirmado sem medir. Antes: 0 testes, sem CI, sem
licença.

### Corrigido

- **Recarregar (ou fechar) a aba durante o foco custava −10 HP.**
  Medido ao vivo na 1.0.0: foco iniciado, pausa (100 → 90 HP), reload —
  90 → 80 HP com a mensagem enganosa "Você saiu da aba.", e a fase voltava
  como "Vigília pausada". Causa: o `pagehide` chamava a mesma ação de
  ocultar, e o `visibilitychange` dispara antes do unload. Isso contradizia
  a promessa do README de que o prazo salvo é reconciliado no próximo
  acesso. Agora a penalidade de ocultar é adiada ~1,5 s e cancelada no
  `pagehide` ou ao voltar a ficar visível; fechar/recarregar não cobra HP
  e o `end` salvo reconcilia o relógio na volta (se o fim já passou, o
  foco conclui). Ocultar a aba de verdade por mais de ~2 s continua
  custando −10 HP e pausando, como antes.
- **Build sem `npm install` quebrava com stack ENOENT cru e deixava o
  `dist/` pela metade** (`vendor/` vazio, resto copiado). Medido:
  `node scripts/site.mjs --build` sem `node_modules` morria em
  `lstat '.../node_modules/react/umd/react.production.min.js'`. Agora o
  script verifica as dependências antes e responde
  "Dependência ausente: rode 'npm install' antes de 'npm run build'.".
- **Build não limpava o `dist/`** — arquivo fantasma plantado em `dist/`
  sobrevivia ao build. Agora o `dist/` é removido antes da cópia.
- **Licenças do React servidas como `application/octet-stream`.** O mapa
  de MIME do servidor local não tinha `.txt`, e a `LICENSE` do projeto
  (sem extensão) caía no genérico. Agora `.txt` é `text/plain` e a
  `LICENSE` também.
- **`vendor/README.md` estava vazio (1 byte).** Agora explica que o React
  18.3.1 está vendado, de onde vem cada arquivo e os hashes MD5.

### Adicionado

- Testes de verdade com o runner nativo do Node (`node --test tests/*.test.mjs`,
  zero dependências): 23 testes de regras (`tests/game.test.mjs` — nível,
  dano por nível, derrota do chefe, descanso de 5/15 min, pausa, HP zero,
  revive, pular descanso, diário com no máximo 6 registros, validação de
  save adulterado) e 7 testes de build/integridade
  (`tests/site.test.mjs` — build em cópia temporária, limpeza do `dist/`,
  erro amigável sem `node_modules`, hashes do vendor iguais aos do npm,
  referências do `index.html` e do README existentes).
- `npm run lint` (`node --check` em todos os `.js`/`.mjs`) e CI em
  `.github/workflows/ci.yml` (Node 20 e 22): lint, testes, build e smoke
  test HTTP de todos os arquivos servidos, incluindo `LICENSE`.
- `LICENSE` (MIT, Copyright (c) 2026 allyxzs) e campo `license` no
  `package.json`. O build agora copia a `LICENSE` para o `dist/`.
- README reescrito com o exemplo medido abaixo e limites honestos.

### Medido (não fabricado)

Chromium headless, `npm run dev` em `http://127.0.0.1:4173`, em 2026-12-10:

- Foco de 15 min concluído: **+15 XP, 15 de dano** (chefe 75 → 60 HP),
  1 ciclo, descanso seguinte de 5:00. Diário: "Foco concluído. +15 XP.
  15 de dano em Mariposa da Distração."
- Chefe derrotado (chefe com 10 HP + foco de 15 min, 95 XP): **+55 XP**
  (15 + 40 de bônus), nível 2 ("Vigia"), próximo chefe Arraia do Depois
  com 100 HP.
- Pausa: 100 → **90 HP**, tempo preservado (14:56). Com 10 HP, pausar
  apaga o farol (0 HP); reacender restaura 100 HP e conserva XP e batalha.
- Quarto foco concluído: descanso seguinte de **15:00**.
- Reload durante o foco na 1.0.0: 90 → 80 HP (o bug corrigido acima).
- Save inválido (`minutes: 99, hp: 999`): aviso e guardião novo, sem
  quebrar. Segunda aba: "Outra aba está com o farol." (Web Locks).
- Mobile 390 px: sem overflow horizontal (`scrollWidth == innerWidth`).
- Canvas anima (2 capturas com 1,2 s de diferença têm bytes distintos).
- Zero erros de console e zero HTTP ≥ 400 nas duas sondas; todos os 11
  arquivos servidos retornam HTTP 200.
- React vendado verificado: `vendor/react.js` e `vendor/react-dom.js`
  são byte a byte os builds de produção do npm
  (MD5 `e91b2616…` e `7d4842a9…`).

## 1.0.0 — 2026-11-23

Primeira versão numerada (o repositório existia sem versão, sem testes e
sem CI). Jogo Pomodoro RPG: guardião do farol, três chefes alternados
(Mariposa da Distração, Arraia do Depois, Leviatã da Procrastinação),
timer de 15/25/50 min, XP, níveis, HP, descanso de 5/15 min, salvamento
em `localStorage` e exclusão mútua entre abas via Web Locks API.
