import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TelaBase from '../components/TelaBase';
import FormularioModal, { type CampoForm } from '../components/FormularioModal';
import { Botao, Card } from '../components/ui';
import * as fs from '../services/firestore';
import type { Formacao } from '../types';
import {
  mesParaTexto,
  normalizarUrl,
  ordenarFormacoes,
  rotuloMesCurto,
  textoParaMes,
  TIPOS_ACADEMICOS,
  TIPOS_FORMACAO,
} from '../utils/carreira';
import { criarEstilos, useCores } from '../theme';

const CAMPOS: CampoForm[] = [
  { chave: 'tipo', rotulo: 'Tipo', tipo: 'opcoes', opcoes: TIPOS_FORMACAO, obrigatorio: true },
  { chave: 'titulo', rotulo: 'Nome do curso, certificação ou idioma', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: Curso de React Native' },
  { chave: 'instituicao', rotulo: 'Instituição', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: Universidade, plataforma, escola' },
  { chave: 'inicio', rotulo: 'Início', tipo: 'mes' },
  { chave: 'fim', rotulo: 'Fim (ou previsão)', tipo: 'mes' },
  { chave: 'concluido', rotulo: 'Concluído', tipo: 'sim_nao' },
  { chave: 'link', rotulo: 'Link do certificado (opcional)', tipo: 'texto' },
];

function validar(v: Record<string, string>): string | null {
  const ini = textoParaMes(v.inicio ?? '');
  const fim = textoParaMes(v.fim ?? '');
  if (ini && fim && fim < ini) return 'O fim não pode ser antes do início.';
  return null;
}

const GRUPOS: { titulo: string; filtro: (f: Formacao) => boolean }[] = [
  { titulo: 'Formação acadêmica', filtro: (f) => TIPOS_ACADEMICOS.includes(f.tipo) },
  { titulo: 'Cursos e certificações', filtro: (f) => f.tipo === 'Curso' || f.tipo === 'Certificação' },
  { titulo: 'Idiomas', filtro: (f) => f.tipo === 'Idioma' },
];

// Aba "Formação": graduação, cursos, certificações e idiomas.
export default function FormacaoScreen() {
  const s = useEstilos();
  const cores = useCores();
  const [lista, setLista] = useState<Formacao[] | null>(null);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Formacao | null>(null);

  useEffect(
    () =>
      fs.ouvirFormacoes(setLista, () =>
        setErro('Não foi possível carregar a formação. Verifique a conexão.'),
      ),
    [],
  );

  const ordenada = useMemo(() => ordenarFormacoes(lista ?? []), [lista]);

  const abrir = (f: Formacao | null) => {
    setEditando(f);
    setAberto(true);
  };

  const salvar = async (v: Record<string, string>) => {
    const dados = {
      tipo: v.tipo,
      titulo: v.titulo.trim(),
      instituicao: v.instituicao.trim(),
      inicio: textoParaMes(v.inicio ?? ''),
      fim: textoParaMes(v.fim ?? ''),
      concluido: v.concluido === 'sim',
      link: (v.link ?? '').trim(),
    };
    if (editando) await fs.atualizarFormacao(editando.id, dados);
    else await fs.adicionarFormacao(dados);
    setAberto(false);
  };

  const excluir = async () => {
    if (editando) await fs.removerFormacao(editando.id);
    setAberto(false);
  };

  const abrirLink = (url: string) => {
    Linking.openURL(normalizarUrl(url)).catch(() => setErro('Não foi possível abrir o link.'));
  };

  const periodo = (f: Formacao) => {
    const partes = [f.inicio && rotuloMesCurto(f.inicio), f.fim && rotuloMesCurto(f.fim)].filter(Boolean);
    return partes.join(' – ');
  };

  return (
    <>
      <TelaBase titulo="Formação" subtitulo="Graduação, cursos, certificações e idiomas">
        {erro ? <Text style={s.erro}>{erro}</Text> : null}
        {lista === null && !erro ? <Text style={s.suave}>Carregando…</Text> : null}

        {lista !== null && ordenada.length === 0 ? (
          <Card titulo="Nada cadastrado ainda">
            <Text style={s.suave}>
              Cadastre sua graduação, cursos e certificações. Eles entram no currículo e na "força do perfil".
            </Text>
          </Card>
        ) : null}

        {GRUPOS.map((g) => {
          const itens = ordenada.filter(g.filtro);
          if (!itens.length) return null;
          return (
            <Card key={g.titulo} titulo={`${g.titulo} (${itens.length})`}>
              {itens.map((f, i) => (
                <View key={f.id} style={[s.item, i === itens.length - 1 && { borderBottomWidth: 0 }]}>
                  <Pressable
                    onPress={() => abrir(f)}
                    accessibilityRole="button"
                    accessibilityLabel={`Editar ${f.titulo}`}
                    style={{ flex: 1 }}
                  >
                    <Text style={s.titulo}>{f.titulo}</Text>
                    <Text style={s.instituicao}>
                      {f.instituicao}
                      {f.tipo !== 'Curso' && f.tipo !== 'Certificação' && f.tipo !== 'Idioma' ? ` · ${f.tipo}` : ''}
                    </Text>
                    <Text style={s.suave}>
                      {[periodo(f), f.concluido ? 'Concluído' : 'Em andamento'].filter(Boolean).join(' · ')}
                    </Text>
                  </Pressable>
                  {f.link ? (
                    <Pressable
                      onPress={() => abrirLink(f.link)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={`Abrir certificado de ${f.titulo}`}
                    >
                      <Ionicons name="open-outline" size={20} color={cores.primaria} />
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </Card>
          );
        })}

        <Botao titulo="+ Nova formação ou curso" onPress={() => abrir(null)} />
      </TelaBase>

      <FormularioModal
        visivel={aberto}
        titulo={editando ? 'Editar formação' : 'Nova formação ou curso'}
        campos={CAMPOS}
        inicial={
          editando
            ? {
                tipo: editando.tipo,
                titulo: editando.titulo,
                instituicao: editando.instituicao,
                inicio: mesParaTexto(editando.inicio),
                fim: mesParaTexto(editando.fim),
                concluido: editando.concluido ? 'sim' : '',
                link: editando.link,
              }
            : { tipo: 'Curso', concluido: 'sim' }
        }
        validar={validar}
        onSalvar={salvar}
        onExcluir={editando ? excluir : undefined}
        onFechar={() => setAberto(false)}
      />
    </>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    erro: { color: cores.ruim, marginBottom: 12, fontSize: 14 },
    suave: { color: cores.suave, fontSize: 13, lineHeight: 19 },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: cores.borda,
    },
    titulo: { fontSize: 15, fontWeight: '700', color: cores.texto },
    instituicao: { fontSize: 14, color: cores.primaria, marginTop: 1, marginBottom: 2 },
  }),
);
