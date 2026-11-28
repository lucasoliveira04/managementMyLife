import React from 'react';
import TelaBase, { EmConstrucao } from '../components/TelaBase';

// Corresponde a aba "Reserva de Emergência" da planilha.
export default function ReservaScreen() {
  return (
    <TelaBase titulo="Reserva de emergência" subtitulo="Meta, aportes e cobertura">
      <EmConstrucao texto="Aqui entram o total guardado, a meta, os aportes e os gastos essenciais." />
    </TelaBase>
  );
}
