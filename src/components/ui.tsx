import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { criarEstilos, useCores } from '../theme';

export const Card = ({ titulo, children }: { titulo?: string; children: React.ReactNode }) => {
  const s = useEstilos();
  return (
    <View style={s.card}>
      {titulo ? <Text style={s.cardTitulo}>{titulo}</Text> : null}
      {children}
    </View>
  );
};

export const Linha = ({
  rotulo,
  valor,
  cor,
  forte,
}: {
  rotulo: string;
  valor: string;
  cor?: string;
  forte?: boolean;
}) => {
  const s = useEstilos();
  return (
    <View style={s.linha}>
      <Text style={[s.rotulo, forte && s.forte]}>{rotulo}</Text>
      <Text style={[s.valor, forte && s.forte, cor ? { color: cor } : null]}>{valor}</Text>
    </View>
  );
};

export const Botao = ({
  titulo,
  onPress,
  tipo = 'primario',
  desativado,
}: {
  titulo: string;
  onPress: () => void;
  tipo?: 'primario' | 'suave' | 'perigo';
  desativado?: boolean;
}) => {
  const s = useEstilos();
  const cores = useCores();
  return (
    <Pressable
      onPress={onPress}
      disabled={desativado}
      style={({ pressed }) => [
        s.botao,
        tipo === 'suave' && s.botaoSuave,
        tipo === 'perigo' && { backgroundColor: cores.ruim },
        desativado && { opacity: 0.5 },
        pressed && { opacity: 0.85 },
      ]}
    >
      <Text style={[s.botaoTxt, tipo === 'suave' && { color: cores.primaria }]}>{titulo}</Text>
    </Pressable>
  );
};

export const Campo = ({ rotulo, style, ...rest }: TextInputProps & { rotulo: string }) => {
  const s = useEstilos();
  const cores = useCores();
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.rotulo}>{rotulo}</Text>
      <TextInput placeholderTextColor={cores.suave} {...rest} style={[s.input, style]} />
    </View>
  );
};

export const Barra = ({ progresso, cor }: { progresso: number; cor?: string }) => {
  const s = useEstilos();
  const cores = useCores();
  return (
    <View style={s.barraFundo}>
      <View
        style={[
          s.barra,
          {
            width: `${Math.min(Math.max(progresso, 0), 1) * 100}%`,
            backgroundColor: cor ?? cores.primaria,
          },
        ]}
      />
    </View>
  );
};

export const Chip = ({
  texto,
  ativo,
  onPress,
}: {
  texto: string;
  ativo?: boolean;
  onPress?: () => void;
}) => {
  const s = useEstilos();
  const cores = useCores();
  return (
    <Pressable
      onPress={onPress}
      style={[s.chip, ativo && { backgroundColor: cores.primaria }]}
      accessibilityState={{ selected: !!ativo }}
    >
      <Text style={[s.chipTxt, ativo && { color: '#fff' }]}>{texto}</Text>
    </Pressable>
  );
};

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    card: {
      backgroundColor: cores.card,
      borderRadius: 14,
      padding: 16,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: cores.borda,
    },
    cardTitulo: {
      fontSize: 12,
      fontWeight: '700',
      color: cores.suave,
      letterSpacing: 0.6,
      marginBottom: 10,
      textTransform: 'uppercase',
    },
    linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, gap: 12 },
    rotulo: { color: cores.suave, fontSize: 14 },
    valor: { color: cores.texto, fontSize: 15, fontWeight: '600' },
    forte: { fontWeight: '800', color: cores.texto },
    botao: {
      backgroundColor: cores.primaria,
      borderRadius: 10,
      paddingVertical: 13,
      alignItems: 'center',
      marginVertical: 4,
    },
    botaoSuave: { backgroundColor: cores.destaqueFundo },
    botaoTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
    input: {
      borderWidth: 1,
      borderColor: cores.borda,
      backgroundColor: cores.card,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 11,
      fontSize: 16,
      color: cores.texto,
      marginTop: 4,
    },
    barraFundo: {
      height: 10,
      borderRadius: 5,
      backgroundColor: cores.borda,
      overflow: 'hidden',
      marginVertical: 6,
    },
    barra: { height: 10, borderRadius: 5 },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: cores.destaqueFundo,
      marginRight: 8,
      marginBottom: 8,
    },
    chipTxt: { color: cores.primaria, fontWeight: '600', fontSize: 14 },
  }),
);
