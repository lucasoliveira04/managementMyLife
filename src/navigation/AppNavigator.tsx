import React, { useState } from 'react';
import { View } from 'react-native';
import Navbar, { type Rota } from './Navbar';
import InicioScreen from '../screens/InicioScreen';
import MesScreen from '../screens/MesScreen';
import LancamentosScreen from '../screens/LancamentosScreen';
import ReservaScreen from '../screens/ReservaScreen';
import ConfigScreen from '../screens/ConfigScreen';
import { cores } from '../theme';
import { mesAtual } from '../utils/mes';

interface Props {
  digitalAtiva: boolean;
  onDesativarDigital: () => void;
  onSair: () => void;
}

export default function AppNavigator({ digitalAtiva, onDesativarDigital, onSair }: Props) {
  // A tela inicial e a visao geral; o mes atual fica na aba Mes.
  const [rota, setRota] = useState<Rota>('inicio');
  const [mes, setMes] = useState(mesAtual());

  const abrirMes = (m: string) => {
    setMes(m);
    setRota('mes');
  };

  return (
    <View style={{ flex: 1, backgroundColor: cores.bg }}>
      <View style={{ flex: 1 }}>
        {rota === 'inicio' && <InicioScreen onAbrirMes={abrirMes} />}
        {rota === 'mes' && <MesScreen mes={mes} setMes={setMes} />}
        {rota === 'lancamentos' && <LancamentosScreen />}
        {rota === 'reserva' && <ReservaScreen />}
        {rota === 'config' && (
          <ConfigScreen
            digitalAtiva={digitalAtiva}
            onDesativarDigital={onDesativarDigital}
            onSair={onSair}
          />
        )}
      </View>
      <Navbar ativa={rota} onMudar={setRota} />
    </View>
  );
}
