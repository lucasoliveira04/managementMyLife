import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { criarEstilos, useCores } from '../theme';

interface Props {
  rotulo: string;
  onAnterior: () => void;
  onProximo: () => void;
  /** Tocar no rótulo volta para hoje. */
  onHoje: () => void;
}

/** "‹ rótulo ›" do período mostrado (dia, semana ou mês). */
export default function NavegadorPeriodo({ rotulo, onAnterior, onProximo, onHoje }: Props) {
  const s = useEstilos();
  const cores = useCores();
  return (
    <View style={s.linha}>
      <Pressable onPress={onAnterior} hitSlop={10} accessibilityRole="button" accessibilityLabel="Período anterior">
        <Ionicons name="chevron-back" size={26} color={cores.primaria} />
      </Pressable>
      <Pressable onPress={onHoje} accessibilityRole="button" accessibilityLabel="Voltar para hoje" style={{ flex: 1 }}>
        <Text style={s.rotulo} numberOfLines={1}>
          {rotulo}
        </Text>
      </Pressable>
      <Pressable onPress={onProximo} hitSlop={10} accessibilityRole="button" accessibilityLabel="Próximo período">
        <Ionicons name="chevron-forward" size={26} color={cores.primaria} />
      </Pressable>
    </View>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    linha: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
    rotulo: { fontSize: 18, fontWeight: '800', color: cores.texto, textAlign: 'center' },
  }),
);
