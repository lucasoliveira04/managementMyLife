import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TelaBase from '../components/TelaBase';
import BotaoOlho from '../components/BotaoOlho';
import { useBRL } from '../navigation/PrivacidadeContext';
import GastoModal, { type DadosGasto } from '../components/GastoModal';
import FormularioModal, { type CampoForm } from '../components/FormularioModal';
import { Barra, Botao, Card, Linha } from '../components/ui';
import * as fs from '../services/firestore';
import type { Cartao, CompraParcelada, Fonte } from '../types';
import { mesAtual, rotuloMes } from '../utils/mes';
import {
  adiarParcela,
  criarCronograma,
  resumoDaCompra,
  valoresDaCompra,
} from '../utils/parcelas';
import { criarEstilos, useCores } from '../theme';

const OPCOES_ADIAR = ['1 mês', '2 meses', '3 meses', '6 meses'];

const CAMPOS_ADIAR: CampoForm[] = [
  { chave: 'meses', rotulo: 'Adiar por quanto tempo?', tipo: 'opcoes', opcoes: OPCOES_ADIAR, obrigatorio: true },
  { chave: 'seguintes', rotulo: 'Adiar também as parcelas seguintes', tipo: 'sim_nao' },
];

// Compras parceladas, com adiamento de parcelas. Os cartoes ficam na aba Carteira.
export default function ParcelasScreen() {
  const s = useEstilos();
  const brl = useBRL();
  const cores = useCores();
  const hoje = mesAtual();
  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [cartoes, setCartoes] = useState<Cartao[] | null>(null);
  const [compras, setCompras] = useState<CompraParcelada[] | null>(null);
  const [erro, setErro] = useState('');

  const [novaCompra, setNovaCompra] = useState(false);
  const [aberta, setAberta] = useState<string | null>(null); // compra com o cronograma aberto
  const [adiando, setAdiando] = useState<{ compra: CompraParcelada; parcela: number } | null>(null);
  const [confirmaExcluir, setConfirmaExcluir] = useState<string | null>(null);


  useEffect(() => {
    const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');
    const a = fs.ouvirFontes(setFontes, falha);
    const b = fs.ouvirCartoes(setCartoes, falha);
    const c = fs.ouvirCompras(setCompras, falha);
    return () => {
      a();
      b();
      c();
    };
  }, []);

  const nomeCartao = (id?: string) => cartoes?.find((c) => c.id === id)?.nome;

  const ordenadas = useMemo(
    () =>
      [...(compras ?? [])].sort((a, b) => {
        const ra = resumoDaCompra(a, hoje);
        const rb = resumoDaCompra(b, hoje);
        // em aberto primeiro, depois pela proxima parcela
        if ((ra.restantes > 0) !== (rb.restantes > 0)) return ra.restantes > 0 ? -1 : 1;
        return (ra.proxima?.mes ?? '9').localeCompare(rb.proxima?.mes ?? '9');
      }),
    [compras, hoje],
  );

  const totais = useMemo(() => {
    let emAberto = 0;
    let doMes = 0;
    for (const c of compras ?? []) {
      emAberto += resumoDaCompra(c, hoje).valorRestante;
      c.mesesParcelas.forEach((m, i) => {
        if (m === hoje) doMes += valoresDaCompra(c)[i] ?? 0;
      });
    }
    return { emAberto, doMes };
  }, [compras, hoje]);

  const salvarCompra = async (d: DadosGasto) => {
    if (!d.parcelado) return;
    await fs.adicionarCompra({
      descricao: d.descricao,
      valorTotal: d.valor,
      parcelas: d.parcelado.parcelas,
      mesesParcelas: criarCronograma(d.parcelado.primeiroMes, d.parcelado.parcelas),
      fonteId: d.fonteId,
      cartaoId: d.parcelado.cartaoId,
      criadoEm: new Date().toISOString(),
    });
    setNovaCompra(false);
  };

  const confirmarAdiar = async (v: Record<string, string>) => {
    if (!adiando) return;
    const meses = parseInt(v.meses, 10) || 1;
    const novos = adiarParcela(adiando.compra.mesesParcelas, adiando.parcela, meses, v.seguintes === 'sim');
    await fs.atualizarCompra(adiando.compra.id, { mesesParcelas: novos });
    setAdiando(null);
  };

  const excluirCompra = async (id: string) => {
    await fs.removerCompra(id);
    setConfirmaExcluir(null);
    setAberta(null);
  };

  const carregando = cartoes === null || compras === null;

  return (
    <>
      <TelaBase titulo="Parcelas" subtitulo="Compras parceladas e adiamento de parcelas" acao={<BotaoOlho />}>
        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        {carregando && !erro ? (
          <Text style={s.suave}>Carregando…</Text>
        ) : (
          <>
            <Card titulo="Visão geral">
              <Linha rotulo={`Parcelas de ${rotuloMes(hoje)}`} valor={brl(totais.doMes)} />
              <Linha rotulo="Ainda a pagar" valor={brl(totais.emAberto)} forte />
            </Card>

            <Botao titulo="+ Nova compra parcelada" onPress={() => setNovaCompra(true)} />
            <View style={{ height: 14 }} />

            {ordenadas.length === 0 ? (
              <Card>
                <Text style={s.suave}>
                  Nenhuma compra parcelada. Toque em "+ Nova compra parcelada", ou ligue "Compra parcelada" ao
                  lançar um gasto no mês.
                </Text>
              </Card>
            ) : (
              ordenadas.map((c) => {
                const r = resumoDaCompra(c, hoje);
                const valores = valoresDaCompra(c);
                const cartao = nomeCartao(c.cartaoId);
                const expandida = aberta === c.id;
                return (
                  <Card key={c.id}>
                    <Pressable
                      onPress={() => setAberta(expandida ? null : c.id)}
                      accessibilityLabel={`${expandida ? 'Fechar' : 'Abrir'} parcelas de ${c.descricao}`}
                    >
                      <View style={s.topo}>
                        <View style={{ flex: 1 }}>
                          <Text style={s.nome}>{c.descricao}</Text>
                          <Text style={s.suave}>
                            {cartao ?? 'Sem cartão'} · {c.parcelas}x de {brl(valores[0] ?? 0)}
                          </Text>
                        </View>
                        <Text style={s.valor}>{brl(c.valorTotal)}</Text>
                      </View>
                      <Barra progresso={c.parcelas ? r.pagas / c.parcelas : 0} cor={cores.ok} />
                      <Text style={s.suave}>
                        {r.restantes === 0
                          ? `Quitada · ${c.parcelas} de ${c.parcelas} pagas`
                          : `${r.pagas} de ${c.parcelas} pagas · faltam ${brl(r.valorRestante)} · termina em ${rotuloMes(r.ultimoMes)}`}
                      </Text>
                    </Pressable>

                    {expandida ? (
                      <View style={s.cronograma}>
                        {c.mesesParcelas.map((m, i) => {
                          const paga = m < hoje;
                          return (
                            <View key={i} style={s.parcela}>
                              <View style={{ flex: 1 }}>
                                <Text style={[s.parcelaTxt, paga && { color: cores.suave }]}>
                                  {i + 1}/{c.parcelas} · {rotuloMes(m)}
                                </Text>
                                <Text style={s.suave}>{paga ? 'Paga' : m === hoje ? 'Neste mês' : 'A pagar'}</Text>
                              </View>
                              <Text style={[s.parcelaTxt, paga && { color: cores.suave }]}>
                                {brl(valores[i] ?? 0)}
                              </Text>
                              {!paga ? (
                                <Pressable
                                  onPress={() => setAdiando({ compra: c, parcela: i + 1 })}
                                  accessibilityLabel={`Adiar parcela ${i + 1} de ${c.descricao}`}
                                  style={s.adiar}
                                >
                                  <Text style={s.adiarTxt}>Adiar</Text>
                                </Pressable>
                              ) : null}
                            </View>
                          );
                        })}

                        {confirmaExcluir === c.id ? (
                          <View style={{ marginTop: 8 }}>
                            <Text style={s.suave}>
                              Excluir "{c.descricao}"? As parcelas somem de todos os meses. Não dá para desfazer.
                            </Text>
                            <Botao titulo="Sim, excluir" tipo="perigo" onPress={() => excluirCompra(c.id)} />
                            <Botao titulo="Não" tipo="suave" onPress={() => setConfirmaExcluir(null)} />
                          </View>
                        ) : (
                          <Pressable onPress={() => setConfirmaExcluir(c.id)} style={s.excluir}>
                            <Text style={s.excluirTxt}>Excluir compra</Text>
                          </Pressable>
                        )}
                      </View>
                    ) : null}
                  </Card>
                );
              })
            )}
          </>
        )}
      </TelaBase>

      <GastoModal
        visivel={novaCompra}
        fontes={fontes}
        cartoes={cartoes ?? []}
        parceladoInicial
        onSalvar={salvarCompra}
        onFechar={() => setNovaCompra(false)}
      />

      <FormularioModal
        visivel={!!adiando}
        titulo={adiando ? `Adiar parcela ${adiando.parcela}/${adiando.compra.parcelas}` : 'Adiar parcela'}
        campos={CAMPOS_ADIAR}
        inicial={{ meses: OPCOES_ADIAR[0], seguintes: 'sim' }}
        onSalvar={confirmarAdiar}
        onFechar={() => setAdiando(null)}
      />

    </>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    erro: { color: cores.ruim, marginBottom: 12, fontSize: 14 },
    suave: { color: cores.suave, fontSize: 13, marginTop: 2, lineHeight: 18 },
    topo: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 8 },
    nome: { color: cores.texto, fontSize: 16, fontWeight: '700' },
    valor: { color: cores.texto, fontSize: 16, fontWeight: '700' },
    cronograma: { marginTop: 12, borderTopWidth: 1, borderTopColor: cores.borda },
    parcela: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 9,
      borderBottomWidth: 1,
      borderBottomColor: cores.borda,
    },
    parcelaTxt: { color: cores.texto, fontSize: 14, fontWeight: '600' },
    adiar: {
      borderWidth: 1,
      borderColor: cores.primaria,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 5,
    },
    adiarTxt: { color: cores.primaria, fontSize: 13, fontWeight: '700' },
    excluir: { alignItems: 'center', paddingTop: 14 },
    excluirTxt: { color: cores.ruim, fontWeight: '700' },
  }),
);
