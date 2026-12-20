# Deploy (CD) e release

Fluxo (`develop` e a branch de integracao; `master` e a de producao):

1. **CI** (`.github/workflows/ci.yml`): roda em todo Pull Request para `master`/`main`. Nao publica nada.
   - `qualidade`: checa tipos (`npm run typecheck`) e roda os testes (`npm test`).
   - `validar-web`: gera o build web (`expo export --platform web`) e confere que o `dist/index.html` existe.
   - `validar-mobile`: gera o bundle Android e roda `eas config` (valida `EXPO_TOKEN`, `projectId` e o perfil).
2. **Deploy** (`.github/workflows/deploy.yml`): **somente manual** (Actions > Deploy > Run workflow, na `master`).
   - `web`: checa tipos e publica na **Vercel** pela CLI (`vercel pull`, `vercel build --prod`, `vercel deploy --prebuilt --prod`).
     O build segue o `vercel.json` e usa as variaveis `EXPO_PUBLIC_*` do ambiente Production do projeto na Vercel.
     O auto-deploy do Git da Vercel esta desligado para a `master` (`git.deploymentEnabled` no `vercel.json`),
     entao este job e o unico que publica em producao. PRs e a `develop` continuam gerando previews.
   - `mobile`: checa tipos e roda `eas build --platform android --profile production` (APK).
3. **Release** (`.github/workflows/release.yml`): roda **somente se o Deploy terminar com sucesso**
   (web e mobile) e cria a release `v<versao>-build.<n>` com as notas geradas automaticamente.

## Atualizar o app sem trocar o APK (EAS Update)

O app instalado procura atualizacoes sozinho ao abrir, baixa o codigo novo e aplica na abertura
seguinte. Em Configuracoes ha o botao **Verificar atualizacoes** para forcar na hora.

- **Publicar uma atualizacao** (segundos, nao gasta build): Actions > **Update** > Run workflow, na `master`.
  Roda `eas update --channel production`. Serve para mudancas de JavaScript e assets (telas, logica, textos).
- **Gerar um APK novo** (workflow **Deploy**): so quando mudar algo **nativo** (biblioteca com codigo nativo,
  permissoes, plugins do `app.json`, icone, id do app, versao do SDK). A `runtimeVersion` usa a politica
  `fingerprint`: uma atualizacao so chega a builds com o mesmo codigo nativo, entao nunca quebra um APK antigo.
- Primeira vez: instale **uma vez** um APK gerado depois desta configuracao (ele ja traz o `expo-updates`).
  Dai em diante, so atualizacoes, enquanto o codigo nativo nao mudar.
- No Expo Go e na web nao ha atualizacao OTA (o card em Configuracoes avisa).

## Secrets do repositorio (Settings > Secrets and variables > Actions)

| Secret | De onde vem |
|---|---|
| `VERCEL_TOKEN` | vercel.com > Account Settings > Tokens |
| `VERCEL_ORG_ID` | `orgId` em `.vercel/project.json` (`npx vercel link`) ou Team Settings > General |
| `VERCEL_PROJECT_ID` | `projectId` em `.vercel/project.json` ou Project Settings > General |
| `EXPO_TOKEN` | expo.dev > Account settings > Access tokens |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | mesmos valores do `.env` local |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | idem |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | idem |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | idem |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | idem |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | idem |
| `EXPO_PUBLIC_LOGIN_EMAIL` | idem |

`GITHUB_TOKEN` e automatico; o workflow de release ja pede `contents: write`.

### Web na Vercel

O projeto `managementmylife` na Vercel serve `mml.lucasoliveiracampos.com`. As variaveis `EXPO_PUBLIC_*`
da web ficam em Project Settings > Environment Variables (Production), nao nos secrets do GitHub.
O dominio precisa estar em Firebase > Authentication > Settings > Authorized domains.

O Firebase Hosting (`firebase.json`, script `deploy:web`) nao e mais publicado pelo pipeline.

## Build mobile (primeira vez)

1. `npx eas login` e `npx eas init` (grava o `projectId` no `app.json`; faca commit).
2. As variaveis `EXPO_PUBLIC_*` do app mobile ficam no **EAS** (o build roda nos servidores da Expo):
   `npx eas env:create --environment production --name EXPO_PUBLIC_FIREBASE_API_KEY --value ... --visibility sensitive`
   (repita para cada variavel do `.env`).
3. Rode um build manual uma vez para o EAS criar a keystore do Android: `npx eas build -p android --profile production`.

iOS nao esta no pipeline: exige conta Apple Developer paga.
