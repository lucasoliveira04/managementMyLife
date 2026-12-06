import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Tarefa } from '../types';
import { criarEstilos, useCores } from '../theme';

interface Props {
  tarefa: Tarefa;
  onAlternar: (t: Tarefa) => void;
  onEditar: (t: Tarefa) => void;
}

/** Uma tarefa com checkbox. Tocar na caixa marca/desmarca; tocar no texto abre a edição. */
export default function TarefaItem({ tarefa, onAlternar, onEditar }: Props) {
  const s = useEstilos();
  const cores = useCores();
  return (
    <View style={s.linha}>
      <Pressable
        onPress={() => onAlternar(tarefa)}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: tarefa.feita }}
        accessibilityLabel={`${tarefa.feita ? 'Desmarcar' : 'Marcar'} ${tarefa.titulo}`}
      >
        <Ionicons
          name={tarefa.feita ? 'checkbox' : 'square-outline'}
          size={26}
          color={tarefa.feita ? cores.ok : cores.suave}
        />
      </Pressable>
      <Pressable
        onPress={() => onEditar(tarefa)}
        accessibilityRole="button"
        accessibilityLabel={`Editar ${tarefa.titulo}`}
        style={{ flex: 1 }}
      >
        <Text style={[s.titulo, tarefa.feita && s.feita]}>{tarefa.titulo}</Text>
      </Pressable>
    </View>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    linha: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 8,
    },
    titulo: { fontSize: 15, color: cores.texto, lineHeight: 20 },
    feita: { color: cores.suave, textDecorationLine: 'line-through' },
  }),
);
