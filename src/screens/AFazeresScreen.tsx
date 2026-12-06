import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TelaBase from '../components/TelaBase';
import NavegadorPeriodo from '../components/NavegadorPeriodo';
import TarefaItem from '../components/TarefaItem';
import TarefaModal from '../components/TarefaModal';
import { Botao, Card, Chip } from '../components/ui';
import * as fs from '../services/firestore';
import type { Tarefa } from '../types';
import {
  diasDaSemana,
  hojeISO,
  inicioDaSemana,
  mesmoMes,
  nomesDiasCurtos,
  rotuloDia,
  rotuloDiaCompleto,
  rotuloMesAno,
  rotuloSemana,
  semanasDoMes,
  somarDias,
  somarMeses,
} from '../utils/data';
import { contagemPorDia, tarefasDoDia } from '../utils/tarefas';
import { criarEstilos, useCores } from '../theme';

type Visao = 'dia' | 'semana' | 'mes';

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Primeiro e último dia que a visão precisa carregar do banco. */
function faixaDaVisao(visao: Visao, ref: string): [string, string] {
  if (visao === 'dia') return [ref, ref];
  if (visao === 'semana') {
    const ini = inicioDaSemana(ref);
    return [ini, somarDias(ini, 6)];
  }
  const semanas = semanasDoMes(ref);
  return [semanas[0][0], semanas[semanas.length - 1][6]];
}

