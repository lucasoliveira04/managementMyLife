# Lucas Hub

Meu app pessoal para tocar a vida num lugar só: **finanças**, **tarefas** e **carreira**.
Feito por mim, para uso próprio, com Expo + React Native + TypeScript e Firebase.

> O repositório se chama `minhaVida` (nome original do projeto); o app instalado se chama **Lucas Hub**.

## O que o app faz

A tela inicial é um hub com três áreas:

| Área | O que tem |
| --- | --- |
| **Financeiro** | Resumo do mês, fontes de renda, lançamentos, reserva de emergência (manual) e gastos essenciais. Valores guardados em centavos, navegação por mês. **Compras parceladas** (as parcelas entram nos meses seguintes, com opção de adiar), **Carteira** com cartões e chaves Pix. |
| **A fazeres** | Tarefas com visão do dia, da semana e do mês (calendário). |
| **Carreira** | Perfil, experiências, formação, **currículo** e **carta de apresentação**, com **PDF** e idiomas **PT-BR / EN-US / ES**. |

Além disso:

- **Uso por convite:** várias pessoas podem usar o app, cada uma com a própria conta e os próprios dados. Só o dono cria as contas, dentro do app (Configurações > Convidados). Não há cadastro aberto. Veja [`docs/usuarios.md`](docs/usuarios.md).
- **Login** com e-mail e senha e **biometria** (digital/Face ID) para reabrir o app.
- **Tema claro e escuro**, escolha salva no aparelho (Configurações).
- **Atualizações sem trocar o APK** (EAS Update), com botão "Verificar atualizações".
- Roda no **Android** (APK), na **web** (Firebase Hosting) e no Expo Go para desenvolvimento.

### Carreira em detalhe

- Currículo montado a partir do perfil, das experiências e da formação, com prévia na tela.
- Seletor de idioma **só para currículo e carta** (o resto do app é em português). Os textos traduzidos ficam em campos `*_en` / `*_es` e são editáveis no app; se faltar tradução, sai em português e o app avisa o que falta.
- Carta de apresentação com modelo editável e variáveis `{{empresa}}`, `{{vaga}}`, `{{saudacao}}`, `{{cidade}}` e `{{data}}`.
- **Baixar em PDF** (HTML A4 → `expo-print`) e **compartilhar o texto**. Na web abre a janela de impressão.

## Tecnologias

- **Expo SDK 58**, React 19, React Native 0.88, TypeScript
- **Firebase**: Authentication, Cloud Firestore e Hosting (plano gratuito)
- **EAS** (Build e Update) e **GitHub Actions** para CI/CD
- `expo-local-authentication`, `expo-secure-store`, `expo-print`, `expo-sharing`, `expo-file-system`, `expo-updates`
- Testes com **Jest** (`jest-expo`) e Testing Library

> A navegação é feita por estado (sem Expo Router): são poucas áreas e abas fixas, então mantive simples.

## Estrutura

```
App.tsx                 raiz: tema, login, bloqueio por biometria
src/
  config/               inicialização do Firebase
  navigation/           hub, abas do Financeiro e da Carreira, contexto de idioma
  screens/              telas (Início, Resumo, Mês, Lançamentos, Reserva, A fazeres, Carreira, Config…)
  components/           UI compartilhada (cards, formulário modal, seletores…)
  services/             Firestore, biometria, geração de PDF
  utils/                regras puras e testadas (cálculos, datas, currículo, carta, idiomas, PDF)
  types/                tipos do domínio
  theme.tsx             paletas clara/escura e hooks de tema
firebase/               regras do Firestore
docs/                   modelo de dados e guia de deploy
.github/workflows/      CI, Deploy, Update e Release
```

Os dados ficam em `users/{uid}/...` no Firestore. Detalhes em [`docs/modelo-de-dados.md`](docs/modelo-de-dados.md).

## Como rodar

Pré-requisitos: Node 20+ e um projeto Firebase (Auth por e-mail/senha e Firestore ativados).

```bash
npm install
cp .env.example .env     # preencha com as chaves do seu projeto Firebase
npm start                # Expo (escaneie com o Expo Go) 
npm run web              # versão web
```

Variáveis em `.env` (todas `EXPO_PUBLIC_*`, veja `.env.example`). Depois de mudar o `.env`, reinicie o Metro com `npx expo start --clear`.

> O PDF usa módulos nativos (`expo-print`, `expo-sharing`, `expo-file-system`): no celular isso exige um **build** (APK), não o Expo Go antigo.

### Qualidade

```bash
npm run typecheck        # tsc --noEmit
npm test                 # Jest
```

## Deploy

O fluxo completo está em [`docs/deploy.md`](docs/deploy.md). Resumo:

- **CI**: em todo PR para `master`, roda tipos, testes e valida os builds web e mobile. Não publica nada.
- **Deploy** (manual): publica a web no Firebase Hosting e gera o APK pelo EAS; se der certo, o **Release** cria a release no GitHub com o APK.
- **Update** (manual): publica só JavaScript e assets por OTA (segundos, sem build).
  Mudou algo **nativo** (módulo, permissão, ícone, nome)? Precisa de um **novo APK** pelo Deploy.

Fluxo de branches: trabalho em `develop`, PR para `master`.

## Segurança

Cada pessoa tem a própria conta e os dados ficam separados no Firestore, protegidos por regra que só permite ao dono (`request.auth.uid == uid`) ler e escrever o próprio caminho. Veja [`SECURITY.md`](SECURITY.md) para detalhes e como reportar uma vulnerabilidade.

## Licença

Projeto pessoal, sem licença de uso definida. Todos os direitos reservados.
