import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { autenticar } from '../services/biometria';

import { criarEstilos } from '../theme';
interface Props {
  onDesbloquear: () => void;
  onUsarSecret: () => void;
}

/** App aberto com a sessao salva e digital ativa: pede a digital antes de mostrar o app. */
export default function BloqueioScreen({ onDesbloquear, onUsarSecret }: Props) {
  const s = useEstilos();
  const [falhou, setFalhou] = useState(false);

  const pedir = useCallback(async () => {
    setFalhou(false);
    if (await autenticar('Desbloquear o Lucas Hub')) onDesbloquear();
    else setFalhou(true);
  }, [onDesbloquear]);

  useEffect(() => {
    pedir();
  }, [pedir]);

  return (
    <View style={s.tela}>
      <Text style={s.icone}>☝️</Text>
      <Text style={s.titulo}>Lucas Hub</Text>
      <Text style={s.texto}>{falhou ? 'Não foi possível confirmar a digital.' : 'Use a digital para entrar'}</Text>
      <Pressable onPress={pedir} style={s.botao}>
        <Text style={s.botaoTexto}>Tentar de novo</Text>
      </Pressable>
      <Pressable onPress={onUsarSecret} style={s.link}>
        <Text style={s.linkTexto}>Usar a master secret</Text>
      </Pressable>
    </View>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: cores.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
    icone: { fontSize: 48, marginBottom: 8 },
    titulo: { fontSize: 26, fontWeight: '800', color: cores.texto },
    texto: { fontSize: 14, color: cores.suave, marginTop: 6, marginBottom: 24, textAlign: 'center' },
    botao: { backgroundColor: cores.primaria, borderRadius: 10, paddingHorizontal: 28, paddingVertical: 13 },
    botaoTexto: { color: '#fff', fontWeight: '700', fontSize: 15 },
    link: { paddingVertical: 16 },
    linkTexto: { color: cores.primaria, fontWeight: '600' },
  }),
);
