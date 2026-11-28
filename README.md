# minhaVida

App mobile pessoal de gestao financeira (Expo + TypeScript + Firebase).

## Como rodar

```bash
npm install
cp .env.example .env   # preencha com as chaves do Firebase
npm start
```

## Estrutura

- `src/config` - inicializacao do Firebase
- `src/types` - tipos do dominio
- `src/services` - acesso ao Firestore
- `src/screens`, `src/components`, `src/navigation`, `src/hooks`, `src/utils`
- `firebase/` - regras do Firestore
- `docs/` - modelo de dados
- `scripts/` - scripts de importacao
