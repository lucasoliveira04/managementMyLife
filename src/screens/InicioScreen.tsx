import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TelaBase from '../components/TelaBase';
import { criarEstilos, useCores } from '../theme';
import { dataPorExtenso, saudacao } from '../utils/saudacao';

type IconeNome = React.ComponentProps<typeof Ionicons>['name'];

interface Props {
  onAbrirFinanceiro: () => void;
  onAbrirCarreira: () => void;
  onAbrirAFazeres: () => void;
  onAbrirConfig: () => void;
}

// Tela inicial: escolhe a área do app. Cada área tem a sua própria navegação.
export default function InicioScreen({
  onAbrirFinanceiro,
  onAbrirCarreira,
  onAbrirAFazeres,
  onAbrirConfig,
}: Props) {
  const s = useEstilos();
  const cores = useCores();
  return (
    <TelaBase
      titulo={saudacao()}
      subtitulo={dataPorExtenso()}
      acao={
        <Pressable
          onPress={onAbrirConfig}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Configurações"
          style={s.engrenagem}
        >
          <Ionicons name="settings-outline" size={24} color={cores.suave} />
        </Pressable>
      }
    >
      <Text style={s.pergunta}>O que você quer acompanhar?</Text>

      <Opcao
        icone="wallet"
        titulo="Financeiro"
        descricao="Mês, lançamentos e reserva de emergência"
        cor={cores.primaria}
        onPress={onAbrirFinanceiro}
      />
      <Opcao
        icone="checkbox"
        titulo="A fazeres"
        descricao="Calendário do dia, da semana e do mês com suas tarefas"
        cor={cores.ok}
        onPress={onAbrirAFazeres}
      />
      <Opcao
        icone="briefcase"
        titulo="Carreira"
        descricao="Currículo, LinkedIn e experiências"
        cor={cores.carreira}
        onPress={onAbrirCarreira}
      />
    </TelaBase>
  );
}

function Opcao({
  icone,
  titulo,
  descricao,
  cor,
  onPress,
  emBreve,
}: {
  icone: IconeNome;
  titulo: string;
  descricao: string;
  cor: string;
  onPress: () => void;
  emBreve?: boolean;
}) {
  const s = useEstilos();
  const cores = useCores();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      style={({ pressed }) => [s.opcao, pressed && { opacity: 0.85 }]}
    >
      <View style={[s.icone, { backgroundColor: cor }]}>
        <Ionicons name={icone} size={28} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <View style={s.tituloLinha}>
          <Text style={s.opcaoTitulo}>{titulo}</Text>
          {emBreve ? (
            <View style={s.selo}>
              <Text style={s.seloTexto}>Em breve</Text>
            </View>
          ) : null}
        </View>
        {!emBreve ? <Text style={s.opcaoDescricao}>{descricao}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={22} color={cores.suave} />
    </Pressable>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    engrenagem: { padding: 4 },
    pergunta: { fontSize: 15, color: cores.suave, marginBottom: 12 },
    opcao: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: cores.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: cores.borda,
      padding: 18,
      marginBottom: 14,
    },
    icone: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    tituloLinha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    opcaoTitulo: { fontSize: 19, fontWeight: '800', color: cores.texto },
    opcaoDescricao: { fontSize: 13, color: cores.suave, marginTop: 3, lineHeight: 18 },
    selo: { backgroundColor: cores.seloFundo, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
    seloTexto: { color: cores.seloTexto, fontSize: 11, fontWeight: '700' },
  }),
);