// Área "A fazeres": calendário (dia, semana ou mês) com tarefas e checkboxes.
export default function AFazeresScreen() {
  const s = useEstilos();
  const cores = useCores();
  const [visao, setVisao] = useState<Visao>('dia');
  const [ref, setRef] = useState(hojeISO());
  const [tarefas, setTarefas] = useState<Tarefa[] | null>(null);
  const [erro, setErro] = useState('');

  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Tarefa | null>(null);
  const [dataNova, setDataNova] = useState(ref);

  const hoje = hojeISO();
  const [inicio, fim] = useMemo(() => faixaDaVisao(visao, ref), [visao, ref]);

  useEffect(() => {
    setErro('');
    return fs.ouvirTarefas(
      inicio,
      fim,
      setTarefas,
      () => setErro('Não foi possível carregar as tarefas. Verifique a conexão.'),
    );
  }, [inicio, fim]);

  const contagem = useMemo(() => contagemPorDia(tarefas ?? []), [tarefas]);

  const mover = (sentido: 1 | -1) => {
    if (visao === 'dia') setRef(somarDias(ref, sentido));
    else if (visao === 'semana') setRef(somarDias(ref, 7 * sentido));
    else setRef(somarMeses(ref, sentido));
  };

  const rotuloPeriodo =
    visao === 'dia'
      ? `${ref === hoje ? 'Hoje · ' : ''}${maiuscula(rotuloDiaCompleto(ref))}`
      : visao === 'semana'
        ? rotuloSemana(ref)
        : maiuscula(rotuloMesAno(ref));

  const alternar = (t: Tarefa) => {
    fs.atualizarTarefa(t.id, { feita: !t.feita }).catch(() =>
      setErro('Não foi possível atualizar a tarefa.'),
    );
  };

  const abrirNova = (data: string) => {
    setEditando(null);
    setDataNova(data);
    setModalAberto(true);
  };
  const abrirEdicao = (t: Tarefa) => {
    setEditando(t);
    setModalAberto(true);
  };

  const salvar = async (d: { titulo: string; data: string }) => {
    if (editando) await fs.atualizarTarefa(editando.id, d);
    else await fs.adicionarTarefa({ ...d, feita: false, criadoEm: new Date().toISOString() });
    setModalAberto(false);
  };
  const excluir = async () => {
    if (editando) await fs.removerTarefa(editando.id);
    setModalAberto(false);
  };

  const lista = (data: string) => {
    const doDia = tarefasDoDia(tarefas ?? [], data);
    if (doDia.length === 0) return <Text style={s.vazio}>Nada planejado para este dia.</Text>;
    return doDia.map((t) => <TarefaItem key={t.id} tarefa={t} onAlternar={alternar} onEditar={abrirEdicao} />);
  };

  const resumoDia = (data: string) => {
    const c = contagem[data];
    return c ? `${c.total - c.pendentes} de ${c.total} feitas` : 'Sem tarefas';
  };

  return (
    <>
      <TelaBase titulo="A fazeres" subtitulo="Suas tarefas por dia, semana e mês">
        <View style={s.visoes}>
          <Chip texto="Dia" ativo={visao === 'dia'} onPress={() => setVisao('dia')} />
          <Chip texto="Semana" ativo={visao === 'semana'} onPress={() => setVisao('semana')} />
          <Chip texto="Mês" ativo={visao === 'mes'} onPress={() => setVisao('mes')} />
        </View>

        <NavegadorPeriodo
          rotulo={rotuloPeriodo}
          onAnterior={() => mover(-1)}
          onProximo={() => mover(1)}
          onHoje={() => setRef(hoje)}
        />

        {erro ? <Text style={s.erro}>{erro}</Text> : null}
        {tarefas === null && !erro ? <Text style={s.carregando}>Carregando…</Text> : null}

        {visao === 'dia' ? (
          <>
            <Card titulo={resumoDia(ref)}>{lista(ref)}</Card>
            <Botao titulo="+ Nova tarefa" onPress={() => abrirNova(ref)} />
          </>
        ) : null}

        {visao === 'semana'
          ? diasDaSemana(ref).map((dia) => (
              <Card key={dia} titulo={`${dia === hoje ? 'Hoje · ' : ''}${rotuloDia(dia)} · ${resumoDia(dia)}`}>
                {lista(dia)}
                <Pressable
                  onPress={() => abrirNova(dia)}
                  accessibilityRole="button"
                  accessibilityLabel={`Adicionar tarefa em ${rotuloDia(dia)}`}
                  style={s.adicionar}
                >
                  <Text style={s.adicionarTexto}>+ Adicionar</Text>
                </Pressable>
              </Card>
            ))
          : null}

        {visao === 'mes' ? (
          <>
            <Card>
              <View style={s.semana}>
                {nomesDiasCurtos.map((n) => (
                  <Text key={n} style={s.nomeDia}>
                    {n}
                  </Text>
                ))}
              </View>
              {semanasDoMes(ref).map((sem) => (
                <View key={sem[0]} style={s.semana}>
                  {sem.map((dia) => {
                    const c = contagem[dia];
                    const selecionado = dia === ref;
                    return (
                      <Pressable
                        key={dia}
                        onPress={() => setRef(dia)}
                        accessibilityRole="button"
                        accessibilityLabel={`Dia ${Number(dia.slice(8))}${c ? `, ${c.pendentes} pendentes` : ''}`}
                        accessibilityState={{ selected: selecionado }}
                        style={[s.celula, dia === hoje && s.celulaHoje, selecionado && s.celulaSelecionada]}
                      >
                        <Text
                          style={[
                            s.numero,
                            !mesmoMes(dia, ref) && { color: cores.borda },
                            selecionado && { color: '#fff' },
                          ]}
                        >
                          {Number(dia.slice(8))}
                        </Text>
                        <View
                          style={[
                            s.ponto,
                            !c && { backgroundColor: 'transparent' },
                            c && c.pendentes === 0 && { backgroundColor: cores.ok },
                            selecionado && c && { backgroundColor: '#fff' },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </Card>

            <Card titulo={`${maiuscula(rotuloDiaCompleto(ref))} · ${resumoDia(ref)}`}>{lista(ref)}</Card>
            <Botao titulo="+ Nova tarefa" onPress={() => abrirNova(ref)} />
          </>
        ) : null}
      </TelaBase>

      <TarefaModal
        visivel={modalAberto}
        tarefa={editando}
        dataInicial={dataNova}
        onSalvar={salvar}
        onExcluir={editando ? excluir : undefined}
        onFechar={() => setModalAberto(false)}
      />
    </>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    visoes: { flexDirection: 'row', marginBottom: 6 },
    erro: { color: cores.ruim, marginBottom: 10, fontSize: 14 },
    carregando: { color: cores.suave, textAlign: 'center', marginBottom: 10 },
    vazio: { color: cores.suave, fontSize: 14, paddingVertical: 6 },
    adicionar: { paddingVertical: 8, alignSelf: 'flex-start' },
    adicionarTexto: { color: cores.primaria, fontWeight: '700', fontSize: 14 },
    semana: { flexDirection: 'row' },
    nomeDia: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: cores.suave, marginBottom: 6 },
    celula: {
      flex: 1,
      height: 46,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 10,
      borderWidth: 1,
      borderColor: 'transparent',
      margin: 1,
    },
    celulaHoje: { borderColor: cores.primaria },
    celulaSelecionada: { backgroundColor: cores.primaria },
    numero: { fontSize: 15, fontWeight: '600', color: cores.texto },
    ponto: { width: 6, height: 6, borderRadius: 3, marginTop: 3, backgroundColor: cores.primaria },
  }),
);
