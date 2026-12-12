import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TelaBase from '../components/TelaBase';
import BotaoOlho from '../components/BotaoOlho';
import { useBRL } from '../navigation/PrivacidadeContext';
import { Barra, Card, Linha } from '../components/ui';
import * as fs from '../services/firestore';
import type { CompraParcelada, Fonte, Lancamento, ReservaManual } from '../types';
import { parcelasAte } from '../utils/parcelas';
import { resumosPorMes, totalGuardado, ultimosLancamentos } from '../utils/calc';
import { formatPct } from '../utils/money';
import { mesAtual, rotuloMes } from '../utils/mes';
import { criarEstilos, useCores } from '../theme';

interface Props {
  /** Abre a aba Mês no mês escolhido. */
  onAbrirMes: (mes: string) => void;
}

const MESES_NO_GRAFICO = 6;

// Resumo financeiro: nao mostra um mes so, e sim o panorama de todos os lancamentos.
export default function ResumoScreen({ onAbrirMes }: Props) {
  const s = useEstilos();
  const brl = useBRL();
  const cores = useCores();
  const [fontes, setFontes] = useState<Fonte[] | null>(null);
  const [lancs, setLancs] = useState<Lancamento[] | null>(null);
  const [compras, setCompras] = useState<CompraParcelada[]>([]);
  const [manuais, setManuais] = useState<ReservaManual[]>([]);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');
    const a = fs.ouvirFontes(setFontes, falha);
    const b = fs.ouvirTodosLancamentos(setLancs, falha);
    const c = fs.ouvirReservaManual(setManuais, falha);
    const d = fs.ouvirCompras(setCompras, falha);
    return () => {
      a();
      b();
      c();
      d();
    };
  }, []);

  // Parcelas ja cobradas (ate o mes atual) contam como gastos; as futuras ficam na aba Parcelas.
  const gastos = useMemo(
    () => (lancs === null ? null : [...lancs, ...parcelasAte(compras, mesAtual())]),
    [lancs, compras],
  );
  const carregando = fontes === null || gastos === null;
  const meses = useMemo(
    () => resumosPorMes(fontes ?? [], gastos ?? [], mesAtual(), MESES_NO_GRAFICO),
    [fontes, gastos],
  );
  const recentes = useMemo(() => ultimosLancamentos(gastos ?? [], 5), [gastos]);
  const guardado = useMemo(() => totalGuardado(lancs ?? [], manuais), [lancs, manuais]);
  const gastoTotal = useMemo(() => (gastos ?? []).reduce((s, l) => s + l.valor, 0), [gastos]);
  const nomeFonte = (id: string) => fontes?.find((f) => f.id === id)?.nome ?? '—';
  const vazio = !carregando && (fontes?.length ?? 0) === 0 && (gastos?.length ?? 0) === 0;

  return (
    <TelaBase titulo="Resumo" subtitulo="Visão geral das suas finanças" acao={<BotaoOlho />}>
      {erro ? <Text style={s.erro}>{erro}</Text> : null}

      {carregando && !erro ? (
        <Text style={s.suave}>Carregando…</Text>
      ) : vazio ? (
        <Card titulo="Bem-vindo ao Lucas Hub">
          <Text style={s.texto}>
            Ainda não há nada por aqui. Abra a aba Mês, cadastre sua primeira fonte de renda e
            lance seus gastos. O panorama aparece nesta tela.
          </Text>
        </Card>
      ) : (
        <>
          <Card titulo="Visão geral">
            <Linha rotulo="Guardado na reserva" valor={brl(guardado)} cor={cores.ok} forte />
            <Linha rotulo="Total já gasto" valor={brl(gastoTotal)} />
            <Linha rotulo="Lançamentos" valor={String(gastos?.length ?? 0)} />
          </Card>

          <Card titulo={`Últimos ${MESES_NO_GRAFICO} meses`}>
            {meses.map((m) => (
              <Pressable
                key={m.mes}
                onPress={() => onAbrirMes(m.mes)}
                accessibilityLabel={`Abrir ${rotuloMes(m.mes)}`}
                style={({ pressed }) => [s.mes, pressed && { backgroundColor: cores.bg }]}
              >
                <View style={s.mesTopo}>
                  <Text style={s.mesNome}>{rotuloMes(m.mes)}</Text>
                  <Text style={s.mesValor}>
                    {m.temLancamentos ? brl(m.gastos) : 'sem gastos'}
                  </Text>
                </View>
                <Barra
                  progresso={m.rendaComprometida}
                  cor={m.rendaComprometida > 1 ? cores.ruim : cores.primaria}
                />
                {m.temLancamentos && m.receitas > 0 ? (
                  <Text style={s.suave}>
                    {formatPct(m.rendaComprometida)} da renda ·{' '}
                    {m.saldo < 0 ? 'faltou' : 'sobrou'} {brl(Math.abs(m.saldo))}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </Card>

          <Card titulo="Últimos lançamentos">
            {recentes.length === 0 ? (
              <Text style={s.texto}>Nenhum gasto lançado ainda.</Text>
            ) : (
              recentes.map((l, i) => (
                <Pressable
                  key={l.id}
                  onPress={() => onAbrirMes(l.mes)}
                  style={[s.item, i === recentes.length - 1 && { borderBottomWidth: 0 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={s.itemNome}>{l.descricao}</Text>
                    <Text style={s.suave}>
                      {nomeFonte(l.fonteId)} · {rotuloMes(l.mes)}
                    </Text>
                  </View>
                  <Text style={s.itemValor}>{brl(l.valor)}</Text>
                </Pressable>
              ))
            )}
          </Card>
        </>
      )}
    </TelaBase>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    erro: { color: cores.ruim, marginBottom: 12, fontSize: 14 },
    suave: { color: cores.suave, fontSize: 12, marginTop: 2 },
    texto: { color: cores.suave, fontSize: 14, lineHeight: 20 },
    mes: { paddingVertical: 8, borderRadius: 8 },
    mesTopo: { flexDirection: 'row', justifyContent: 'space-between' },
    mesNome: { color: cores.texto, fontWeight: '700', fontSize: 14 },
    mesValor: { color: cores.texto, fontWeight: '600', fontSize: 14 },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      gap: 12,
      borderBottomWidth: 1,
      borderBottomColor: cores.borda,
    },
    itemNome: { color: cores.texto, fontSize: 15, fontWeight: '600' },
    itemValor: { color: cores.texto, fontSize: 15, fontWeight: '700' },
  }),
);
