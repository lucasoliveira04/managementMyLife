import React, { useState } from 'react';
import { View } from 'react-native';
import Navbar, { type Rota } from './Navbar';
import { VoltarContext } from './VoltarContext';
import InicioScreen from '../screens/InicioScreen';
import CarreiraNavigator from './CarreiraNavigator';
import AFazeresScreen from '../screens/AFazeresScreen';
import ResumoScreen from '../screens/ResumoScreen';
import MesScreen from '../screens/MesScreen';
import LancamentosScreen from '../screens/LancamentosScreen';
import ParcelasScreen from '../screens/ParcelasScreen';
import CarteiraScreen from '../screens/CarteiraScreen';
import ReservaScreen from '../screens/ReservaScreen';
import ConfigScreen from '../screens/ConfigScreen';
import { ProvedorPrivacidade } from './PrivacidadeContext';
import { useCores } from '../theme';
import { mesAtual } from '../utils/mes';

interface Props {
  digitalAtiva: boolean;
  onDesativarDigital: () => void;
  onSair: () => void;
  email?: string;
  admin?: boolean;
}

// A tela inicial escolhe a área. Financeiro e Carreira têm barra de abas; as demais são telas simples.
type Area = 'inicio' | 'financeiro' | 'afazeres' | 'carreira' | 'config';

export default function AppNavigator({ digitalAtiva, onDesativarDigital, onSair, email, admin }: Props) {
  const cores = useCores();
  const [area, setArea] = useState<Area>('inicio');
  const [rota, setRota] = useState<Rota>('resumo');
  const [mes, setMes] = useState(mesAtual());

  const config = (
    <ConfigScreen
      digitalAtiva={digitalAtiva}
      onDesativarDigital={onDesativarDigital}
      onSair={onSair}
      email={email}
      admin={admin}
    />
  );

  const abrirFinanceiro = (r: Rota = 'resumo') => {
    setRota(r);
    setArea('financeiro');
  };

  // Da tela Resumo: abre o mês escolhido na aba Mês.
  const abrirMes = (m: string) => {
    setMes(m);
    setRota('mes');
  };

  const voltarAoInicio = () => setArea('inicio');

  let conteudo: React.ReactNode;
  if (area === 'inicio') {
    conteudo = (
      <InicioScreen
        onAbrirFinanceiro={() => abrirFinanceiro()}
        onAbrirAFazeres={() => setArea('afazeres')}
        onAbrirCarreira={() => setArea('carreira')}
        onAbrirConfig={() => setArea('config')}
      />
    );
  } else if (area === 'afazeres') {
    conteudo = <AFazeresScreen />;
  } else if (area === 'carreira') {
    conteudo = <CarreiraNavigator />;
  } else if (area === 'config') {
    conteudo = config;
  } else {
    conteudo = (
      <>
        <View style={{ flex: 1 }}>
          {rota === 'resumo' && <ResumoScreen onAbrirMes={abrirMes} />}
          {rota === 'mes' && <MesScreen mes={mes} setMes={setMes} onAbrirParcelas={() => setRota('parcelas')} />}
          {rota === 'lancamentos' && <LancamentosScreen />}
          {rota === 'parcelas' && <ParcelasScreen />}
          {rota === 'carteira' && <CarteiraScreen />}
          {rota === 'reserva' && <ReservaScreen />}
          {rota === 'config' && config}
        </View>
        <Navbar ativa={rota} onMudar={setRota} />
      </>
    );
  }

  return (
    <ProvedorPrivacidade>
    <View style={{ flex: 1, backgroundColor: cores.bg }}>
      {/* Fora da tela inicial, todas as telas mostram "‹ Início". */}
      <VoltarContext.Provider value={area === 'inicio' ? null : voltarAoInicio}>
        {conteudo}
      </VoltarContext.Provider>
    </View>
    </ProvedorPrivacidade>
  );
}
