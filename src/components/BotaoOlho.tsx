import React from 'react';
import { Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePrivacidade } from '../navigation/PrivacidadeContext';
import { useCores } from '../theme';

/** Olho no cabecalho das telas financeiras: mostra ou oculta os valores em R$. */
export default function BotaoOlho() {
  const { ocultar, alternar } = usePrivacidade();
  const cores = useCores();
  return (
    <Pressable
      onPress={alternar}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={ocultar ? 'Mostrar valores' : 'Ocultar valores'}
      style={{ padding: 6 }}
    >
      <Ionicons name={ocultar ? 'eye-off-outline' : 'eye-outline'} size={24} color={cores.primaria} />
    </Pressable>
  );
}
