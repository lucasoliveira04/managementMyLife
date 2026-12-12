import React from 'react';
import BarraAbas, { type ItemAba } from './BarraAbas';

export type Rota = 'resumo' | 'mes' | 'lancamentos' | 'parcelas' | 'carteira' | 'reserva' | 'config';

// Área Financeiro: Resumo (visão geral) + uma aba por página da planilha + a engrenagem de configurações.
const ITENS: ItemAba<Rota>[] = [
  { rota: 'resumo', rotulo: 'Resumo', icone: 'stats-chart-outline', iconeAtivo: 'stats-chart' },
  { rota: 'mes', rotulo: 'Mês', icone: 'calendar-outline', iconeAtivo: 'calendar' },
  { rota: 'lancamentos', rotulo: 'Lançamentos', icone: 'wallet-outline', iconeAtivo: 'wallet' },
  { rota: 'parcelas', rotulo: 'Parcelas', icone: 'layers-outline', iconeAtivo: 'layers' },
  { rota: 'carteira', rotulo: 'Carteira', icone: 'card-outline', iconeAtivo: 'card' },
  {
    rota: 'reserva',
    rotulo: 'Reserva',
    icone: 'shield-checkmark-outline',
    iconeAtivo: 'shield-checkmark',
  },
  { rota: 'config', rotulo: 'Config', icone: 'settings-outline', iconeAtivo: 'settings' },
];

interface Props {
  ativa: Rota;
  onMudar: (rota: Rota) => void;
}

export default function Navbar({ ativa, onMudar }: Props) {
  return <BarraAbas itens={ITENS} ativa={ativa} onMudar={onMudar} />;
}
