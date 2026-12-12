import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TelaBase from '../components/TelaBase';
import BotaoOlho from '../components/BotaoOlho';
import { useBRL } from '../navigation/PrivacidadeContext';
import SeletorMes from '../components/SeletorMes';
import FormularioModal, { type CampoForm } from '../components/FormularioModal';
import { Barra, Botao, Campo, Card, Chip, Linha } from '../components/ui';
import * as fs from '../services/firestore';
import type { Essencial, Lancamento, ReservaManual } from '../types';
import { aportesPorMes, resumoReserva } from '../utils/calc';
import { centavosParaTexto, formatPct, parseBRL } from '../utils/money';
import { mesAtual, rotuloMes } from '../utils/mes';
import { criarEstilos, useCores } from '../theme';

const CAMPOS_ESSENCIAL: CampoForm[] = [
  { chave: 'nome', rotulo: 'Item essencial', tipo: 'texto', placeholder: 'Ex.: Internet', obrigatorio: true },
  { chave: 'valor', rotulo: 'Valor mensal (R$)', tipo: 'dinheiro', placeholder: '0,00', obrigatorio: true },
];

const fmtMeses = (n: number) => n.toFixed(1).replace('.', ',');

// Aba "Reserva de Emergência" da planilha.
export default function ReservaScreen() {
  const s = useEstilos();
  const brl = useBRL();
  const cores = useCores();
  const [lancs, setLancs] = useState<Lancamento[] | null>(null);
  const [manuais, setManuais] = useState<ReservaManual[] | null>(null);
  const [essenciais, setEssenciais] = useState<Essencial[] | null>(null);
  const [meta, setMeta] = useState(6);
  const [metaTexto, setMetaTexto] = useState('6');
  const [erro, setErro] = useState('');

  // formulario de aporte/retirada manual
  const [mesAporte, setMesAporte] = useState(mesAtual());
  const [tipoAporte, setTipoAporte] = useState<'aporte' | 'retirada'>('aporte');
  const [valorAporte, setValorAporte] = useState('');
  const [erroAporte, setErroAporte] = useState('');

  const [editando, setEditando] = useState<Essencial | null>(null);
  const [modalAberto, setModalAberto] = useState(false);

  useEffect(() => {
    const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');
    const subs = [
      fs.ouvirTodosLancamentos(setLancs, falha),
      fs.ouvirReservaManual(setManuais, falha),
      fs.ouvirEssenciais(setEssenciais, falha),
      fs.ouvirConfig((c) => {
        setMeta(c.metaReservaMeses);
        setMetaTexto(String(c.metaReservaMeses));
      }, falha),
    ];
    return () => subs.forEach((u) => u());
  }, []);

  const carregando = lancs === null || manuais === null || essenciais === null;
  const r = useMemo(
    () => resumoReserva(lancs ?? [], manuais ?? [], essenciais ?? [], meta),
    [lancs, manuais, essenciais, meta],
  );
  const aportes = useMemo(() => aportesPorMes(lancs ?? [], manuais ?? []), [lancs, manuais]);
  const manuaisOrdenados = useMemo(
    () => [...(manuais ?? [])].sort((a, b) => b.mes.localeCompare(a.mes)),
    [manuais],
  );

  const salvarMeta = async () => {
    const n = Math.round(Number(metaTexto.replace(',', '.')));
    if (!Number.isFinite(n) || n < 1 || n > 60) return setErro('A meta deve ser de 1 a 60 meses.');
    setErro('');
    try {
      await fs.salvarMetaReserva(n);
    } catch {
      setErro('Não foi possível salvar a meta.');
    }
  };

  const registrarAporte = async () => {
    const v = parseBRL(valorAporte);
    if (v <= 0) return setErroAporte('Informe um valor maior que zero.');
    setErroAporte('');
    try {
      await fs.adicionarReservaManual({
        mes: mesAporte,
        valor: tipoAporte === 'retirada' ? -v : v,
        nota: tipoAporte === 'retirada' ? 'Retirada' : 'Aporte',
      });
      setValorAporte('');
    } catch {
      setErroAporte('Não foi possível registrar.');
    }
  };

  const abrirEssencial = (e: Essencial | null) => {
    setEditando(e);
    setModalAberto(true);
  };
  const salvarEssencial = async (v: Record<string, string>) => {
    const dados = { nome: v.nome.trim(), valorMensal: parseBRL(v.valor) };
    if (editando) await fs.atualizarEssencial(editando.id, dados);
    else await fs.adicionarEssencial(dados);
    setModalAberto(false);
  };
  const excluirEssencial = async () => {
    if (editando) await fs.removerEssencial(editando.id);
    setModalAberto(false);
  };

  const cobertura =
    r.coberturaMeses === null
      ? 'Cadastre os essenciais'
      : `${fmtMeses(r.coberturaMeses)} meses (${Math.round(r.coberturaDias ?? 0)} dias)`;

  return (
    <>
      <TelaBase titulo="Reserva de emergência" subtitulo="Meta, aportes e cobertura" acao={<BotaoOlho />}>
        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        {carregando && !erro ? (
          <Text style={s.suave}>Carregando…</Text>
        ) : (
          <>
            <Card titulo="Resumo da reserva">
              <Linha rotulo="Total guardado" valor={brl(r.totalGuardado)} cor={cores.ok} forte />
              <Linha rotulo="Gasto essencial mensal" valor={brl(r.essencialMensal)} />
              <Linha rotulo={`Meta (${r.metaMeses} meses)`} valor={brl(r.metaValor)} />
              <Linha rotulo="Falta para a meta" valor={brl(r.falta)} />
              <Linha rotulo="Cobertura atual" valor={cobertura} />
              <Barra progresso={r.progresso} cor={cores.ok} />
              <Text style={s.suave}>
                Progresso: {formatPct(r.progresso)}
                {r.metaValor > 0 && r.falta === 0 ? ' · meta atingida' : ''}
              </Text>
            </Card>

            <Card titulo="Meta de cobertura (meses)">
              <Campo
                rotulo="Quantos meses de gastos essenciais você quer guardar"
                value={metaTexto}
                onChangeText={setMetaTexto}
                keyboardType="number-pad"
              />
              <Botao titulo="Salvar meta" tipo="suave" onPress={salvarMeta} />
            </Card>

            <Card titulo="Aportes por mês">
              {aportes.length === 0 ? (
                <Text style={s.suave}>Nenhum aporte ainda.</Text>
              ) : (
                aportes.map((a, i) => (
                  <View key={a.mes} style={[s.aporte, i === aportes.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={s.aporteTopo}>
                      <Text style={s.itemNome}>{rotuloMes(a.mes)}</Text>
                      <Text style={s.itemValor}>{brl(a.total)}</Text>
                    </View>
                    <Text style={s.suave}>
                      Automático {brl(a.automatico)} · Manual {brl(a.manual)} · Acumulado{' '}
                      {brl(a.acumulado)}
                    </Text>
                  </View>
                ))
              )}
              <Text style={s.nota}>
                Automático = gastos marcados como reserva no mês. Manual = aportes e retiradas abaixo.
              </Text>
            </Card>

            <Card titulo="Aporte ou retirada manual">
              <SeletorMes mes={mesAporte} onMudar={setMesAporte} />
              <View style={s.chips}>
                <Chip texto="Aporte" ativo={tipoAporte === 'aporte'} onPress={() => setTipoAporte('aporte')} />
                <Chip texto="Retirada" ativo={tipoAporte === 'retirada'} onPress={() => setTipoAporte('retirada')} />
              </View>
              <Campo
                rotulo="Valor (R$)"
                value={valorAporte}
                onChangeText={setValorAporte}
                keyboardType="decimal-pad"
                placeholder="0,00"
              />
              {erroAporte ? <Text style={s.erro}>{erroAporte}</Text> : null}
              <Botao titulo="Registrar" onPress={registrarAporte} />

              {manuaisOrdenados.length > 0 ? (
                <View style={{ marginTop: 12 }}>
                  <Text style={s.cabecalho}>Registrados</Text>
                  {manuaisOrdenados.map((m) => (
                    <View key={m.id} style={s.manual}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.itemNome}>
                          {rotuloMes(m.mes)} · {m.valor < 0 ? 'Retirada' : 'Aporte'}
                        </Text>
                        {m.nota && m.nota !== 'Aporte' && m.nota !== 'Retirada' ? (
                          <Text style={s.suave}>{m.nota}</Text>
                        ) : null}
                      </View>
                      <Text style={[s.itemValor, m.valor < 0 && { color: cores.ruim }]}>
                        {brl(m.valor)}
                      </Text>
                      <Pressable
                        onPress={() => fs.removerReservaManual(m.id)}
                        accessibilityLabel={`Remover registro de ${rotuloMes(m.mes)}`}
                        hitSlop={8}
                      >
                        <Text style={s.remover}>remover</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}
            </Card>

            <Card titulo={`Gastos essenciais mensais (${essenciais?.length ?? 0})`}>
              {essenciais && essenciais.length === 0 ? (
                <Text style={s.suave}>Cadastre o que você não pode deixar de pagar todo mês.</Text>
              ) : (
                (essenciais ?? []).map((e, i, arr) => (
                  <Pressable
                    key={e.id}
                    onPress={() => abrirEssencial(e)}
                    accessibilityLabel={`Editar ${e.nome}`}
                    style={({ pressed }) => [
                      s.manual,
                      i === arr.length - 1 && { borderBottomWidth: 0 },
                      pressed && { backgroundColor: cores.bg },
                    ]}
                  >
                    <Text style={[s.itemNome, { flex: 1 }]}>{e.nome}</Text>
                    <Text style={s.itemValor}>{brl(e.valorMensal)}</Text>
                  </Pressable>
                ))
              )}
              <View style={s.totalLinha}>
                <Linha rotulo="Total essencial" valor={brl(r.essencialMensal)} forte />
              </View>
              <Botao titulo="+ Novo essencial" tipo="suave" onPress={() => abrirEssencial(null)} />
            </Card>
          </>
        )}
      </TelaBase>

      <FormularioModal
        visivel={modalAberto}
        titulo={editando ? 'Editar essencial' : 'Novo essencial'}
        campos={CAMPOS_ESSENCIAL}
        inicial={editando ? { nome: editando.nome, valor: centavosParaTexto(editando.valorMensal) } : undefined}
        onSalvar={salvarEssencial}
        onExcluir={editando ? excluirEssencial : undefined}
        onFechar={() => setModalAberto(false)}
      />
    </>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    erro: { color: cores.ruim, marginBottom: 10, fontSize: 14 },
    suave: { color: cores.suave, fontSize: 13, marginTop: 2 },
    nota: { color: cores.suave, fontSize: 12, marginTop: 8, lineHeight: 17 },
    cabecalho: { color: cores.suave, fontSize: 12, fontWeight: '700', marginBottom: 4 },
    chips: { flexDirection: 'row', marginBottom: 6 },
    aporte: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: cores.borda },
    aporteTopo: { flexDirection: 'row', justifyContent: 'space-between' },
    manual: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: cores.borda,
    },
    itemNome: { color: cores.texto, fontSize: 15, fontWeight: '600' },
    itemValor: { color: cores.texto, fontSize: 15, fontWeight: '700' },
    remover: { color: cores.ruim, fontSize: 13, fontWeight: '600' },
    totalLinha: { borderTopWidth: 1, borderTopColor: cores.borda, paddingTop: 6, marginBottom: 6 },
  }),
);
