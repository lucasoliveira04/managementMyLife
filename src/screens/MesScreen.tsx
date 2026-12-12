import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SeletorMes from '../components/SeletorMes';
import TelaBase from '../components/TelaBase';
import BotaoOlho from '../components/BotaoOlho';
import { useBRL } from '../navigation/PrivacidadeContext';
import GastoModal, { type DadosGasto } from '../components/GastoModal';
import { Barra, Botao, Campo, Card, Linha } from '../components/ui';
import * as fs from '../services/firestore';
import type { Cartao, CompraParcelada, Fonte, Lancamento } from '../types';
import { resumoDoMes } from '../utils/calc';
import { formatPct, parseBRL } from '../utils/money';
import { deslocarMes, rotuloMes } from '../utils/mes';
import { criarCronograma, parcelasDoMes } from '../utils/parcelas';
import { criarEstilos, useCores } from '../theme';

// Aba mensal da planilha (ex.: "Nov.2026"): resumo, saldo por origem e gastos do mes.
interface Props {
  mes: string;
  setMes: (mes: string) => void;
  /** Abre a aba Parcelas (para ver/adiar a compra de uma parcela). */
  onAbrirParcelas?: () => void;
}

export default function MesScreen({ mes, setMes, onAbrirParcelas }: Props) {
  const s = useEstilos();
  const brl = useBRL();
  const cores = useCores();
  const [fontes, setFontes] = useState<Fonte[] | null>(null);
  const [lancs, setLancs] = useState<Lancamento[] | null>(null);
  const [compras, setCompras] = useState<CompraParcelada[]>([]);
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [receitas, setReceitas] = useState<Record<string, number>>({});
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Lancamento | null>(null);

  const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');

  useEffect(() => fs.ouvirFontes(setFontes, falha), []);
  useEffect(() => {
    const a = fs.ouvirCompras(setCompras, falha);
    const b = fs.ouvirCartoes(setCartoes, falha);
    return () => {
      a();
      b();
    };
  }, []);
  useEffect(() => {
    setLancs(null);
    setErro('');
    const a = fs.ouvirLancamentos(mes, setLancs, falha);
    const b = fs.ouvirReceitasMes(mes, setReceitas, falha);
    return () => {
      a();
      b();
    };
  }, [mes]);

  // As parcelas do mes entram como gastos (nao editaveis aqui; ver aba Parcelas).
  const todos = useMemo(
    () => (lancs === null ? null : [...lancs, ...parcelasDoMes(compras, mes)]),
    [lancs, compras, mes],
  );
  const resumo = useMemo(
    () => resumoDoMes(fontes ?? [], todos ?? [], receitas),
    [fontes, todos, receitas],
  );
  const nomeFonte = (id: string) => fontes?.find((f) => f.id === id)?.nome ?? '—';
  const carregando = fontes === null || todos === null;

  // Ordem de lancamento (do mais antigo ao mais novo), como na planilha.
  const lista = useMemo(
    () => [...(todos ?? [])].sort((a, b) => (a.data ?? '').localeCompare(b.data ?? '')),
    [todos],
  );

  const abrirNovo = () => {
    setEditando(null);
    setModalAberto(true);
  };
  const abrirEdicao = (l: Lancamento) => {
    setEditando(l);
    setModalAberto(true);
  };
  const fechar = () => setModalAberto(false);

  const salvar = async (d: DadosGasto) => {
    if (editando) {
      const { parcelado: _p, ...dados } = d;
      await fs.atualizarLancamento(editando.id, dados);
    } else if (d.parcelado) {
      await fs.adicionarCompra({
        descricao: d.descricao,
        valorTotal: d.valor,
        parcelas: d.parcelado.parcelas,
        mesesParcelas: criarCronograma(d.parcelado.primeiroMes, d.parcelado.parcelas),
        fonteId: d.fonteId,
        cartaoId: d.parcelado.cartaoId,
        criadoEm: new Date().toISOString(),
      });
    } else {
      const { parcelado: _p, ...dados } = d;
      await fs.adicionarLancamento({ ...dados, mes, data: new Date().toISOString() });
    }
    fechar();
  };

  const excluir = async () => {
    if (editando) await fs.removerLancamento(editando.id);
    fechar();
  };

  const copiar = async () => {
    setAviso('');
    try {
      const n = await fs.copiarRecorrentes(mes, deslocarMes(mes, -1), lancs ?? []);
      setAviso(
        n === 0
          ? `Nenhum gasto recorrente novo em ${rotuloMes(deslocarMes(mes, -1))}.`
          : `${n} gasto${n > 1 ? 's' : ''} copiado${n > 1 ? 's' : ''} de ${rotuloMes(deslocarMes(mes, -1))}.`,
      );
    } catch {
      setAviso('Não foi possível copiar os recorrentes.');
    }
  };

  return (
    <>
      <TelaBase titulo="Gestão do mês" subtitulo="Resumo, saldo por origem e gastos" acao={<BotaoOlho />}>
        <SeletorMes mes={mes} onMudar={setMes} />

        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        {carregando && !erro ? (
          <Text style={s.carregando}>Carregando…</Text>
        ) : fontes && fontes.length === 0 ? (
          <PrimeiraFonte />
        ) : (
          <>
            <Card titulo="Resumo geral do mês">
              <Linha rotulo="Total de receitas" valor={brl(resumo.receitas)} />
              <Linha rotulo="Total de gastos" valor={brl(resumo.gastos)} />
              <Linha
                rotulo="Saldo total restante"
                valor={brl(resumo.saldo)}
                cor={resumo.saldo < 0 ? cores.ruim : cores.ok}
                forte
              />
              <Linha rotulo="Renda comprometida" valor={formatPct(resumo.rendaComprometida)} />
              <Barra
                progresso={resumo.rendaComprometida}
                cor={resumo.rendaComprometida > 1 ? cores.ruim : cores.primaria}
              />
              <Linha rotulo="Guardado na reserva" valor={brl(resumo.guardadoNaReserva)} />
            </Card>

            <Card titulo="Saldo por origem">
              {resumo.porFonte.map((f) => (
                <View key={f.fonte.id} style={s.origem}>
                  <Text style={s.origemNome}>{f.fonte.nome}</Text>
                  <Linha rotulo="Receita" valor={brl(f.receita)} />
                  <Linha rotulo="Gasto" valor={brl(f.gasto)} />
                  <Linha
                    rotulo="Sobrou"
                    valor={brl(f.sobrou)}
                    cor={f.sobrou < 0 ? cores.ruim : cores.ok}
                    forte
                  />
                </View>
              ))}
              <View style={s.totalLinha}>
                <Linha rotulo="Total sobrou" valor={brl(resumo.saldo)} forte />
              </View>
            </Card>

            <Botao titulo="+ Novo gasto" onPress={abrirNovo} />
            <Botao titulo="Copiar recorrentes do mês anterior" tipo="suave" onPress={copiar} />
            {aviso ? <Text style={s.aviso}>{aviso}</Text> : null}

            <View style={{ height: 14 }} />
            <Card titulo={`Lançamentos de gastos · ${rotuloMes(mes)} (${lista.length})`}>
              {lista.length === 0 ? (
                <Text style={s.vazio}>Nenhum gasto neste mês. Toque em "+ Novo gasto".</Text>
              ) : (
                lista.map((l, i) => (
                  <Pressable
                    key={l.id}
                    onPress={() => (l.compraId ? onAbrirParcelas?.() : abrirEdicao(l))}
                    accessibilityLabel={l.compraId ? `Ver parcelas de ${l.descricao}` : `Editar ${l.descricao}`}
                    style={({ pressed }) => [
                      s.item,
                      i === lista.length - 1 && { borderBottomWidth: 0 },
                      pressed && { backgroundColor: cores.bg },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={s.itemNome}>{l.descricao}</Text>
                      <Text style={s.itemSub}>
                        {nomeFonte(l.fonteId)} ·{' '}
                        {formatPct(resumo.gastos > 0 ? l.valor / resumo.gastos : 0)} do total
                      </Text>
                      {l.reserva || l.recorrente || l.compraId ? (
                        <View style={s.tags}>
                          {l.compraId ? <Tag texto={`Parcela ${l.parcela}/${l.parcelas}`} icone="card" /> : null}
                          {l.reserva ? <Tag texto="Reserva" icone="shield-checkmark" /> : null}
                          {l.recorrente ? <Tag texto="Recorrente" icone="repeat" /> : null}
                        </View>
                      ) : null}
                    </View>
                    <Text style={s.itemValor}>{brl(l.valor)}</Text>
                  </Pressable>
                ))
              )}
            </Card>
          </>
        )}
      </TelaBase>

      <GastoModal
        visivel={modalAberto}
        fontes={fontes ?? []}
        cartoes={cartoes}
        mes={mes}
        editando={editando}
        onSalvar={salvar}
        onExcluir={editando ? excluir : undefined}
        onFechar={fechar}
      />
    </>
  );
}

function Tag({ texto, icone }: { texto: string; icone: React.ComponentProps<typeof Ionicons>['name'] }) {
  const s = useEstilos();
  const cores = useCores();
  return (
    <View style={s.tag}>
      <Ionicons name={icone} size={11} color={cores.primaria} />
      <Text style={s.tagTxt}>{texto}</Text>
    </View>
  );
}

/** Estado vazio: sem fontes de renda nao ha como calcular saldo por origem. */
function PrimeiraFonte() {
  const s = useEstilos();
  const [nome, setNome] = useState('');
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState('');

  const criar = async () => {
    if (!nome.trim()) return setErro('Informe o nome da fonte (ex.: Salário).');
    setErro('');
    try {
      await fs.adicionarFonte({ nome: nome.trim(), tipo: 'Renda', valorPadrao: parseBRL(valor) });
      setNome('');
      setValor('');
    } catch {
      setErro('Não foi possível salvar.');
    }
  };

  return (
    <Card titulo="Comece cadastrando uma fonte de renda">
      <Text style={s.vazio}>
        Cada gasto sai de uma origem, como Salário ou Vale. Cadastre a primeira para começar; as outras
        entram na aba Lançamentos.
      </Text>
      <View style={{ height: 12 }} />
      <Campo rotulo="Nome" value={nome} onChangeText={setNome} placeholder="Ex.: Salário" />
      <Campo
        rotulo="Valor mensal (R$)"
        value={valor}
        onChangeText={setValor}
        keyboardType="decimal-pad"
        placeholder="0,00"
      />
      {erro ? <Text style={s.erro}>{erro}</Text> : null}
      <Botao titulo="Adicionar fonte" onPress={criar} />
    </Card>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    erro: { color: cores.ruim, marginBottom: 12, fontSize: 14 },
    aviso: { color: cores.suave, fontSize: 13, textAlign: 'center', marginTop: 4 },
    carregando: { color: cores.suave, textAlign: 'center', marginTop: 24 },
    vazio: { color: cores.suave, fontSize: 14, lineHeight: 20 },
    origem: { marginBottom: 12 },
    origemNome: { fontWeight: '700', color: cores.texto, marginBottom: 2 },
    totalLinha: { borderTopWidth: 1, borderTopColor: cores.borda, paddingTop: 6 },
    item: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 10,
      gap: 12,
      borderBottomWidth: 1,
      borderBottomColor: cores.borda,
    },
    itemNome: { color: cores.texto, fontSize: 15, fontWeight: '600' },
    itemSub: { color: cores.suave, fontSize: 12, marginTop: 2 },
    itemValor: { color: cores.texto, fontSize: 15, fontWeight: '700' },
    tags: { flexDirection: 'row', gap: 6, marginTop: 6 },
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      backgroundColor: cores.destaqueFundo,
      borderRadius: 10,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    tagTxt: { color: cores.primaria, fontSize: 11, fontWeight: '600' },
  }),
);
