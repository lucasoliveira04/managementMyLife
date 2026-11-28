# minhaVida

App mobile pessoal de gestao financeira (Expo + TypeScript + Firebase), migrado de uma planilha.

## Funcionalidades

- Resumo do mes: receitas, gastos, saldo, renda comprometida e saldo por origem
- Lancamentos com origem, categoria, flag de reserva e recorrencia (copia do mes anterior)
- Reserva de emergencia: meta, cobertura em meses/dias, aportes manuais e gastos essenciais
- Login por e-mail/senha (Firebase Auth); dados isolados por usuario no Firestore
- Script para importar a planilha antiga

## Configuracao

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com), ative **Authentication (E-mail/senha)** e **Firestore**.
2. Registre um app Web e copie as chaves para o `.env`:
   ```bash
   cp .env.example .env
   ```
3. Publique as regras de `firebase/firestore.rules` (Console > Firestore > Regras).
4. Rode:
   ```bash
   npm install
   npm start
   ```
   Abra no celular com o app Expo Go.

## Importar a planilha

Crie sua conta pelo app, preencha `IMPORT_EMAIL`/`IMPORT_PASSWORD` no `.env` e rode:

```bash
npm run importar -- "C:/caminho/Gestao_Financeira_Atualizada.xlsx"
```

## Estrutura

- `src/config` - Firebase
- `src/services` - acesso ao Firestore
- `src/utils` - dinheiro, meses e calculos (`calc.ts`)
- `src/screens`, `src/components`, `src/navigation`, `src/hooks`
- `firebase/` - regras do Firestore
- `docs/modelo-de-dados.md` - modelo de dados
- `scripts/` - importacao da planilha
