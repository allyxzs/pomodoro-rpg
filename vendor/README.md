# vendor/

React 18.3.1 vendado para o jogo rodar sem build e sem CDN — inclusive no
GitHub Pages, que serve a raiz do repositório direto (o `index.html` carrega
`./vendor/react.js` e `./vendor/react-dom.js`).

Os arquivos são os builds de produção oficiais do npm, byte a byte:

| Arquivo | Origem no npm | MD5 |
| --- | --- | --- |
| `react.js` | `react@18.3.1/umd/react.production.min.js` | `e91b2616629791b375867c298dc846cc` |
| `react-dom.js` | `react-dom@18.3.1/umd/react-dom.production.min.js` | `7d4842a904e5d5d1b19240075998b111` |
| `react-LICENSE.txt` | `react@18.3.1/LICENSE` | `901f6cd9846257b3a9c69dbd0a49caf1` |
| `react-dom-LICENSE.txt` | `react-dom@18.3.1/LICENSE` | `901f6cd9846257b3a9c69dbd0a49caf1` |

O `npm run build` / `npm run dev` (`scripts/site.mjs`) regenera `dist/vendor/`
a partir de `node_modules/` — o conteúdo é o mesmo. Não edite estes arquivos
à mão: para atualizar o React, mude a versão em `package.json`, rode
`npm install` e confirme os novos hashes.
