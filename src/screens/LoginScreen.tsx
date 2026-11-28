import React, { useState } from 'react';
import { Alert, SafeAreaView, Text, View } from 'react-native';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';
import { Botao, Campo, cores } from '../components/ui';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  const entrar = async (criar: boolean) => {
    try {
      if (criar) await createUserWithEmailAndPassword(auth, email.trim(), senha);
      else await signInWithEmailAndPassword(auth, email.trim(), senha);
    } catch (e: any) {
      Alert.alert('Erro', e?.message ?? 'Falha ao autenticar');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: cores.bg, justifyContent: 'center' }}>
      <View style={{ padding: 24 }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: cores.texto, marginBottom: 24 }}>
          minhaVida
        </Text>
        <Campo
          rotulo="E-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Campo rotulo="Senha" value={senha} onChangeText={setSenha} secureTextEntry />
        <Botao titulo="Entrar" onPress={() => entrar(false)} />
        <Botao titulo="Criar conta" tipo="suave" onPress={() => entrar(true)} />
      </View>
    </SafeAreaView>
  );
}
