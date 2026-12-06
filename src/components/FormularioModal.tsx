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
import { criarEstilos } from '../theme';
import { parseBRL } from '../utils/money';
import { Botao, Campo } from './ui';

export interface CampoForm {
  chave: string;
  rotulo: string;
  tipo: 'texto' | 'dinheiro';
  placeholder?: string;
  /** Texto obrigatório / dinheiro maior que zero. */
  obrigatorio?: boolean;
}

interface Props {
  visivel: boolean;
  titulo: string;
  campos: CampoForm[];
  /** Valores iniciais (texto) por chave; vazio = cadastro novo. */
  inicial?: Record<string, string>;
  onSalvar: (valores: Record<string, string>) => Promise<void>;
  /** Se informado, mostra "Excluir" (com confirmação). */
  onExcluir?: () => Promise<void>;
  /** Se informado, a exclusão fica bloqueada e este motivo é exibido. */
  bloqueioExcluir?: string;
  onFechar: () => void;
}

/** Folha de formulário simples (nome, valor...) usada para fontes e gastos essenciais. */
export default function FormularioModal({
  visivel,
  titulo,
  campos,
  inicial,
  onSalvar,
  onExcluir,
  bloqueioExcluir,
  onFechar,
}: Props) {
  const s = useEstilos();
  const [valores, setValores] = useState<Record<string, string>>({});
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [confirma, setConfirma] = useState(false);

  // Reinicia o formulário só quando o modal abre.
  useEffect(() => {
    if (!visivel) return;
    setValores(Object.fromEntries(campos.map((c) => [c.chave, inicial?.[c.chave] ?? ''])));
    setErro('');
    setSalvando(false);
    setConfirma(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visivel]);

  const salvar = async () => {
    for (const c of campos) {
      const v = (valores[c.chave] ?? '').trim();
      if (c.obrigatorio && c.tipo === 'texto' && !v) return setErro(`Informe: ${c.rotulo}.`);
      if (c.obrigatorio && c.tipo === 'dinheiro' && parseBRL(v) <= 0) {
        return setErro(`Informe um valor maior que zero em: ${c.rotulo}.`);
      }
    }
    setSalvando(true);
    setErro('');
    try {
      await onSalvar(valores);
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

  return (
    <Modal visible={visivel} animationType="slide" transparent onRequestClose={onFechar}>
      <KeyboardAvoidingView style={s.fundo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={s.toque} onPress={onFechar} />
        <View style={s.folha}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={s.titulo}>{titulo}</Text>
            {campos.map((c) => (
              <Campo
                key={c.chave}
                rotulo={c.rotulo}
                value={valores[c.chave] ?? ''}
                onChangeText={(t) => setValores((v) => ({ ...v, [c.chave]: t }))}
                keyboardType={c.tipo === 'dinheiro' ? 'decimal-pad' : 'default'}
                placeholder={c.placeholder}
              />
            ))}
            {erro ? <Text style={s.erro}>{erro}</Text> : null}
            <Botao titulo={salvando ? 'Salvando…' : 'Salvar'} onPress={salvar} desativado={salvando} />
            <Botao titulo="Cancelar" tipo="suave" onPress={onFechar} desativado={salvando} />

            {onExcluir ? (
              bloqueioExcluir ? (
                <Text style={s.bloqueio}>{bloqueioExcluir}</Text>
              ) : confirma ? (
                <View style={{ marginTop: 8 }}>
                  <Text style={s.confirmaTxt}>Excluir? Não dá para desfazer.</Text>
                  <Botao titulo="Sim, excluir" tipo="perigo" onPress={excluir} desativado={salvando} />
                  <Botao titulo="Não" tipo="suave" onPress={() => setConfirma(false)} />
                </View>
              ) : (
                <Pressable onPress={() => setConfirma(true)} style={s.excluir}>
                  <Text style={s.excluirTxt}>Excluir</Text>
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
    erro: { color: cores.ruim, marginVertical: 8, fontSize: 14 },
    excluir: { alignItems: 'center', paddingVertical: 14 },
    excluirTxt: { color: cores.ruim, fontWeight: '700' },
    confirmaTxt: { color: cores.texto, marginBottom: 8, fontSize: 14 },
    bloqueio: { color: cores.suave, fontSize: 13, textAlign: 'center', marginTop: 12 },
  }),
);
