import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Tarefa } from '../types';
import { formatarData, hojeISO, rotuloDiaCompleto, somarDias } from '../utils/data';
import { criarEstilos, useCores } from '../theme';
import { Botao, Campo, Chip } from './ui';

interface Props {
  visivel: boolean;
  /** Se informado, edita esta tarefa; senão cria uma nova. */
  tarefa?: Tarefa | null;
  /** Data sugerida para uma tarefa nova. */
  dataInicial: string;
  onSalvar: (dados: { titulo: string; data: string }) => Promise<void>;
  onExcluir?: () => Promise<void>;
  onFechar: () => void;
}

/** Folha para criar/editar uma tarefa: texto + dia (sem seletor nativo, só botões). */
export default function TarefaModal({ visivel, tarefa, dataInicial, onSalvar, onExcluir, onFechar }: Props) {
  const s = useEstilos();
  const cores = useCores();
  const [titulo, setTitulo] = useState('');
  const [data, setData] = useState(dataInicial);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [confirma, setConfirma] = useState(false);

  // Reinicia o formulário só quando o modal abre.
  useEffect(() => {
    if (!visivel) return;
    setTitulo(tarefa?.titulo ?? '');
    setData(tarefa?.data ?? dataInicial);
    setErro('');
    setSalvando(false);
    setConfirma(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visivel]);

  const salvar = async () => {
    if (!titulo.trim()) return setErro('Escreva o que você precisa fazer.');
    setSalvando(true);
    setErro('');
    try {
      await onSalvar({ titulo: titulo.trim(), data });
    } catch {
      setErro('Não foi possível salvar. Verifique a conexão.');
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!onExcluir) return;
    setSalvando(true);
    try {
      await onExcluir();
    } catch {
      setErro('Não foi possível excluir.');
      setSalvando(false);
    }
  };

  const hoje = hojeISO();

  return (
    <Modal visible={visivel} animationType="slide" transparent onRequestClose={onFechar}>
      <KeyboardAvoidingView style={s.fundo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={s.toque} onPress={onFechar} />
        <View style={s.folha}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={s.titulo}>{tarefa ? 'Editar tarefa' : 'Nova tarefa'}</Text>

            <Campo
              rotulo="O que fazer"
              value={titulo}
              onChangeText={setTitulo}
              placeholder="Ex.: Pagar o cartão"
              autoFocus
            />

            <Text style={s.rotulo}>Dia</Text>
            <View style={s.dia}>
              <Pressable onPress={() => setData(somarDias(data, -1))} hitSlop={10} accessibilityLabel="Dia anterior">
                <Ionicons name="chevron-back" size={24} color={cores.primaria} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={s.diaTexto}>{formatarData(data)}</Text>
                <Text style={s.diaSub}>{rotuloDiaCompleto(data)}</Text>
              </View>
              <Pressable onPress={() => setData(somarDias(data, 1))} hitSlop={10} accessibilityLabel="Próximo dia">
                <Ionicons name="chevron-forward" size={24} color={cores.primaria} />
              </Pressable>
            </View>
            <View style={s.atalhos}>
              <Chip texto="Hoje" ativo={data === hoje} onPress={() => setData(hoje)} />
              <Chip texto="Amanhã" ativo={data === somarDias(hoje, 1)} onPress={() => setData(somarDias(hoje, 1))} />
            </View>

            {erro ? <Text style={s.erro}>{erro}</Text> : null}
            <Botao titulo={salvando ? 'Salvando…' : 'Salvar'} onPress={salvar} desativado={salvando} />
            <Botao titulo="Cancelar" tipo="suave" onPress={onFechar} desativado={salvando} />

            {tarefa && onExcluir ? (
              confirma ? (
                <View style={{ marginTop: 8 }}>
                  <Text style={s.confirmaTxt}>Excluir "{tarefa.titulo}"? Não dá para desfazer.</Text>
                  <Botao titulo="Sim, excluir" tipo="perigo" onPress={excluir} desativado={salvando} />
                  <Botao titulo="Não" tipo="suave" onPress={() => setConfirma(false)} />
                </View>
              ) : (
                <Pressable onPress={() => setConfirma(true)} style={s.excluir} accessibilityRole="button">
                  <Text style={s.excluirTxt}>Excluir tarefa</Text>
                </Pressable>
              )
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    fundo: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
    toque: { flex: 1 },
    folha: {
      backgroundColor: cores.bg,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: 20,
      maxHeight: '90%',
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
    },
    titulo: { fontSize: 20, fontWeight: '800', color: cores.texto, marginBottom: 16 },
    rotulo: { color: cores.suave, fontSize: 14, marginBottom: 6 },
    dia: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: cores.card,
      borderWidth: 1,
      borderColor: cores.borda,
      borderRadius: 12,
      padding: 12,
      marginBottom: 10,
    },
    diaTexto: { fontSize: 18, fontWeight: '700', color: cores.texto, textAlign: 'center' },
    diaSub: { fontSize: 12, color: cores.suave, textAlign: 'center', marginTop: 2 },
    atalhos: { flexDirection: 'row', marginBottom: 6 },
    erro: { color: cores.ruim, marginVertical: 8, fontSize: 14 },
    excluir: { alignItems: 'center', paddingVertical: 14 },
    excluirTxt: { color: cores.ruim, fontWeight: '700' },
    confirmaTxt: { color: cores.texto, marginBottom: 8, fontSize: 14 },
  }),
);
