import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { signOut } from 'firebase/auth';
import { auth } from './src/config/firebase';
import { useAuth } from './src/hooks/useAuth';
import { ehAdmin } from './src/config/admin';
import { ProvedorTema, criarEstilos, useTema } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
import BiometriaOfertaScreen from './src/screens/BiometriaOfertaScreen';
import BloqueioScreen from './src/screens/BloqueioScreen';
import AppNavigator from './src/navigation/AppNavigator';
import {
  ativarBiometria,
  biometriaAtiva,
  biometriaDisponivel,
  type Credencial,
  desativarBiometria,
} from './src/services/biometria';

/** Raiz: o tema escolhido (claro/escuro) vale para todo o app. */
export default function App() {
  return (
    <ProvedorTema>
      <Conteudo />
    </ProvedorTema>
  );
}

function Conteudo() {
  const s = useEstilos();
  const { escuro } = useTema();
  const { user, carregando } = useAuth();

  // Digital ativa => ao abrir o app com sessao salva, pede a digital antes de mostrar o app.
  const [bloqueado, setBloqueado] = useState<boolean | null>(null);
  const [digitalAtiva, setDigitalAtiva] = useState(false);
  // E-mail e senha digitados agora no login: so existem na memoria ate a pessoa responder a oferta.
  const [credencialRecente, setCredencialRecente] = useState<Credencial | null>(null);
  const [podeOferecer, setPodeOferecer] = useState(false);

  useEffect(() => {
    biometriaAtiva().then((ativa) => {
      setDigitalAtiva(ativa);
      setBloqueado(ativa);
    });
  }, []);

  const aoLogarComSenha = useCallback(async (credencial: Credencial) => {
    const [disponivel, ativa] = await Promise.all([biometriaDisponivel(), biometriaAtiva()]);
    if (disponivel && !ativa) {
      setCredencialRecente(credencial);
      setPodeOferecer(true);
    }
  }, []);

  const ativarDigital = useCallback(async () => {
    if (!credencialRecente) return false;
    const ok = await ativarBiometria(credencialRecente);
    if (ok) {
      setDigitalAtiva(true);
      setCredencialRecente(null);
      setPodeOferecer(false);
    }
    return ok;
  }, [credencialRecente]);

  const dispensarOferta = useCallback(() => {
    setCredencialRecente(null);
    setPodeOferecer(false);
  }, []);

  const sair = async () => {
    setCredencialRecente(null);
    setPodeOferecer(false);
    await signOut(auth);
  };

  const desativarDigital = async () => {
    await desativarBiometria();
    setDigitalAtiva(false);
  };

  if (carregando || bloqueado === null) {
    return (
      <View style={s.centro}>
        <ActivityIndicator />
      </View>
    );
  }

  let tela: React.ReactNode;
  if (!user) {
    tela = <LoginScreen onLoginComSenha={aoLogarComSenha} />;
  } else if (bloqueado) {
    tela = (
      <BloqueioScreen
        onDesbloquear={() => setBloqueado(false)}
        onUsarSenha={async () => {
          setBloqueado(false);
          await signOut(auth);
        }}
      />
    );
  } else if (podeOferecer) {
    tela = <BiometriaOfertaScreen onAtivar={ativarDigital} onDepois={dispensarOferta} />;
  } else {
    tela = (
      <AppNavigator
        digitalAtiva={digitalAtiva}
        onDesativarDigital={desativarDigital}
        onSair={sair}
        email={user.email ?? undefined}
        admin={ehAdmin(user.uid)}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={escuro ? 'light' : 'dark'} />
      {tela}
    </SafeAreaProvider>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    centro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.bg },
  }),
);
