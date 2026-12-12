import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TelaBase from '../components/TelaBase';
import BotaoOlho from '../components/BotaoOlho';
import { useBRL } from '../navigation/PrivacidadeContext';
import FormularioModal, { type CampoForm } from '../components/FormularioModal';
import { Botao, Card, Linha } from '../components/ui';
import * as fs from '../services/firestore';
import type { Fonte, Lancamento } from '../types';
import { centavosParaTexto, parseBRL } from '../utils/money';
import { criarEstilos, useCores } from '../theme';

const CAMPOS: CampoForm[] = [
  { chave: 'nome', rotulo: 'Descrição', tipo: 'texto', placeholder: 'Ex.: Salário', obrigatorio: true },
  { chave: 'tipo', rotulo: 'Categoria', tipo: 'texto', placeholder: 'Ex.: Renda Fixa, Benefício' },
  { chave: 'valor', rotulo: 'Valor mensal (R$)', tipo: 'dinheiro', placeholder: '0,00', obrigatorio: true },
];

// Aba "Lançamentos" da planilha: receitas e fontes de renda usadas como origem dos gastos.
export default function LancamentosScreen() {
  const s = useEstilos();
  const brl = useBRL();
  const cores = useCores();
  const [fontes, setFontes] = useState<Fonte[] | null>(null);
  const [lancs, setLancs] = useState<Lancamento[]>([]);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Fonte | null>(null);

  useEffect(() => {
    const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');
    const a = fs.ouvirFontes(setFontes, falha);
    const b = fs.ouvirTodosLancamentos(setLancs, falha);
    return () => {
      a();
      b();
    };
  }, []);

  const total = useMemo(() => (fontes ?? []).reduce((s, f) => s + f.valorPadrao, 0), [fontes]);
  const gastosDa = (id: string) => lancs.filter((l) => l.fonteId === id).length;

  const abrir = (f: Fonte | null) => {
    setEditando(f);
    setAberto(true);
  };

  const salvar = async (v: Record<string, string>) => {
    const dados = {
      nome: v.nome.trim(),
      tipo: v.tipo.trim() || 'Renda',
      valorPadrao: parseBRL(v.valor),
    };
    if (editando) await fs.atualizarFonte(editando.id, dados);
    else await fs.adicionarFonte(dados);
    setAberto(false);
  };

  const excluir = async () => {
    if (editando) await fs.removerFonte(editando.id);
    setAberto(false);
  };

  const emUso = editando ? gastosDa(editando.id) : 0;

  return (
    <>
      <TelaBase titulo="Lançamentos" subtitulo="Receitas e fontes de renda" acao={<BotaoOlho />}>
        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        {fontes === null && !erro ? (
          <Text style={s.suave}>Carregando…</Text>
        ) : (
          <>
            <Card titulo="Total de receitas">
              <Linha rotulo="Por mês" valor={brl(total)} cor={cores.ok} forte />
              <Text style={s.nota}>Soma das fontes abaixo. Cada gasto sai de uma dessas origens.</Text>
            </Card>

            <Card titulo={`Fontes de renda (${fontes?.length ?? 0})`}>
              {fontes && fontes.length === 0 ? (
                <Text style={s.suave}>Nenhuma fonte ainda. Toque em "+ Nova fonte".</Text>
              ) : (
                (fontes ?? []).map((f, i, arr) => (
                  <Pressable
                    key={f.id}
                    onPress={() => abrir(f)}
                    accessibilityLabel={`Editar ${f.nome}`}
                    style={({ pressed }) => [
                      s.item,
                      i === arr.length - 1 && { borderBottomWidth: 0 },
                      pressed && { backgroundColor: cores.bg },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={s.itemNome}>{f.nome}</Text>
                      <Text style={s.suave}>
                        {f.tipo} · {gastosDa(f.id)} gasto{gastosDa(f.id) === 1 ? '' : 's'}
                      </Text>
                    </View>
                    <Text style={s.itemValor}>{brl(f.valorPadrao)}</Text>
                  </Pressable>
                ))
              )}
            </Card>

            <Botao titulo="+ Nova fonte" onPress={() => abrir(null)} />
          </>
        )}
      </TelaBase>

      <FormularioModal
        visivel={aberto}
        titulo={editando ? 'Editar fonte' : 'Nova fonte'}
        campos={CAMPOS}
        inicial={
          editando
            ? { nome: editando.nome, tipo: editando.tipo, valor: centavosParaTexto(editando.valorPadrao) }
            : undefined
        }
        onSalvar={salvar}
        onExcluir={editando ? excluir : undefined}
        bloqueioExcluir={
          emUso > 0
            ? `Há ${emUso} gasto${emUso === 1 ? '' : 's'} nesta origem. Mude ou exclua os gastos antes de excluir a fonte.`
            : undefined
        }
        onFechar={() => setAberto(false)}
      />
    </>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    erro: { color: cores.ruim, marginBottom: 12, fontSize: 14 },
    suave: { color: cores.suave, fontSize: 13, marginTop: 2 },
    nota: { color: cores.suave, fontSize: 12, marginTop: 6, lineHeight: 17 },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      gap: 12,
      borderBottomWidth: 1,
      borderBottomColor: cores.borda,
    },
    itemNome: { color: cores.texto, fontSize: 15, fontWeight: '600' },
    itemValor: { color: cores.texto, fontSize: 15, fontWeight: '700' },
  }),
);
