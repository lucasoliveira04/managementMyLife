import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TelaBase from '../components/TelaBase';
import { Barra, Card, Linha } from '../components/ui';
import * as fs from '../services/firestore';
import type { Fonte, Lancamento, ReservaManual } from '../types';
import { resumosPorMes, totalGuardado, ultimosLancamentos } from '../utils/calc';
import { formatBRL, formatPct } from '../utils/money';
import { mesAtual, rotuloMes } from '../utils/mes';
import { cores } from '../theme';

interface Props {
  /** Abre a aba Mês no mês escolhido. */
  onAbrirMes: (mes: string) => void;
}

const MESES_NO_GRAFICO = 6;

function saudacao(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Boa madrugada';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function dataPorExtenso(): string {
  try {
    const t = new Date().toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return t.charAt(0).toUpperCase() + t.slice(1);
  } catch {
    return '';
  }
}

// Visao geral: nao mostra um mes so, e sim o panorama de todos os lancamentos.
export default function InicioScreen({ onAbrirMes }: Props) {
  const [fontes, setFontes] = useState<Fonte[] | null>(null);
  const [lancs, setLancs] = useState<Lancamento[] | null>(null);
  const [manuais, setManuais] = useState<ReservaManual[]>([]);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');
    const a = fs.ouvirFontes(setFontes, falha);
    const b = fs.ouvirTodosLancamentos(setLancs, falha);
    const c = fs.ouvirReservaManual(setManuais, falha);
    return () => {
      a();
      b();
      c();
    };
  }, []);

  const carregando = fontes === null || lancs === null;
  const meses = useMemo(
    () => resumosPorMes(fontes ?? [], lancs ?? [], mesAtual(), MESES_NO_GRAFICO),
    [fontes, lancs],
  );
  const recentes = useMemo(() => ultimosLancamentos(lancs ?? [], 5), [lancs]);
  const guardado = useMemo(() => totalGuardado(lancs ?? [], manuais), [lancs, manuais]);
  const gastoTotal = useMemo(() => (lancs ?? []).reduce((s, l) => s + l.valor, 0), [lancs]);
  const nomeFonte = (id: string) => fontes?.find((f) => f.id === id)?.nome ?? '—';
  const vazio = !carregando && (fontes?.length ?? 0) === 0 && (lancs?.length ?? 0) === 0;

  return (
    <TelaBase titulo={saudacao()} subtitulo={dataPorExtenso()}>
      {erro ? <Text style={s.erro}>{erro}</Text> : null}

      {carregando && !erro ? (
        <Text style={s.suave}>Carregando…</Text>
      ) : vazio ? (
        <Card titulo="Bem-vindo ao minhaVida">
          <Text style={s.texto}>
            Ainda não há nada por aqui. Abra a aba Mês, cadastre sua primeira fonte de renda e
            lance seus gastos. O panorama aparece nesta tela.
          </Text>
        </Card>
      ) : (
        <>
          <Card titulo="Visão geral">
            <Linha rotulo="Guardado na reserva" valor={formatBRL(guardado)} cor={cores.ok} forte />
            <Linha rotulo="Total já gasto" valor={formatBRL(gastoTotal)} />
            <Linha rotulo="Lançamentos" valor={String(lancs?.length ?? 0)} />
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
                    {m.temLancamentos ? formatBRL(m.gastos) : 'sem gastos'}
                  </Text>
                </View>
                <Barra
                  progresso={m.rendaComprometida}
                  cor={m.rendaComprometida > 1 ? cores.ruim : cores.primaria}
                />
                {m.temLancamentos && m.receitas > 0 ? (
                  <Text style={s.suave}>
                    {formatPct(m.rendaComprometida)} da renda ·{' '}
                    {m.saldo < 0 ? 'faltou' : 'sobrou'} {formatBRL(Math.abs(m.saldo))}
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
                  <Text style={s.itemValor}>{formatBRL(l.valor)}</Text>
                </Pressable>
              ))
            )}
          </Card>
        </>
      )}
    </TelaBase>
  );
}

const s = StyleSheet.create({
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
});
