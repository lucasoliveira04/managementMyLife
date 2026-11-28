import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import * as fs from '../services/firestore';
import type { Fonte, Lancamento } from '../types';
import { formatBRL, parseBRL } from '../utils/money';
import { Botao, Campo, cores } from '../components/ui';

interface Props {
  mes: string;
  editar?: Lancamento;
  onFechar: () => void;
}

export default function NovoGastoScreen({ mes, editar, onFechar }: Props) {
  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [descricao, setDescricao] = useState(editar?.descricao ?? '');
  const [valor, setValor] = useState(editar ? String(editar.valor / 100).replace('.', ',') : '');
  const [fonteId, setFonteId] = useState(editar?.fonteId ?? '');
  const [categoria, setCategoria] = useState(editar?.categoria ?? '');
  const [reserva, setReserva] = useState(editar?.reserva ?? false);
  const [recorrente, setRecorrente] = useState(editar?.recorrente ?? false);

  useEffect(
    () =>
      fs.ouvirFontes((f) => {
        setFontes(f);
        setFonteId((atual) => atual || f[0]?.id || '');
      }),
    [],
  );

  const salvar = async () => {
    const centavos = parseBRL(valor);
    if (!descricao.trim() || centavos <= 0 || !fonteId) {
      return Alert.alert('Atenção', 'Preencha descrição, valor e origem.');
    }
    const dados = {
      descricao: descricao.trim(),
      valor: centavos,
      fonteId,
      mes: editar?.mes ?? mes,
      data: editar?.data ?? new Date().toISOString(),
      ...(categoria.trim() ? { categoria: categoria.trim() } : {}),
      reserva,
      recorrente,
    };
    if (editar) await fs.atualizarLancamento(editar.id, dados);
    else await fs.adicionarLancamento(dados);
    onFechar();
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} style={{ backgroundColor: cores.bg }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: cores.texto, marginBottom: 12 }}>
        {editar ? 'Editar gasto' : 'Novo gasto'}
      </Text>
      <Campo rotulo="Descrição" value={descricao} onChangeText={setDescricao} />
      <Campo
        rotulo="Valor (R$)"
        value={valor}
        onChangeText={setValor}
        keyboardType="decimal-pad"
        placeholder="0,00"
      />
      <Text style={{ color: cores.suave, marginBottom: 4 }}>Origem</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
        {fontes.map((f) => (
          <Pressable
            key={f.id}
            onPress={() => setFonteId(f.id)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 20,
              marginRight: 8,
              marginBottom: 8,
              backgroundColor: fonteId === f.id ? cores.primaria : '#E8EFFD',
            }}
          >
            <Text style={{ color: fonteId === f.id ? '#fff' : cores.primaria, fontWeight: '600' }}>
              {f.nome}
            </Text>
          </Pressable>
        ))}
        {fontes.length === 0 && <Text style={{ color: cores.suave }}>Cadastre uma fonte em Config.</Text>}
      </View>
      <Campo rotulo="Categoria (opcional)" value={categoria} onChangeText={setCategoria} />
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <Text style={{ color: cores.texto }}>Vai para a reserva?</Text>
        <Switch value={reserva} onValueChange={setReserva} />
      </View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <Text style={{ color: cores.texto }}>Recorrente (todo mês)</Text>
        <Switch value={recorrente} onValueChange={setRecorrente} />
      </View>
      {parseBRL(valor) > 0 && (
        <Text style={{ color: cores.suave, marginBottom: 8 }}>{formatBRL(parseBRL(valor))}</Text>
      )}
      <Botao titulo="Salvar" onPress={salvar} />
      <Botao titulo="Cancelar" tipo="suave" onPress={onFechar} />
    </ScrollView>
  );
}
