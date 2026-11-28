import React from 'react';
import TelaBase, { EmConstrucao } from '../components/TelaBase';

// Corresponde a aba "Lançamentos" da planilha (receitas e entradas).
export default function LancamentosScreen() {
  return (
    <TelaBase titulo="Lançamentos" subtitulo="Receitas e fontes de renda">
      <EmConstrucao texto="Aqui entram as fontes de renda (salário, vale) e as receitas." />
    </TelaBase>
  );
}
