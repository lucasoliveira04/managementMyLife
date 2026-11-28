import React, { useState } from 'react';
import { View } from 'react-native';
import Navbar, { type Rota } from './Navbar';
import MesScreen from '../screens/MesScreen';
import LancamentosScreen from '../screens/LancamentosScreen';
import ReservaScreen from '../screens/ReservaScreen';
import ConfigScreen from '../screens/ConfigScreen';
import { cores } from '../theme';

interface Props {
  digitalAtiva: boolean;
  onDesativarDigital: () => void;
  onSair: () => void;
}

export default function AppNavigator({ digitalAtiva, onDesativarDigital, onSair }: Props) {
  const [rota, setRota] = useState<Rota>('mes');

  return (
    <View style={{ flex: 1, backgroundColor: cores.bg }}>
      <View style={{ flex: 1 }}>
        {rota === 'mes' && <MesScreen />}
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
