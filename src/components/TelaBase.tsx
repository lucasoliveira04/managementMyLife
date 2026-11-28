import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores } from '../theme';

interface Props {
  titulo: string;
  subtitulo?: string;
  children?: React.ReactNode;
}

/** Moldura comum das paginas: cabecalho respeitando a area segura + conteudo rolavel. */
export default function TelaBase({ titulo, subtitulo, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={s.tela}
      contentContainerStyle={[s.conteudo, { paddingTop: insets.top + 16 }]}
    >
      <Text style={s.titulo}>{titulo}</Text>
      {subtitulo ? <Text style={s.subtitulo}>{subtitulo}</Text> : null}
      <View style={s.corpo}>{children}</View>
    </ScrollView>
  );
}

export function EmConstrucao({ texto }: { texto: string }) {
  return (
    <View style={s.vazio}>
      <Text style={s.vazioTitulo}>Em construção</Text>
      <Text style={s.vazioTexto}>{texto}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.bg },
  conteudo: { paddingHorizontal: 16, paddingBottom: 24 },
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
});
