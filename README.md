# LearnDev (Mobile)

Aplicativo do LearnDev, plataforma para aprender programação do zero. Usa o mesmo Firebase e a mesma conta do LearnDev Web: o que o estudante faz no celular aparece no navegador, e o contrário também.

Trabalho de Conclusão de Curso desenvolvido por:

- **André Monteiro Paiva**
- **Guilherme Marques dos Santos**

A tela **Sobre** (link "Sobre o LearnDev" na tela de login) mostra o resumo do projeto e as fotos dos integrantes.

## Tecnologias

- React Native com Expo e TypeScript
- Expo Router (navegação entre as telas)
- StyleSheet com as cores e dimensões em `src/constants`
- Fontes locais (Poppins) carregadas com `expo-font`
- Ícones do `@react-native-vector-icons/material-design-icons`
- Firebase Authentication e Cloud Firestore
- AsyncStorage (sessão do usuário)

## Como rodar

O passo a passo está em [COMO-RODAR.md](COMO-RODAR.md). Resumo:

```powershell
npm install
npx expo start -c
```

Depois é só ler o QR Code com o aplicativo Expo Go.

## Variáveis de ambiente

As chaves ficam no arquivo `.env`, que **não** vai para o GitHub (está no `.gitignore`). O arquivo `.env.example` mostra os nomes:

| Variável | Uso |
| --- | --- |
| `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID` | conexão com o Firebase em `src/services/Firebase.ts` |
| `EXPO_PUBLIC_WEB_APP_URL` | endereço do LearnDev Web, onde ficam as APIs do servidor |

Só as variáveis com o prefixo `EXPO_PUBLIC_` chegam ao aplicativo. Nenhuma chave secreta (Firebase Admin, Resend ou Cloudinary) fica no app: elas existem apenas no servidor do LearnDev Web.

## Estrutura de pastas

Segue o padrão do projeto Eureca das aulas.

```text
assets/
  fonts/               Poppins (fontes locais)
  images/              ícone do app e fotos dos integrantes (equipe/)
src/
  app/                 telas (Expo Router)
    _layout.tsx        fontes, splash screen e proteção das rotas
    index.tsx          login
    novoUsuario.tsx
    recuperarSenha.tsx
    verificarEmail.tsx
    sobre.tsx
    (auth)/            telas que exigem login (Tabs)
      _layout.tsx      abas inicio, trilhas, comunidade, progresso e perfil; as outras telas ficam fora da barra
      inicio.tsx, trilhas.tsx, comunidade.tsx, progresso.tsx, perfil.tsx
      primeirosPassos.tsx, editarPerfil.tsx, configuracoes.tsx...
  components/          Cabecalho e componentes reaproveitados (interface/, educacao/, comunidade/)
  constants/           Cores.ts, Fontes.ts, Medidas.ts, Rotulos.ts
  context/             AutenticacaoContexto.tsx
  hooks/               useAutenticacao, useUsuario, useEducacao, useProgresso, useComunidade...
  services/            Firebase.ts
  types/               UsuarioTipo, PublicacaoTipo, AulaTipo...
```

## Autenticação

- `services/Firebase.ts`: conexão com o Firebase. A autenticação fica salva no AsyncStorage (`getReactNativePersistence`), porque as regras do Firestore exigem o usuário logado.
- `context/AutenticacaoContexto.tsx`: guarda o usuário logado (`usuarioContexto`) no estado global e no AsyncStorage (`logarContexto` e `deslogarContexto`), como no Eureca.
- `hooks/useAutenticacao.tsx`: criar a autenticação, validar o login, enviar o e-mail de confirmação, recuperar a senha e deslogar. Cada função devolve `'sucesso'` ou a mensagem de erro tratada pelo `error.code` do Firebase.
- `hooks/useUsuario.tsx`: grava, consulta e altera os dados do usuário no Firestore.
- `app/_layout.tsx`: com o `useSegments`, leva para o login quem não está logado, para a confirmação de e-mail quem ainda não confirmou e para os primeiros passos quem ainda não respondeu as perguntas iniciais.

## APIs utilizadas

### Firebase Authentication

Cadastro e login com e-mail e senha, confirmação de e-mail e redefinição de senha (`hooks/useAutenticacao.tsx`). Funções usadas: `createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `signOut`, `sendPasswordResetEmail`, `sendEmailVerification` e `onAuthStateChanged`.

### Cloud Firestore

É o mesmo banco do LearnDev Web. Principais coleções:

| Coleção | Conteúdo |
| --- | --- |
| `users` | dados privados do usuário (o código do documento é o UID do Authentication) |
| `profiles` e `usernames` | perfil público e reserva do nome de usuário |
| `tracks`, `courses`, `modules`, `lessons`, `activities`, `practicalExercises` | conteúdo das aulas |
| `users/{uid}/lessonProgress`, `activityAttempts`, `practicalAttempts` | progresso do estudante |
| `posts`, `posts/{id}/replies`, `reports` | comunidade e denúncias |
| `follows`, `users/{uid}/notifications` | seguidores e notificações |

As regras de acesso ficam no arquivo `firestore.rules` do projeto Web.

### API do LearnDev Web (Vercel)

O app chama as mesmas funções de servidor do site, pelo endereço `EXPO_PUBLIC_WEB_APP_URL`. Todas recebem o token do usuário logado no cabeçalho `Authorization: Bearer <token>` e respondem em JSON.

| Endereço | O que faz | Chamada em | Resposta |
| --- | --- | --- | --- |
| `POST /api/auth/send-verification` | envia o e-mail de confirmação pelo **Resend** | `useAutenticacao` → `enviarEmailVerificacao` | `{ sent: true }` ou `{ code, message }` |
| `POST /api/profile/avatar-signature` | gera a assinatura para enviar a foto ao **Cloudinary** | `useAvatar` | dados da assinatura (`signature`, `timestamp`, `publicId`...) |
| `POST /api/profile/remove-avatar` | apaga a foto antiga no Cloudinary | `useAvatar` | `{ removed: true }` |
| `POST /api/notifications/process-social-event` | cria as notificações de seguir, publicar, responder e marcar como útil | `useNotificacao` | `{ processed: true, created: número }` |

Se a API de confirmação não responder, o app usa o envio padrão do próprio Firebase (`sendEmailVerification`).

### Cloudinary

Guarda as fotos de perfil. A foto escolhida com o `expo-image-picker` é enviada direto para `https://api.cloudinary.com/v1_1/{cloudName}/image/upload` com a assinatura gerada pela API do Web. O segredo do Cloudinary nunca fica no aplicativo.

### YouTube

A tela da aula mostra o título e o canal do vídeo complementar, que fica no YouTube e é assistido pelo navegador.
