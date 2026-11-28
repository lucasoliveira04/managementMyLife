import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TelaBase from '../components/TelaBase';
import { cores } from '../theme';

interface Props {
  digitalAtiva: boolean;
  onDesativarDigital: () => void;
  onSair: () => void;
}

export default function ConfigScreen({ digitalAtiva, onDesativarDigital, onSair }: Props) {
  return (
    <TelaBase titulo="Configurações">
      <View style={s.card}>
        <Text style={s.cardTitulo}>Segurança</Text>
        <View style={s.linha}>
          <View style={{ flex: 1 }}>
            <Text style={s.rotulo}>Login por digital</Text>
            <Text style={s.ajuda}>
              {digitalAtiva ? 'Ativado neste aparelho' : 'Desativado. Ative ao entrar com a master secret.'}
            </Text>
          </View>
          {digitalAtiva ? (
            <Pressable onPress={onDesativarDigital} hitSlop={8}>
              <Text style={s.acao}>Desativar</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <Pressable onPress={onSair} style={({ pressed }) => [s.sair, pressed && { opacity: 0.85 }]}>
        <Text style={s.sairTexto}>Sair</Text>
      </Pressable>
    </TelaBase>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: cores.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: 16,
    marginBottom: 16,
  },
  cardTitulo: {
    fontSize: 12,
    fontWeight: '700',
    color: cores.suave,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  linha: { flexDirection: 'row', alignItems: 'center' },
  rotulo: { fontSize: 15, fontWeight: '600', color: cores.texto },
  ajuda: { fontSize: 13, color: cores.suave, marginTop: 2 },
  acao: { color: cores.primaria, fontWeight: '700' },
  sair: {
    backgroundColor: cores.ruim,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  sairTexto: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
