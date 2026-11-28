# Deploy (CD) e release

Fluxo (`develop` e a branch de integracao; `master` e a de producao):

1. **CI** (`.github/workflows/ci.yml`): roda em todo Pull Request para `master`/`main`. Nao publica nada.
   - `qualidade`: checa tipos (`npm run typecheck`) e roda os testes (`npm test`).
   - `validar-web`: gera o build web e confirma que a conta de servico do Firebase enxerga o site.
   - `validar-mobile`: gera o bundle Android e roda `eas config` (valida `EXPO_TOKEN`, `projectId` e o perfil).
2. **Deploy** (`.github/workflows/deploy.yml`): **somente manual** (Actions > Deploy > Run workflow, na `master`).
   - `web`: checa tipos, gera `expo export --platform web` e publica no Firebase Hosting.
   - `mobile`: checa tipos e roda `eas build --platform android --profile production` (APK).
3. **Release** (`.github/workflows/release.yml`): roda **somente se o Deploy terminar com sucesso**
   (web e mobile) e cria a release `v<versao>-build.<n>` com as notas geradas automaticamente.

## Secrets do repositorio (Settings > Secrets and variables > Actions)

| Secret | De onde vem |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT_MINHAVIDA_12303` | JSON da conta de servico (criado por `firebase init hosting:github`) |
| `EXPO_TOKEN` | expo.dev > Account settings > Access tokens |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | mesmos valores do `.env` local |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | idem |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | idem |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | idem |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | idem |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | idem |
| `EXPO_PUBLIC_LOGIN_EMAIL` | idem |

`GITHUB_TOKEN` e automatico; o workflow de release ja pede `contents: write`.

### Conta de servico do Firebase

Criada com `npx firebase init hosting:github` (responda **No** para build script e para deploy no merge,
pois o `deploy.yml` ja faz isso). O comando tambem gera `firebase-hosting-merge.yml` e
`firebase-hosting-pull-request.yml`; apague os dois, o `deploy.yml` substitui.

## Build mobile (primeira vez)

1. `npx eas login` e `npx eas init` (grava o `projectId` no `app.json`; faca commit).
2. As variaveis `EXPO_PUBLIC_*` do app mobile ficam no **EAS** (o build roda nos servidores da Expo):
   `npx eas env:create --environment production --name EXPO_PUBLIC_FIREBASE_API_KEY --value ... --visibility sensitive`
   (repita para cada variavel do `.env`).
3. Rode um build manual uma vez para o EAS criar a keystore do Android: `npx eas build -p android --profile production`.

iOS nao esta no pipeline: exige conta Apple Developer paga.
