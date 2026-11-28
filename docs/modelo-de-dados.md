# Modelo de dados (Firestore)

```
users/{uid}
  settings            { metaReservaMeses }
  fontes/{id}         { nome, tipo, valorPadrao }
  meses/{YYYY-MM}     { receitas }
  lancamentos/{id}    { descricao, valor, fonteId, mes, data, categoria, reserva, recorrente }
  reservaManual/{id}  { mes, valor, nota }
  essenciais/{id}     { nome, valorMensal }
```

Valores monetarios em centavos (inteiros). Totais sao calculados no app.
