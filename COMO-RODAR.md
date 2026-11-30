# Como rodar o LearnDev Mobile (passo a passo)

O projeto já vem configurado: o arquivo `.env` com o Firebase está incluído.
Não é preciso preencher nada.

## 1. Instalar o Node.js (uma vez por computador)

Baixe e instale a versão **LTS** em https://nodejs.org.
Depois feche e abra o VS Code.

## 2. Abrir o projeto

1. Extraia o ZIP.
2. No VS Code: **Arquivo → Abrir Pasta** → escolha a pasta `LearnDev-Mobile`.
3. Abra o terminal: **Terminal → Novo Terminal**.

## 3. Rodar (no terminal do VS Code)

```
npm install
npx expo start -c
```

O `npm install` só é necessário na primeira vez (demora alguns minutos).

## 4. Abrir no celular

1. Instale o **Expo Go** na Play Store.
2. Celular e computador na **mesma rede Wi-Fi**.
3. No Expo Go, toque em **Scan QR code** e leia o QR Code do terminal.

## Se der erro

| Problema | Solução |
| --- | --- |
| "a execução de scripts foi desabilitada neste sistema" | use `npm.cmd install` e `npx.cmd expo start -c` |
| O Windows pergunta sobre o firewall do Node.js | clique em **Permitir** |
| O celular não conecta | `npx expo start -c --tunnel` (se perguntar para instalar algo, responda `Y`) |
| Expo Go diz "SDK incompatível" | o Expo Go foi atualizado; rode `npx expo install expo@latest` e depois `npx expo install --fix` |

Não rode `npm audit fix --force` nem instale pacotes avulsos: isso muda versões testadas.

Durante o uso: `r` no terminal recarrega o app; `Ctrl + C` encerra.
