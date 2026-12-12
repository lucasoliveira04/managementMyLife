import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { criarEstilos, useCores } from '../theme';
import { textoParaMes } from '../utils/carreira';
import { parseBRL } from '../utils/money';
import { Botao, Campo, Chip } from './ui';

/** Lance de `onSalvar` para mostrar uma mensagem especifica no formulario (em vez da generica). */
export class ErroDeFormulario extends Error {}

export interface CampoForm {
  chave: string;
  rotulo: string;
  /**
   * texto | dinheiro | multilinha (texto longo) | mes (MM/AAAA) |
   * opcoes (escolher uma de `opcoes`) | sim_nao (interruptor; guarda "sim" ou "").
   */
  tipo: 'texto' | 'dinheiro' | 'multilinha' | 'mes' | 'opcoes' | 'sim_nao';
  placeholder?: string;
  /** Texto obrigatório / dinheiro maior que zero / opção escolhida. */
  obrigatorio?: boolean;
  /** Para o tipo "opcoes". */
  opcoes?: string[];
  /** Altura mínima do campo "multilinha" (padrão 110). */
  altura?: number;
  /** Esconde o campo conforme os valores atuais (ex.: "Fim" some quando "Trabalho atual"). */
  ocultoSe?: (valores: Record<string, string>) => boolean;
}

interface Props {
  visivel: boolean;
  titulo: string;
  campos: CampoForm[];
  /** Valores iniciais (texto) por chave; vazio = cadastro novo. */
  inicial?: Record<string, string>;
  onSalvar: (valores: Record<string, string>) => Promise<void>;
  /** Validação própria (entre campos). Devolva a mensagem de erro ou null. */
  validar?: (valores: Record<string, string>) => string | null;
  /** Se informado, mostra "Excluir" (com confirmação). */
  onExcluir?: () => Promise<void>;
  /** Se informado, a exclusão fica bloqueada e este motivo é exibido. */
  bloqueioExcluir?: string;
  onFechar: () => void;
}

/** Folha de formulário genérica (nome, valor, datas, textos longos...). */
export default function FormularioModal({
  visivel,
  titulo,
  campos,
  inicial,
  onSalvar,
  validar,
  onExcluir,
  bloqueioExcluir,
  onFechar,
}: Props) {
  const s = useEstilos();
  const cores = useCores();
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

  const mudar = (chave: string, v: string) => setValores((atual) => ({ ...atual, [chave]: v }));

  const salvar = async () => {
    for (const c of campos) {
      if (c.ocultoSe?.(valores)) continue;
      const v = (valores[c.chave] ?? '').trim();
      if (c.obrigatorio && (c.tipo === 'texto' || c.tipo === 'multilinha' || c.tipo === 'opcoes') && !v) {
        return setErro(`Informe: ${c.rotulo}.`);
      }
      if (c.obrigatorio && c.tipo === 'dinheiro' && parseBRL(v) <= 0) {
        return setErro(`Informe um valor maior que zero em: ${c.rotulo}.`);
      }
      if (c.tipo === 'mes') {
        if (c.obrigatorio && !v) return setErro(`Informe: ${c.rotulo}.`);
        if (v && !textoParaMes(v)) return setErro(`${c.rotulo}: use o formato MM/AAAA (ex.: 03/2023).`);
      }
    }
    const problema = validar?.(valores);
    if (problema) return setErro(problema);

    setSalvando(true);
    setErro('');
    try {
      await onSalvar(valores);
    } catch (e) {
      setErro(e instanceof ErroDeFormulario ? e.message : 'Não foi possível salvar. Verifique a conexão.');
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

  const campo = (c: CampoForm) => {
    if (c.ocultoSe?.(valores)) return null;
    const v = valores[c.chave] ?? '';
    if (c.tipo === 'sim_nao') {
      return (
        <View key={c.chave} style={s.simNao}>
          <Text style={s.simNaoTexto}>{c.rotulo}</Text>
          <Switch
            value={v === 'sim'}
            onValueChange={(on) => mudar(c.chave, on ? 'sim' : '')}
            accessibilityLabel={c.rotulo}
            trackColor={{ false: cores.borda, true: cores.primaria }}
            thumbColor="#fff"
          />
        </View>
      );
    }
    if (c.tipo === 'opcoes') {
      return (
        <View key={c.chave} style={{ marginBottom: 14 }}>
          <Text style={s.rotulo}>{c.rotulo}</Text>
          <View style={s.opcoes}>
            {(c.opcoes ?? []).map((o) => (
              <Chip key={o} texto={o} ativo={v === o} onPress={() => mudar(c.chave, v === o ? '' : o)} />
            ))}
          </View>
        </View>
      );
    }
    return (
      <Campo
        key={c.chave}
        rotulo={c.rotulo}
        value={v}
        onChangeText={(t) => mudar(c.chave, t)}
        keyboardType={
          c.tipo === 'dinheiro' ? 'decimal-pad' : c.tipo === 'mes' ? 'numbers-and-punctuation' : 'default'
        }
        placeholder={c.tipo === 'mes' ? (c.placeholder ?? 'MM/AAAA') : c.placeholder}
        multiline={c.tipo === 'multilinha'}
        style={c.tipo === 'multilinha' ? [s.multilinha, c.altura ? { minHeight: c.altura } : null] : undefined}
        autoCapitalize={c.tipo === 'mes' ? 'none' : undefined}
      />
    );
  };

  return (
    <Modal visible={visivel} animationType="slide" transparent onRequestClose={onFechar}>
      <KeyboardAvoidingView style={s.fundo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={s.toque} onPress={onFechar} />
        <View style={s.folha}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={s.titulo}>{titulo}</Text>
            {campos.map(campo)}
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
    rotulo: { color: cores.suave, fontSize: 14, marginBottom: 6 },
    opcoes: { flexDirection: 'row', flexWrap: 'wrap' },
    multilinha: { minHeight: 110, textAlignVertical: 'top' },
    simNao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
    simNaoTexto: { color: cores.texto, fontSize: 15, flex: 1 },
    erro: { color: cores.ruim, marginVertical: 8, fontSize: 14 },
    excluir: { alignItems: 'center', paddingVertical: 14 },
    excluirTxt: { color: cores.ruim, fontWeight: '700' },
    confirmaTxt: { color: cores.texto, marginBottom: 8, fontSize: 14 },
    bloqueio: { color: cores.suave, fontSize: 13, textAlign: 'center', marginTop: 12 },
  }),
);
