import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import * as Updates from 'expo-updates';
import TelaBase from '../components/TelaBase';
import ConvitesCard from '../components/ConvitesCard';
import { Botao, Card, Linha } from '../components/ui';
import * as fs from '../services/firestore';
import { criarEstilos, useCores, useTema } from '../theme';

interface Props {
  digitalAtiva: boolean;
  onDesativarDigital: () => void;
  onSair: () => void;
  /** E-mail da conta conectada. */
  email?: string;
  /** So o dono do app: mostra a area de convidados. */
  admin?: boolean;
}

export default function ConfigScreen({ digitalAtiva, onDesativarDigital, onSair, email, admin }: Props) {
  const s = useEstilos();
  const cores = useCores();
  const { escuro, definirEscuro } = useTema();
  const [verificando, setVerificando] = useState(false);
  const [statusUpdate, setStatusUpdate] = useState('');
  const [testando, setTestando] = useState(false);
  const [statusConexao, setStatusConexao] = useState('');

  // As atualizacoes OTA so existem no app instalado (build), nao no Expo Go nem na web.
  const ativo = Platform.OS !== 'web' && Updates.isEnabled;
  const versao = Updates.updateId ? `OTA ${Updates.updateId.slice(0, 8)}` : 'versão de fábrica';

  const verificar = async () => {
    setVerificando(true);
    setStatusUpdate('');
    try {
      const r = await Updates.checkForUpdateAsync();
      if (r.isAvailable) {
        setStatusUpdate('Baixando a atualização…');
        await Updates.fetchUpdateAsync();
        setStatusUpdate('Atualização instalada. Reiniciando…');
        await Updates.reloadAsync();
      } else {
        setStatusUpdate('Você já está na versão mais recente.');
      }
    } catch {
      setStatusUpdate('Não foi possível verificar. Verifique a conexão.');
    } finally {
      setVerificando(false);
    }
  };

  const testarConexao = async () => {
    setTestando(true);
    setStatusConexao('');
    const r = await fs.testarConexao();
    setStatusConexao(
      r.ok
        ? `Conectado ao banco (${r.ms} ms).`
        : `Sem conexão com o banco. Código: ${r.codigo}.`,
    );
    setTestando(false);
  };

  return (
    <TelaBase titulo="Configurações">
      <Card titulo="Aparência">
        <View style={s.linha}>
          <View style={{ flex: 1 }}>
            <Text style={s.rotulo}>Tema escuro</Text>
            <Text style={s.ajuda}>
              {escuro ? 'Ativado. Fundo escuro em todo o app.' : 'Desativado. O app usa o tema claro.'}
            </Text>
          </View>
          <Switch
            value={escuro}
            onValueChange={definirEscuro}
            accessibilityLabel="Tema escuro"
            trackColor={{ false: cores.borda, true: cores.primaria }}
            thumbColor="#fff"
          />
        </View>
      </Card>

      {admin ? <ConvitesCard /> : null}

      <Card titulo="Segurança">
        {email ? <Linha rotulo="Conta" valor={email} /> : null}
        <View style={s.linha}>
          <View style={{ flex: 1 }}>
            <Text style={s.rotulo}>Login por digital</Text>
            <Text style={s.ajuda}>
              {digitalAtiva ? 'Ativado neste aparelho' : 'Desativado. Ative ao entrar com e-mail e senha.'}
            </Text>
          </View>
          {digitalAtiva ? (
            <Pressable onPress={onDesativarDigital} hitSlop={8}>
              <Text style={s.acao}>Desativar</Text>
            </Pressable>
          ) : null}
        </View>
      </Card>

      <Card titulo="Atualizações do app">
        {ativo ? (
          <>
            <Linha rotulo="Versão em uso" valor={versao} />
            <Linha rotulo="Canal" valor={Updates.channel ?? '—'} />
            <Botao
              titulo={verificando ? 'Verificando…' : 'Verificar atualizações'}
              tipo="suave"
              onPress={verificar}
              desativado={verificando}
            />
            {statusUpdate ? <Text style={s.ajuda}>{statusUpdate}</Text> : null}
            <Text style={s.nota}>
              O app também procura atualizações sozinho ao abrir e aplica na abertura seguinte.
            </Text>
          </>
        ) : (
          <Text style={s.ajuda}>
            As atualizações automáticas só funcionam no app instalado (APK), não no Expo Go nem no
            navegador.
          </Text>
        )}
      </Card>

      <Card titulo="Conexão com o banco">
        <Text style={s.ajuda}>
          Se as telas aparecem vazias, teste se o app consegue falar com o servidor.
        </Text>
        <Botao
          titulo={testando ? 'Testando…' : 'Testar conexão'}
          tipo="suave"
          onPress={testarConexao}
          desativado={testando}
        />
        {statusConexao ? <Text style={s.ajuda}>{statusConexao}</Text> : null}
      </Card>

      <Pressable onPress={onSair} style={({ pressed }) => [s.sair, pressed && { opacity: 0.85 }]}>
        <Text style={s.sairTexto}>Sair</Text>
      </Pressable>
    </TelaBase>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    linha: { flexDirection: 'row', alignItems: 'center' },
    rotulo: { fontSize: 15, fontWeight: '600', color: cores.texto },
    ajuda: { fontSize: 13, color: cores.suave, marginTop: 4, lineHeight: 18 },
    nota: { fontSize: 12, color: cores.suave, marginTop: 8, lineHeight: 17 },
    acao: { color: cores.primaria, fontWeight: '700' },
    sair: {
      backgroundColor: cores.ruim,
      borderRadius: 10,
      paddingVertical: 14,
      alignItems: 'center',
    },
    sairTexto: { color: '#fff', fontWeight: '700', fontSize: 15 },
  }),
);
