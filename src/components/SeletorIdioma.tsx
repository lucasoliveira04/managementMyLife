import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useIdiomaDoc } from '../navigation/IdiomaDocContext';
import { IDIOMAS } from '../utils/idiomas';
import { criarEstilos } from '../theme';
import { Chip } from './ui';

/** "Idioma do documento: PT-BR · EN-US · ES". Vale para o currículo e para a carta. */
export default function SeletorIdioma() {
  const s = useEstilos();
  const { idioma, definirIdioma } = useIdiomaDoc();
  return (
    <View style={s.bloco}>
      <Text style={s.rotulo}>Idioma do documento</Text>
      <View style={s.linha}>
        {IDIOMAS.map((i) => (
          <Chip key={i.id} texto={i.rotulo} ativo={idioma === i.id} onPress={() => definirIdioma(i.id)} />
        ))}
      </View>
    </View>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    bloco: { marginBottom: 6 },
    rotulo: { color: cores.suave, fontSize: 13, marginBottom: 6 },
    linha: { flexDirection: 'row' },
  }),
);
