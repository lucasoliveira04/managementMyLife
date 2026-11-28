# Deploy (CD) e release

Fluxo, sempre a partir da branch `master` (a `develop` e a de integracao: abra PR `develop` -> `master`):

1. **Deploy** (`.github/workflows/deploy.yml`), no push em `master` ou manualmente:
   - `web`: checa tipos, gera `expo export --platform web` e publica no Firebase Hosting.
   - `mobile`: checa tipos e roda `eas build --platform android --profile production` (APK).
2. **Release** (`.github/workflows/release.yml`): roda **somente se o Deploy terminar com sucesso**
   (web e mobile) e cria a release `v<versao>-build.<n>` com as notas geradas automaticamente.

## Secrets do repositorio (Settings > Secrets and variables > Actions)

| Secret | De onde vem |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | JSON da conta de servico (veja abaixo) |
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

Mais simples, com o Firebase CLI logado, na pasta do projeto:

```bash
npx firebase init hosting:github
```

Ele cria a conta de servico e grava o secret `FIREBASE_SERVICE_ACCOUNT_...` no GitHub.
Se usar esse nome, ajuste `firebaseServiceAccount` em `deploy.yml`.

## Build mobile (primeira vez)

1. `npx eas login` e `npx eas init` (grava o `projectId` no `app.json`; faca commit).
2. As variaveis `EXPO_PUBLIC_*` do app mobile ficam no **EAS** (o build roda nos servidores da Expo):
   `npx eas env:create --environment production --name EXPO_PUBLIC_FIREBASE_API_KEY --value ... --visibility sensitive`
   (repita para cada variavel do `.env`).
3. Rode um build manual uma vez para o EAS criar a keystore do Android: `npx eas build -p android --profile production`.

iOS nao esta no pipeline: exige conta Apple Developer paga.
