import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

export const cores = {
  bg: '#F4F6FA',
  card: '#FFFFFF',
  texto: '#1B2430',
  suave: '#6B7686',
  primaria: '#2F6FED',
  ok: '#1F9D63',
  ruim: '#D64545',
  borda: '#E2E7EF',
};

export const Card = ({ children, titulo }: { children: React.ReactNode; titulo?: string }) => (
  <View style={s.card}>
    {titulo ? <Text style={s.cardTitulo}>{titulo}</Text> : null}
    {children}
  </View>
);

export const Linha = ({ rotulo, valor, cor }: { rotulo: string; valor: string; cor?: string }) => (
  <View style={s.linha}>
    <Text style={s.rotulo}>{rotulo}</Text>
    <Text style={[s.valor, cor ? { color: cor } : null]}>{valor}</Text>
  </View>
);

export const Botao = ({
  titulo,
  onPress,
  tipo = 'primario',
}: {
  titulo: string;
  onPress: () => void;
  tipo?: 'primario' | 'suave' | 'perigo';
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      s.botao,
      tipo === 'suave' && s.botaoSuave,
      tipo === 'perigo' && { backgroundColor: cores.ruim },
      pressed && { opacity: 0.8 },
    ]}
  >
    <Text style={[s.botaoTxt, tipo === 'suave' && { color: cores.primaria }]}>{titulo}</Text>
  </Pressable>
);

export const Campo = ({ rotulo, style, ...rest }: TextInputProps & { rotulo: string }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={s.rotulo}>{rotulo}</Text>
    <TextInput placeholderTextColor={cores.suave} {...rest} style={[s.input, style]} />
  </View>
);

export const Barra = ({ progresso, cor = cores.primaria }: { progresso: number; cor?: string }) => (
  <View style={s.barraFundo}>
    <View
      style={[
        s.barra,
        { width: `${Math.min(Math.max(progresso, 0), 1) * 100}%`, backgroundColor: cor },
      ]}
    />
  </View>
);

const s = StyleSheet.create({
  card: {
    backgroundColor: cores.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  cardTitulo: {
    fontSize: 12,
    fontWeight: '700',
    color: cores.suave,
    letterSpacing: 0.6,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rotulo: { color: cores.suave, fontSize: 14 },
  valor: { color: cores.texto, fontSize: 15, fontWeight: '600' },
  botao: {
    backgroundColor: cores.primaria,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginVertical: 4,
  },
  botaoSuave: { backgroundColor: '#E8EFFD' },
  botaoTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  input: {
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: cores.texto,
    marginTop: 4,
  },
  barraFundo: {
    height: 10,
    borderRadius: 5,
    backgroundColor: cores.borda,
    overflow: 'hidden',
    marginTop: 6,
  },
  barra: { height: 10, borderRadius: 5 },
});
