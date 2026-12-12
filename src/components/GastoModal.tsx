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
import type { Cartao, Fonte, Lancamento } from '../types';
import { centavosParaTexto, formatBRL, parseBRL } from '../utils/money';
import { criarEstilos } from '../theme';
import { deslocarMes, mesAtual, rotuloMes } from '../utils/mes';
import { dividirParcelas, primeiroMesDaCompra } from '../utils/parcelas';
import { Botao, Campo, Chip } from './ui';

export interface DadosGasto {
  descricao: string;
  valor: number;
  fonteId: string;
  reserva: boolean;
  recorrente: boolean;
  /** Preenchido quando e uma compra parcelada: `valor` passa a ser o valor total. */
  parcelado?: { parcelas: number; cartaoId?: string; primeiroMes: string };
}

interface Props {
  visivel: boolean;
  fontes: Fonte[];
  cartoes?: Cartao[];
  /** Abre ja com "Compra parcelada" ligado. */
  parceladoInicial?: boolean;
  /** Mes aberto na tela; a 1a parcela pode cair nele ou no seguinte. */
  mes?: string;
  /** Se informado, o formulario edita este gasto; senao cria um novo. */
  editando?: Lancamento | null;
  onSalvar: (dados: DadosGasto) => Promise<void>;
  onExcluir?: () => Promise<void>;
  onFechar: () => void;
}

