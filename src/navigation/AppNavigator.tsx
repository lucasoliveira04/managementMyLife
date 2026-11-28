import React, { useState } from 'react';
import { Pressable, SafeAreaView, Text, View } from 'react-native';
import MesScreen from '../screens/MesScreen';
import NovoGastoScreen from '../screens/NovoGastoScreen';
import ReservaScreen from '../screens/ReservaScreen';
import ConfigScreen from '../screens/ConfigScreen';
import { cores } from '../components/ui';
import { mesAtual } from '../utils/mes';
import type { Lancamento } from '../types';

type Aba = 'mes' | 'reserva' | 'config';

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'mes', rotulo: 'Mês' },
  { id: 'reserva', rotulo: 'Reserva' },
  { id: 'config', rotulo: 'Config' },
];

export default function AppNavigator() {
  const [aba, setAba] = useState<Aba>('mes');
  const [mes, setMes] = useState(mesAtual());
  const [form, setForm] = useState<{ editar?: Lancamento } | null>(null);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: cores.bg }}>
      <View style={{ flex: 1 }}>
        {form ? (
          <NovoGastoScreen mes={mes} editar={form.editar} onFechar={() => setForm(null)} />
        ) : aba === 'mes' ? (
          <MesScreen mes={mes} setMes={setMes} onNovo={(editar) => setForm({ editar })} />
        ) : aba === 'reserva' ? (
          <ReservaScreen />
        ) : (
          <ConfigScreen />
        )}
      </View>
      {!form && (
        <View
          style={{
            flexDirection: 'row',
            borderTopWidth: 1,
            borderTopColor: cores.borda,
            backgroundColor: cores.card,
          }}
        >
          {ABAS.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => setAba(a.id)}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 14 }}
            >
              <Text style={{ fontWeight: '700', color: aba === a.id ? cores.primaria : cores.suave }}>
                {a.rotulo}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}
