import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';
import { biometriaAtiva, lerSecretComBiometria } from '../services/biometria';

import { criarEstilos, useCores } from '../theme';
// E-mail fixo do unico usuario do app; a "master secret" e a senha dele.
const LOGIN_EMAIL = process.env.EXPO_PUBLIC_LOGIN_EMAIL ?? 'master@minhavida.app';

function mensagemDeErro(codigo?: string): string {
  switch (codigo) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/invalid-login-credentials':
    case 'auth/user-not-found':
      return 'Master secret incorreta.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet.';
    default:
      return 'Não foi possível entrar. Tente novamente.';
  }
}

interface Props {
  /** Chamado quando o login com a secret digitada deu certo (para oferecer a digital). */
  onLoginComSecret?: (secret: string) => void;
}

export default function LoginScreen({ onLoginComSecret }: Props) {
  const s = useEstilos();
  const cores = useCores();
  const [secret, setSecret] = useState('');
  const [visivel, setVisivel] = useState(false);
  const [erro, setErro] = useState('');
  const [entrando, setEntrando] = useState(false);
  const [temDigital, setTemDigital] = useState(false);

  const entrarComDigital = async () => {
    setErro('');
    const guardada = await lerSecretComBiometria();
    if (!guardada) {
      setErro('Não foi possível usar a digital. Digite a master secret.');
      return;
    }
    setEntrando(true);
    try {
      await signInWithEmailAndPassword(auth, LOGIN_EMAIL, guardada);
    } catch (e: any) {
      setErro(
        e?.code === 'auth/invalid-credential'
          ? 'A master secret guardada não vale mais. Digite a nova.'
          : mensagemDeErro(e?.code),
      );
    } finally {
      setEntrando(false);
    }
  };

  useEffect(() => {
    biometriaAtiva().then((ativa) => {
      setTemDigital(ativa);
      if (ativa) entrarComDigital();
    });
    // roda so ao abrir a tela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entrar = async () => {
    const digitada = secret.trim();
    if (!digitada || entrando) return;
    setEntrando(true);
    setErro('');
    try {
      await signInWithEmailAndPassword(auth, LOGIN_EMAIL, digitada);
      onLoginComSecret?.(digitada);
    } catch (e: any) {
      setErro(mensagemDeErro(e?.code));
    } finally {
      setEntrando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={s.tela}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={s.caixa}>
        <Text style={s.titulo}>Lucas Hub</Text>
        <Text style={s.subtitulo}>Digite a master secret para entrar</Text>

        <View style={s.campoLinha}>
          <TextInput
            style={s.input}
            value={secret}
            onChangeText={(t) => {
              setSecret(t);
              if (erro) setErro('');
            }}
            placeholder="Master secret"
            placeholderTextColor={cores.placeholder}
            secureTextEntry={!visivel}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            textContentType="password"
            onSubmitEditing={entrar}
            returnKeyType="go"
          />
          <Pressable onPress={() => setVisivel((v) => !v)} hitSlop={8}>
            <Text style={s.mostrar}>{visivel ? 'Ocultar' : 'Mostrar'}</Text>
          </Pressable>
        </View>

        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        <Pressable
          onPress={entrar}
          disabled={!secret || entrando}
          style={({ pressed }) => [
            s.botao,
            (!secret || entrando) && s.botaoDesativado,
            pressed && { opacity: 0.85 },
          ]}
        >
          {entrando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.botaoTexto}>Entrar</Text>
          )}
        </Pressable>

        {temDigital ? (
          <Pressable onPress={entrarComDigital} disabled={entrando} style={s.link}>
            <Text style={s.linkTexto}>☝️ Entrar com a digital</Text>
          </Pressable>
        ) : null}
      </View>
    </KeyboardAvoidingView>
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
    titulo: { fontSize: 28, fontWeight: '800', color: cores.texto },
    subtitulo: { fontSize: 14, color: cores.suave, marginTop: 4, marginBottom: 20 },
    campoLinha: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: cores.borda,
      borderRadius: 10,
      paddingHorizontal: 12,
    },
    input: { flex: 1, paddingVertical: 12, fontSize: 16, color: cores.texto },
    mostrar: { color: cores.primaria, fontWeight: '600', marginLeft: 8 },
    erro: { color: cores.ruim, marginTop: 10, fontSize: 14 },
    botao: {
      backgroundColor: cores.primaria,
      borderRadius: 10,
      paddingVertical: 14,
      alignItems: 'center',
      marginTop: 18,
    },
    botaoDesativado: { backgroundColor: cores.primariaDesativada },
    botaoTexto: { color: '#fff', fontSize: 16, fontWeight: '700' },
    link: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
    linkTexto: { color: cores.primaria, fontWeight: '600', fontSize: 15 },
  }),
);
