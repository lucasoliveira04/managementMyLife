import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { criarEstilos, useCores } from '../theme';

type IconeNome = React.ComponentProps<typeof Ionicons>['name'];

export interface ItemAba<T extends string> {
  rota: T;
  rotulo: string;
  icone: IconeNome;
  iconeAtivo: IconeNome;
}

interface Props<T extends string> {
  itens: ItemAba<T>[];
  ativa: T;
  onMudar: (rota: T) => void;
}

/** Barra de abas inferior, usada pelas áreas do app (Financeiro, Carreira...). */
export default function BarraAbas<T extends string>({ itens, ativa, onMudar }: Props<T>) {
  const s = useEstilos();
  const cores = useCores();
  const insets = useSafeAreaInsets();

  return (
    <View style={[s.barra, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {itens.map((item) => {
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
            <Text style={[s.rotulo, { color: cor }, selecionada && s.rotuloAtivo]} numberOfLines={1}>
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
