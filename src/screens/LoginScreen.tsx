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
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { biometriaAtiva, lerCredencialComBiometria, type Credencial } from '../services/biometria';

import { criarEstilos, useCores } from '../theme';
const CHAVE_ULTIMO_EMAIL = 'minhavida.ultimo_email';

function mensagemDeErro(codigo?: string): string {
  switch (codigo) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/invalid-login-credentials':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos.';
    case 'auth/invalid-email':
      return 'E-mail inválido.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet.';
    default:
      return 'Não foi possível entrar. Tente novamente.';
  }
}

interface Props {
  /** Chamado quando o login com e-mail e senha digitados deu certo (para oferecer a digital). */
  onLoginComSenha?: (credencial: Credencial) => void;
}

export default function LoginScreen({ onLoginComSenha }: Props) {
  const s = useEstilos();
  const cores = useCores();
  const [email, setEmail] = useState('');
  const [secret, setSecret] = useState('');
  const [visivel, setVisivel] = useState(false);
  const [erro, setErro] = useState('');
  const [entrando, setEntrando] = useState(false);
  const [temDigital, setTemDigital] = useState(false);
  const [aviso, setAviso] = useState('');

  const entrarComDigital = async () => {
    setErro('');
    const guardada = await lerCredencialComBiometria();
    if (!guardada) {
      setErro('Não foi possível usar a digital. Digite o e-mail e a senha.');
      return;
    }
    setEntrando(true);
    try {
      await signInWithEmailAndPassword(auth, guardada.email, guardada.senha);
    } catch (e: any) {
      setErro(
        e?.code === 'auth/invalid-credential'
          ? 'A senha guardada não vale mais. Digite a nova.'
          : mensagemDeErro(e?.code),
      );
    } finally {
      setEntrando(false);
    }
  };

  useEffect(() => {
    AsyncStorage.getItem(CHAVE_ULTIMO_EMAIL)
      .then((v) => v && setEmail((atual) => atual || v))
      .catch(() => {});
    biometriaAtiva().then((ativa) => {
      setTemDigital(ativa);
      if (ativa) entrarComDigital();
    });
    // roda so ao abrir a tela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Manda por e-mail o link para criar uma senha nova. A resposta e a mesma exista a conta ou nao. */
  const esqueciASenha = async () => {
    const emailDigitado = email.trim().toLowerCase();
    setAviso('');
    if (!emailDigitado) {
      setErro('Digite o seu e-mail acima para receber o link de nova senha.');
      return;
    }
    setEntrando(true);
    setErro('');
    try {
      await sendPasswordResetEmail(auth, emailDigitado);
      setAviso('Se esse e-mail tiver conta, enviamos um link para criar uma nova senha. Olhe também o spam.');
    } catch (e: any) {
      setErro(
        e?.code === 'auth/invalid-email' || e?.code === 'auth/network-request-failed' || e?.code === 'auth/too-many-requests'
          ? mensagemDeErro(e.code)
          : 'Não foi possível enviar o e-mail agora. Tente novamente.',
      );
    } finally {
      setEntrando(false);
    }
  };

  const entrar = async () => {
    const emailDigitado = email.trim().toLowerCase();
    const digitada = secret.trim();
    if (!emailDigitado || !digitada || entrando) return;
    setEntrando(true);
    setErro('');
    try {
      await signInWithEmailAndPassword(auth, emailDigitado, digitada);
      AsyncStorage.setItem(CHAVE_ULTIMO_EMAIL, emailDigitado).catch(() => {});
      onLoginComSenha?.({ email: emailDigitado, senha: digitada });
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
        <Text style={s.subtitulo}>Entre com o e-mail e a senha que você recebeu</Text>

        <View style={[s.campoLinha, { marginBottom: 12 }]}>
          <TextInput
            style={s.input}
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              if (erro) setErro('');
              if (aviso) setAviso('');
            }}
            placeholder="E-mail"
            placeholderTextColor={cores.placeholder}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
          />
        </View>

        <View style={s.campoLinha}>
          <TextInput
            style={s.input}
            value={secret}
            onChangeText={(t) => {
              setSecret(t);
              if (erro) setErro('');
            }}
            placeholder="Senha"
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
        {aviso ? <Text style={s.aviso}>{aviso}</Text> : null}

        <Pressable
          onPress={entrar}
          disabled={!email || !secret || entrando}
          style={({ pressed }) => [
            s.botao,
            (!email || !secret || entrando) && s.botaoDesativado,
            pressed && { opacity: 0.85 },
          ]}
        >
          {entrando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.botaoTexto}>Entrar</Text>
          )}
        </Pressable>

        <Pressable onPress={esqueciASenha} disabled={entrando} style={s.link} accessibilityRole="button">
          <Text style={s.linkTexto}>Esqueci a senha</Text>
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
    aviso: { color: cores.ok, marginTop: 10, fontSize: 14, lineHeight: 20 },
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
