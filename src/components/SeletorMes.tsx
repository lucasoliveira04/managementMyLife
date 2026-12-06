import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { deslocarMes, mesAtual, rotuloMes } from '../utils/mes';
import { criarEstilos, useCores } from '../theme';

interface Props {
  mes: string;
  onMudar: (mes: string) => void;
}

/** "< Nov.2026 >": as setas trocam o mês; tocar no nome volta para o mês atual. */
export default function SeletorMes({ mes, onMudar }: Props) {
  const s = useEstilos();
  const cores = useCores();
  return (
    <View style={s.seletor}>
      <Pressable onPress={() => onMudar(deslocarMes(mes, -1))} hitSlop={10} accessibilityLabel="Mês anterior">
        <Ionicons name="chevron-back" size={26} color={cores.primaria} />
      </Pressable>
      <Pressable onPress={() => onMudar(mesAtual())} accessibilityLabel="Voltar para o mês atual">
        <Text style={s.texto}>{rotuloMes(mes)}</Text>
      </Pressable>
      <Pressable onPress={() => onMudar(deslocarMes(mes, 1))} hitSlop={10} accessibilityLabel="Próximo mês">
        <Ionicons name="chevron-forward" size={26} color={cores.primaria} />
      </Pressable>
    </View>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    seletor: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
    texto: { fontSize: 20, fontWeight: '800', color: cores.texto },
  }),
);