export default function GastoModal({
  visivel,
  fontes,
  cartoes = [],
  parceladoInicial = false,
  mes = mesAtual(),
  editando,
  onSalvar,
  onExcluir,
  onFechar,
}: Props) {
  const s = useEstilos();
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [fonteId, setFonteId] = useState('');
  const [reserva, setReserva] = useState(false);
  const [recorrente, setRecorrente] = useState(false);
  const [parcelado, setParcelado] = useState(false);
  const [qtdParcelas, setQtdParcelas] = useState('');
  const [cartaoId, setCartaoId] = useState('');
  const [primeiroMes, setPrimeiroMes] = useState(mes);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [confirmaExcluir, setConfirmaExcluir] = useState(false);

  // Reinicia o formulario sempre que o modal abre.
  useEffect(() => {
    if (!visivel) return;
    setDescricao(editando?.descricao ?? '');
    setValor(editando ? centavosParaTexto(editando.valor) : '');
    setFonteId(editando?.fonteId ?? fontes[0]?.id ?? '');
    setReserva(editando?.reserva ?? false);
    setRecorrente(editando?.recorrente ?? false);
    setParcelado(parceladoInicial && !editando);
    setQtdParcelas('');
    setCartaoId('');
    setPrimeiroMes(mes);
    setErro('');
    setSalvando(false);
    setConfirmaExcluir(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visivel, editando, fontes]);

  const centavos = parseBRL(valor);
  const n = Math.floor(Number(qtdParcelas.replace(/\D/g, '')) || 0);
  const parcelasValidas = n >= 2 && n <= 60;
  const valoresParcelas = parcelado && parcelasValidas ? dividirParcelas(centavos, n) : [];

  /** Ao escolher o cartao, sugere o mes da fatura conforme o dia de fechamento. */
  const escolherCartao = (id: string) => {
    setCartaoId(id);
    const c = cartoes.find((x) => x.id === id);
    if (mes === mesAtual()) setPrimeiroMes(primeiroMesDaCompra(new Date(), c?.diaFechamento));
  };

  const salvar = async () => {
    if (!descricao.trim()) return setErro('Informe o nome do gasto.');
    if (centavos <= 0) return setErro('Informe um valor maior que zero.');
    if (!fonteId) return setErro('Escolha a origem do gasto.');
    const ehParcelado = parcelado && !editando;
    if (ehParcelado && !parcelasValidas) return setErro('Informe entre 2 e 60 parcelas.');
    setSalvando(true);
    setErro('');
    try {
      await onSalvar({
        descricao: descricao.trim(),
        valor: centavos,
        fonteId,
        reserva: ehParcelado ? false : reserva,
        recorrente: ehParcelado ? false : recorrente,
        ...(ehParcelado
          ? { parcelado: { parcelas: n, cartaoId: cartaoId || undefined, primeiroMes } }
          : {}),
      });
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
      <KeyboardAvoidingView
        style={s.fundo}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={s.toque} onPress={onFechar} />
        <View style={s.folha}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={s.titulo}>{editando ? 'Editar gasto' : parcelado ? 'Nova compra parcelada' : 'Novo gasto'}</Text>

            <Campo rotulo="Gasto" value={descricao} onChangeText={setDescricao} placeholder="Ex.: Internet" />
            <Campo
              rotulo={parcelado && !editando ? 'Valor total da compra (R$)' : 'Valor (R$)'}
              value={valor}
              onChangeText={setValor}
              keyboardType="decimal-pad"
              placeholder="0,00"
            />
            {centavos > 0 ? (
              <Text style={s.previa}>
                {valoresParcelas.length
                  ? `${n}x de ${formatBRL(valoresParcelas[0])}${
                      valoresParcelas[n - 1] !== valoresParcelas[0]
                        ? ` (última ${formatBRL(valoresParcelas[n - 1])})`
                        : ''
                    }`
                  : formatBRL(centavos)}
              </Text>
            ) : null}

            <Text style={s.rotulo}>Origem</Text>
            <View style={s.chips}>
              {fontes.map((f) => (
                <Chip key={f.id} texto={f.nome} ativo={fonteId === f.id} onPress={() => setFonteId(f.id)} />
              ))}
            </View>

            {!editando ? (
              <View style={s.opcao}>
                <View style={{ flex: 1 }}>
                  <Text style={s.opcaoTitulo}>Compra parcelada?</Text>
                  <Text style={s.opcaoAjuda}>As parcelas entram automaticamente nos próximos meses.</Text>
                </View>
                <Switch value={parcelado} onValueChange={setParcelado} accessibilityLabel="Compra parcelada" />
              </View>
            ) : null}

            {parcelado && !editando ? (
              <>
                <Campo
                  rotulo="Quantidade de parcelas"
                  value={qtdParcelas}
                  onChangeText={setQtdParcelas}
                  keyboardType="number-pad"
                  placeholder="Ex.: 6"
                />
                <Text style={s.rotulo}>Cartão</Text>
                <View style={s.chips}>
                  <Chip texto="Sem cartão" ativo={!cartaoId} onPress={() => escolherCartao('')} />
                  {cartoes.map((c) => (
                    <Chip key={c.id} texto={c.nome} ativo={cartaoId === c.id} onPress={() => escolherCartao(c.id)} />
                  ))}
                </View>
                {cartoes.length === 0 ? (
                  <Text style={s.opcaoAjuda}>Cadastre seus cartões na aba Parcelas para relacionar a compra.</Text>
                ) : null}
                <Text style={s.rotulo}>Primeira parcela em</Text>
                <View style={s.chips}>
                  {[mes, deslocarMes(mes, 1)].map((m) => (
                    <Chip key={m} texto={rotuloMes(m)} ativo={primeiroMes === m} onPress={() => setPrimeiroMes(m)} />
                  ))}
                </View>
              </>
            ) : null}

            {!parcelado || editando ? (
              <>
            <View style={s.opcao}>
              <View style={{ flex: 1 }}>
                <Text style={s.opcaoTitulo}>Vai para a reserva?</Text>
                <Text style={s.opcaoAjuda}>O valor sai do saldo da origem e soma na Reserva.</Text>
              </View>
              <Switch value={reserva} onValueChange={setReserva} />
            </View>
            <View style={s.opcao}>
              <View style={{ flex: 1 }}>
                <Text style={s.opcaoTitulo}>Recorrente</Text>
                <Text style={s.opcaoAjuda}>Pode ser copiado para o próximo mês.</Text>
              </View>
              <Switch value={recorrente} onValueChange={setRecorrente} />
            </View>
              </>
            ) : null}

            {erro ? <Text style={s.erro}>{erro}</Text> : null}

            <Botao titulo={salvando ? 'Salvando…' : 'Salvar'} onPress={salvar} desativado={salvando} />
            <Botao titulo="Cancelar" tipo="suave" onPress={onFechar} desativado={salvando} />

            {editando && onExcluir ? (
              confirmaExcluir ? (
                <View style={s.confirma}>
                  <Text style={s.confirmaTxt}>Excluir "{editando.descricao}"? Não dá para desfazer.</Text>
                  <Botao titulo="Sim, excluir" tipo="perigo" onPress={excluir} desativado={salvando} />
                  <Botao titulo="Não" tipo="suave" onPress={() => setConfirmaExcluir(false)} />
                </View>
              ) : (
                <Pressable onPress={() => setConfirmaExcluir(true)} style={s.excluir}>
                  <Text style={s.excluirTxt}>Excluir gasto</Text>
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
    previa: { color: cores.suave, marginTop: -8, marginBottom: 12, fontSize: 13 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
    opcao: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12 },
    opcaoTitulo: { color: cores.texto, fontSize: 15, fontWeight: '600' },
    opcaoAjuda: { color: cores.suave, fontSize: 12, marginTop: 2 },
    erro: { color: cores.ruim, marginVertical: 8, fontSize: 14 },
    excluir: { alignItems: 'center', paddingVertical: 14 },
    excluirTxt: { color: cores.ruim, fontWeight: '700' },
    confirma: { marginTop: 8 },
    confirmaTxt: { color: cores.texto, marginBottom: 8, fontSize: 14 },
  }),
);
