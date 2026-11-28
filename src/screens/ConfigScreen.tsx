import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase';
import * as fs from '../services/firestore';
import type { Fonte } from '../types';
import { formatBRL, parseBRL } from '../utils/money';
import { Botao, Campo, Card, cores } from '../components/ui';

export default function ConfigScreen() {
  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('');
  const [valor, setValor] = useState('');
  const [meta, setMeta] = useState('6');

  useEffect(() => fs.ouvirFontes(setFontes), []);
  useEffect(() => fs.ouvirConfig((c) => setMeta(String(c.metaReservaMeses))), []);

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} style={{ backgroundColor: cores.bg }}>
      <Card titulo="Fontes de renda">
        {fontes.map((f) => (
          <View
            key={f.id}
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <Text style={{ color: cores.texto }}>
              {f.nome} ({f.tipo}) - {formatBRL(f.valorPadrao)}
            </Text>
            <Text style={{ color: cores.ruim, padding: 8 }} onPress={() => fs.removerFonte(f.id)}>
              remover
            </Text>
          </View>
        ))}
        <Campo rotulo="Nome (ex.: Salário)" value={nome} onChangeText={setNome} />
        <Campo rotulo="Tipo (ex.: Renda Fixa)" value={tipo} onChangeText={setTipo} />
        <Campo
          rotulo="Valor padrão mensal (R$)"
          value={valor}
          onChangeText={setValor}
          keyboardType="decimal-pad"
        />
        <Botao
          titulo="Adicionar fonte"
          onPress={async () => {
            if (!nome.trim()) return;
            await fs.adicionarFonte({
              nome: nome.trim(),
              tipo: tipo.trim() || 'Renda',
              valorPadrao: parseBRL(valor),
            });
            setNome('');
            setTipo('');
            setValor('');
          }}
        />
      </Card>

      <Card titulo="Reserva">
        <Campo
          rotulo="Meta de cobertura (meses)"
          value={meta}
          onChangeText={setMeta}
          keyboardType="number-pad"
        />
        <Botao
          titulo="Salvar meta"
          tipo="suave"
          onPress={() => fs.salvarConfig({ metaReservaMeses: Math.max(1, Number(meta) || 6) })}
        />
      </Card>

      <Botao titulo="Sair" tipo="perigo" onPress={() => signOut(auth)} />
    </ScrollView>
  );
}
