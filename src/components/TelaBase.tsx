import React, { useContext } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VoltarContext } from '../navigation/VoltarContext';
import { criarEstilos, useCores } from '../theme';

interface Props {
  titulo: string;
  subtitulo?: string;
  /** Botão no canto direito do cabeçalho (ex.: engrenagem). */
  acao?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Moldura comum das páginas: cabeçalho respeitando a área segura + conteúdo rolável.
 * Dentro de uma área (Financeiro, Carreira...) mostra "‹ Início" para voltar à tela inicial.
 */
export default function TelaBase({ titulo, subtitulo, acao, children }: Props) {
  const s = useEstilos();
  const cores = useCores();
  const insets = useSafeAreaInsets();
  const voltar = useContext(VoltarContext);
  return (
    <ScrollView
      style={s.tela}
      contentContainerStyle={[s.conteudo, { paddingTop: insets.top + 12 }]}
    >
      {voltar ? (
        <Pressable
          onPress={voltar}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Voltar para o início"
          style={s.voltar}
        >
          <Ionicons name="chevron-back" size={18} color={cores.primaria} />
          <Text style={s.voltarTexto}>Início</Text>
        </Pressable>
      ) : null}

      <View style={s.cabecalho}>
        <View style={{ flex: 1 }}>
          <Text style={s.titulo}>{titulo}</Text>
          {subtitulo ? <Text style={s.subtitulo}>{subtitulo}</Text> : null}
        </View>
        {acao}
      </View>

      <View style={s.corpo}>{children}</View>
    </ScrollView>
  );
}

export function EmConstrucao({ texto }: { texto: string }) {
  const s = useEstilos();
  return (
    <View style={s.vazio}>
      <Text style={s.vazioTitulo}>Em construção</Text>
      <Text style={s.vazioTexto}>{texto}</Text>
    </View>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: cores.bg },
    conteudo: { paddingHorizontal: 16, paddingBottom: 24 },
    voltar: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: 6, marginLeft: -4 },
    voltarTexto: { color: cores.primaria, fontWeight: '600', fontSize: 15 },
    cabecalho: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    titulo: { fontSize: 24, fontWeight: '800', color: cores.texto },
    subtitulo: { fontSize: 13, color: cores.suave, marginTop: 4 },
    corpo: { marginTop: 20 },
    vazio: {
      backgroundColor: cores.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: cores.borda,
      padding: 20,
    },
    vazioTitulo: { fontSize: 15, fontWeight: '700', color: cores.texto },
    vazioTexto: { fontSize: 14, color: cores.suave, marginTop: 6, lineHeight: 20 },
  }),
);
