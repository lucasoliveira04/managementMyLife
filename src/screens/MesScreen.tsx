import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import * as fs from '../services/firestore';
import type { Fonte, Lancamento } from '../types';
import { resumoDoMes } from '../utils/calc';
import { formatBRL, formatPct } from '../utils/money';
import { deslocarMes, mesAtual, rotuloMes } from '../utils/mes';
import { Barra, Botao, Card, Linha, cores } from '../components/ui';

interface Props {
  mes: string;
  setMes: (m: string) => void;
  onNovo: (editar?: Lancamento) => void;
}

export default function MesScreen({ mes, setMes, onNovo }: Props) {
  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [lancs, setLancs] = useState<Lancamento[]>([]);
  const [receitas, setReceitas] = useState<Record<string, number>>({});

  useEffect(() => fs.ouvirFontes(setFontes), []);
  useEffect(() => fs.ouvirLancamentos(mes, setLancs), [mes]);
  useEffect(() => fs.ouvirReceitasMes(mes, setReceitas), [mes]);

  const r = useMemo(() => resumoDoMes(fontes, lancs, receitas), [fontes, lancs, receitas]);
  const nomeFonte = (id: string) => fontes.find((f) => f.id === id)?.nome ?? '?';

  const copiarRecorrentes = async () => {
    const anteriores = await new Promise<Lancamento[]>((res) => {
      const un = fs.ouvirLancamentos(deslocarMes(mes, -1), (l) => {
        un();
        res(l);
      });
    });
    const novos = anteriores.filter(
      (a) =>
        a.recorrente && !lancs.some((l) => l.descricao === a.descricao && l.fonteId === a.fonteId),
    );
    if (!novos.length) return Alert.alert('Recorrentes', 'Nada novo para copiar.');
    await Promise.all(
      novos.map(({ id: _id, ...resto }) => fs.adicionarLancamento({ ...resto, mes, reserva: false })),
    );
  };

  const confirmarExcluir = (l: Lancamento) =>
    Alert.alert('Excluir', `Excluir "${l.descricao}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => fs.removerLancamento(l.id) },
    ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} style={{ backgroundColor: cores.bg }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        }}
      >
        <Pressable onPress={() => setMes(deslocarMes(mes, -1))}>
          <Text style={{ fontSize: 24, color: cores.primaria }}>{'<'}</Text>
        </Pressable>
        <Pressable onPress={() => setMes(mesAtual())}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: cores.texto }}>
            {rotuloMes(mes)}
          </Text>
        </Pressable>
        <Pressable onPress={() => setMes(deslocarMes(mes, 1))}>
          <Text style={{ fontSize: 24, color: cores.primaria }}>{'>'}</Text>
        </Pressable>
      </View>

      <Card titulo="Resumo do mês">
        <Linha rotulo="Receitas" valor={formatBRL(r.receitas)} />
        <Linha rotulo="Gastos" valor={formatBRL(r.gastos)} />
        <Linha
          rotulo="Saldo restante"
          valor={formatBRL(r.saldo)}
          cor={r.saldo < 0 ? cores.ruim : cores.ok}
        />
        <Linha rotulo="Renda comprometida" valor={formatPct(r.rendaComprometida)} />
        <Barra
          progresso={r.rendaComprometida}
          cor={r.rendaComprometida > 1 ? cores.ruim : cores.primaria}
        />
        <Linha rotulo="Guardado na reserva" valor={formatBRL(r.guardadoNoMes)} />
      </Card>

      <Card titulo="Saldo por origem">
        {r.porFonte.length === 0 && (
          <Text style={{ color: cores.suave }}>Cadastre suas fontes de renda em Config.</Text>
        )}
        {r.porFonte.map((f) => (
          <View key={f.fonte.id} style={{ marginBottom: 8 }}>
            <Text style={{ fontWeight: '700', color: cores.texto }}>{f.fonte.nome}</Text>
            <Linha
              rotulo={`Receita ${formatBRL(f.receita)} - Gasto ${formatBRL(f.gasto)}`}
              valor={formatBRL(f.sobrou)}
              cor={f.sobrou < 0 ? cores.ruim : cores.ok}
            />
          </View>
        ))}
      </Card>

      <Botao titulo="+ Novo gasto" onPress={() => onNovo()} />
      <Botao titulo="Copiar recorrentes do mês anterior" tipo="suave" onPress={copiarRecorrentes} />

      <Card titulo={`Lançamentos (${lancs.length})`}>
        {[...lancs]
          .sort((a, b) => b.valor - a.valor)
          .map((l) => (
            <Pressable
              key={l.id}
              onPress={() => onNovo(l)}
              onLongPress={() => confirmarExcluir(l)}
              style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: cores.borda }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: cores.texto, fontSize: 15, flex: 1 }}>
                  {l.descricao}
                  {l.reserva ? ' [reserva]' : ''}
                  {l.recorrente ? ' [recorrente]' : ''}
                </Text>
                <Text style={{ color: cores.texto, fontWeight: '600' }}>{formatBRL(l.valor)}</Text>
              </View>
              <Text style={{ color: cores.suave, fontSize: 12 }}>
                {nomeFonte(l.fonteId)} - {formatPct(r.gastos > 0 ? l.valor / r.gastos : 0)} do total
              </Text>
            </Pressable>
          ))}
        {lancs.length > 0 && (
          <Text style={{ color: cores.suave, fontSize: 12, marginTop: 8 }}>
            Toque para editar, segure para excluir
          </Text>
        )}
      </Card>
    </ScrollView>
  );
}
