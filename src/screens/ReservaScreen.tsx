import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as fs from '../services/firestore';
import type { Essencial, Lancamento, ReservaManual } from '../types';
import { resumoReserva } from '../utils/calc';
import { formatBRL, formatPct, parseBRL } from '../utils/money';
import { Barra, Botao, Campo, Card, Linha, cores } from '../components/ui';
import { mesAtual } from '../utils/mes';

export default function ReservaScreen() {
  const [lancs, setLancs] = useState<Lancamento[]>([]);
  const [manuais, setManuais] = useState<ReservaManual[]>([]);
  const [essenciais, setEssenciais] = useState<Essencial[]>([]);
  const [meta, setMeta] = useState(6);
  const [aporte, setAporte] = useState('');
  const [nomeEss, setNomeEss] = useState('');
  const [valorEss, setValorEss] = useState('');

  useEffect(() => fs.ouvirTodosLancamentosReserva(setLancs), []);
  useEffect(() => fs.ouvirReservaManual(setManuais), []);
  useEffect(() => fs.ouvirEssenciais(setEssenciais), []);
  useEffect(() => fs.ouvirConfig((c) => setMeta(c.metaReservaMeses)), []);

  const r = useMemo(
    () => resumoReserva(lancs, manuais, essenciais, meta),
    [lancs, manuais, essenciais, meta],
  );

  const cobertura =
    r.coberturaMeses === null
      ? 'Cadastre os essenciais'
      : `${r.coberturaMeses.toFixed(1).replace('.', ',')} meses (${Math.round(r.coberturaDias ?? 0)} dias)`;

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} style={{ backgroundColor: cores.bg }}>
      <Card titulo="Reserva de emergência">
        <Linha rotulo="Total guardado" valor={formatBRL(r.totalGuardado)} cor={cores.ok} />
        <Linha rotulo="Gasto essencial mensal" valor={formatBRL(r.essencialMensal)} />
        <Linha rotulo={`Meta (${r.metaMeses} meses)`} valor={formatBRL(r.metaValor)} />
        <Linha rotulo="Falta para a meta" valor={formatBRL(r.falta)} />
        <Linha rotulo="Cobertura atual" valor={cobertura} />
        <Barra progresso={r.progresso} cor={cores.ok} />
        <Text style={{ color: cores.suave, marginTop: 4 }}>Progresso: {formatPct(r.progresso)}</Text>
      </Card>

      <Card titulo="Aporte / retirada manual">
        <Campo
          rotulo="Valor (negativo = retirada)"
          value={aporte}
          onChangeText={setAporte}
          keyboardType="numbers-and-punctuation"
        />
        <Botao
          titulo="Registrar"
          onPress={async () => {
            const neg = aporte.trim().startsWith('-');
            const v = parseBRL(aporte.replace('-', ''));
            if (!v) return;
            await fs.adicionarReservaManual({ mes: mesAtual(), valor: neg ? -v : v });
            setAporte('');
          }}
        />
      </Card>

      <Card titulo="Gastos essenciais mensais">
        {essenciais.map((e) => (
          <View
            key={e.id}
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <Text style={{ color: cores.texto }}>
              {e.nome} - {formatBRL(e.valorMensal)}
            </Text>
            <Text style={{ color: cores.ruim, padding: 8 }} onPress={() => fs.removerEssencial(e.id)}>
              remover
            </Text>
          </View>
        ))}
        <Campo rotulo="Item" value={nomeEss} onChangeText={setNomeEss} />
        <Campo
          rotulo="Valor mensal (R$)"
          value={valorEss}
          onChangeText={setValorEss}
          keyboardType="decimal-pad"
        />
        <Botao
          titulo="Adicionar essencial"
          tipo="suave"
          onPress={async () => {
            const v = parseBRL(valorEss);
            if (!nomeEss.trim() || !v) return;
            await fs.adicionarEssencial({ nome: nomeEss.trim(), valorMensal: v });
            setNomeEss('');
            setValorEss('');
          }}
        />
      </Card>
    </ScrollView>
  );
}
