import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { criarEstilos } from '../theme';
interface Props {
  onAtivar: () => Promise<boolean>;
  onDepois: () => void;
}

/** Primeira tela depois de logar: oferece ativar o login por digital. */
export default function BiometriaOfertaScreen({ onAtivar, onDepois }: Props) {
  const s = useEstilos();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const ativar = async () => {
    setCarregando(true);
    setErro('');
    const ok = await onAtivar();
    setCarregando(false);
    if (!ok) setErro('Não foi possível ativar. Tente de novo ou toque em "Agora não".');
  };

  return (
    <View style={s.tela}>
      <View style={s.caixa}>
        <Text style={s.icone}>☝️</Text>
        <Text style={s.titulo}>Entrar com a digital?</Text>
        <Text style={s.texto}>
          Nos próximos acessos você entra só com a digital, sem digitar a master secret. A secret
          fica guardada no cofre do aparelho, protegida pela sua biometria.
        </Text>

        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        <Pressable
          onPress={ativar}
          disabled={carregando}
          style={({ pressed }) => [s.botao, pressed && { opacity: 0.85 }]}
        >
          {carregando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.botaoTexto}>Ativar login por digital</Text>
          )}
        </Pressable>
        <Pressable onPress={onDepois} disabled={carregando} style={s.link}>
          <Text style={s.linkTexto}>Agora não</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: cores.bg, justifyContent: 'center', padding: 24 },
    caixa: {
      width: '100%',
      maxWidth: 420,
      alignSelf: 'center',
      backgroundColor: cores.card,
      borderRadius: 16,
      padding: 24,
      borderWidth: 1,
      borderColor: cores.borda,
    },
    icone: { fontSize: 40, marginBottom: 8 },
    titulo: { fontSize: 22, fontWeight: '800', color: cores.texto },
    texto: { fontSize: 14, color: cores.suave, marginTop: 8, lineHeight: 20 },
    erro: { color: cores.ruim, marginTop: 12, fontSize: 14 },
    botao: {
      backgroundColor: cores.primaria,
      borderRadius: 10,
      paddingVertical: 14,
      alignItems: 'center',
      marginTop: 20,
    },
    botaoTexto: { color: '#fff', fontSize: 16, fontWeight: '700' },
    link: { alignItems: 'center', paddingVertical: 14 },
    linkTexto: { color: cores.primaria, fontWeight: '600' },
  }),
);
