import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { criarEstilos, useCores } from '../theme';

export type Rota = 'resumo' | 'mes' | 'lancamentos' | 'reserva' | 'config';

type IconeNome = React.ComponentProps<typeof Ionicons>['name'];

interface Item {
  rota: Rota;
  rotulo: string;
  icone: IconeNome;
  iconeAtivo: IconeNome;
}

// Area Financeiro: Resumo (visao geral) + uma aba por pagina da planilha + a engrenagem de configuracoes.
const ITENS: Item[] = [
  { rota: 'resumo', rotulo: 'Resumo', icone: 'stats-chart-outline', iconeAtivo: 'stats-chart' },
  { rota: 'mes', rotulo: 'Mês', icone: 'calendar-outline', iconeAtivo: 'calendar' },
  { rota: 'lancamentos', rotulo: 'Lançamentos', icone: 'wallet-outline', iconeAtivo: 'wallet' },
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
  const s = useEstilos();
  const cores = useCores();
  const insets = useSafeAreaInsets();

  return (
    <View style={[s.barra, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {ITENS.map((item) => {
        const selecionada = item.rota === ativa;
        const cor = selecionada ? cores.primaria : cores.suave;
        return (
          <Pressable
            key={item.rota}
            onPress={() => onMudar(item.rota)}
            accessibilityRole="tab"
            accessibilityState={{ selected: selecionada }}
            accessibilityLabel={item.rotulo}
            style={({ pressed }) => [s.item, pressed && { opacity: 0.7 }]}
          >
            <Ionicons name={selecionada ? item.iconeAtivo : item.icone} size={24} color={cor} />
            <Text style={[s.rotulo, { color: cor }, selecionada && s.rotuloAtivo]}>
              {item.rotulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    barra: {
      flexDirection: 'row',
      backgroundColor: cores.card,
      borderTopWidth: 1,
      borderTopColor: cores.borda,
      paddingTop: 8,
    },
    item: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4 },
    rotulo: { fontSize: 11, fontWeight: '500' },
    rotuloAtivo: { fontWeight: '700' },
  }),
);
