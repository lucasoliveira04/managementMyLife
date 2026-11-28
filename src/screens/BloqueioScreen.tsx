import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { autenticar } from '../services/biometria';

interface Props {
  onDesbloquear: () => void;
  onUsarSecret: () => void;
}

/** App aberto com a sessao salva e digital ativa: pede a digital antes de mostrar o app. */
export default function BloqueioScreen({ onDesbloquear, onUsarSecret }: Props) {
  const [falhou, setFalhou] = useState(false);

  const pedir = useCallback(async () => {
    setFalhou(false);
    if (await autenticar('Desbloquear o minhaVida')) onDesbloquear();
    else setFalhou(true);
  }, [onDesbloquear]);

  useEffect(() => {
    pedir();
  }, [pedir]);

  return (
    <View style={s.tela}>
      <Text style={s.icone}>☝️</Text>
      <Text style={s.titulo}>minhaVida</Text>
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

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#F4F6FA', alignItems: 'center', justifyContent: 'center', padding: 24 },
  icone: { fontSize: 48, marginBottom: 8 },
  titulo: { fontSize: 26, fontWeight: '800', color: '#1B2430' },
  texto: { fontSize: 14, color: '#6B7686', marginTop: 6, marginBottom: 24, textAlign: 'center' },
  botao: { backgroundColor: '#2F6FED', borderRadius: 10, paddingHorizontal: 28, paddingVertical: 13 },
  botaoTexto: { color: '#fff', fontWeight: '700', fontSize: 15 },
  link: { paddingVertical: 16 },
  linkTexto: { color: '#2F6FED', fontWeight: '600' },
});
