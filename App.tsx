import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { signOut } from 'firebase/auth';
import { auth } from './src/config/firebase';
import { useAuth } from './src/hooks/useAuth';
import { ProvedorTema, criarEstilos, useTema } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
import BiometriaOfertaScreen from './src/screens/BiometriaOfertaScreen';
import BloqueioScreen from './src/screens/BloqueioScreen';
import AppNavigator from './src/navigation/AppNavigator';
import {
  ativarBiometria,
  biometriaAtiva,
  biometriaDisponivel,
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
  // Secret digitada agora no login: so existe na memoria ate a pessoa responder a oferta.
  const [secretRecente, setSecretRecente] = useState<string | null>(null);
  const [podeOferecer, setPodeOferecer] = useState(false);

  useEffect(() => {
    biometriaAtiva().then((ativa) => {
      setDigitalAtiva(ativa);
      setBloqueado(ativa);
    });
  }, []);

  const aoLogarComSecret = useCallback(async (secret: string) => {
    const [disponivel, ativa] = await Promise.all([biometriaDisponivel(), biometriaAtiva()]);
    if (disponivel && !ativa) {
      setSecretRecente(secret);
      setPodeOferecer(true);
    }
  }, []);

  const ativarDigital = useCallback(async () => {
    if (!secretRecente) return false;
    const ok = await ativarBiometria(secretRecente);
    if (ok) {
      setDigitalAtiva(true);
      setSecretRecente(null);
      setPodeOferecer(false);
    }
    return ok;
  }, [secretRecente]);

  const dispensarOferta = useCallback(() => {
    setSecretRecente(null);
    setPodeOferecer(false);
  }, []);

  const sair = async () => {
    setSecretRecente(null);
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
    tela = <LoginScreen onLoginComSecret={aoLogarComSecret} />;
  } else if (bloqueado) {
    tela = (
      <BloqueioScreen
        onDesbloquear={() => setBloqueado(false)}
        onUsarSecret={async () => {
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
