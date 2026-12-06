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
import { CAMPO_VER_IDIOMA, ocultoSeNaoEn, ocultoSeNaoEs, ocultoSeNaoPt } from '../utils/idiomaForm';
import { criarEstilos, useCores } from '../theme';

// PT-BR traz os dados principais; EN-US e ES só o nome traduzido.
const CAMPOS: CampoForm[] = [
  CAMPO_VER_IDIOMA,
  { chave: 'tipo', rotulo: 'Tipo', tipo: 'opcoes', opcoes: TIPOS_FORMACAO, ocultoSe: ocultoSeNaoPt },
  { chave: 'titulo', rotulo: 'Nome do curso, certificação ou idioma', tipo: 'texto', placeholder: 'Ex.: Curso de React Native', ocultoSe: ocultoSeNaoPt },
  { chave: 'titulo_en', rotulo: 'Nome (inglês)', tipo: 'texto', ocultoSe: ocultoSeNaoEn },
  { chave: 'titulo_es', rotulo: 'Nome (espanhol)', tipo: 'texto', ocultoSe: ocultoSeNaoEs },
  { chave: 'instituicao', rotulo: 'Instituição (opcional)', tipo: 'texto', placeholder: 'Ex.: Universidade, plataforma, escola', ocultoSe: ocultoSeNaoPt },
  { chave: 'inicio', rotulo: 'Início', tipo: 'mes', ocultoSe: ocultoSeNaoPt },
  { chave: 'fim', rotulo: 'Fim (ou previsão)', tipo: 'mes', ocultoSe: ocultoSeNaoPt },
  { chave: 'concluido', rotulo: 'Concluído', tipo: 'sim_nao', ocultoSe: ocultoSeNaoPt },
  { chave: 'link', rotulo: 'Link do certificado (opcional)', tipo: 'texto', ocultoSe: ocultoSeNaoPt },
];

function validar(v: Record<string, string>): string | null {
  // tipo e nome ficam na visão PT-BR; confere mesmo se o formulário estiver em EN-US ou ES
  if (!v.tipo) return 'Escolha o tipo (na visão PT-BR).';
  if (!v.titulo?.trim()) return 'Informe o nome (na visão PT-BR).';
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
    const t = (c: string) => (v[c] ?? '').trim();
    const dados = {
      tipo: v.tipo,
      titulo: t('titulo'),
      instituicao: t('instituicao'),
      inicio: textoParaMes(v.inicio ?? ''),
      fim: textoParaMes(v.fim ?? ''),
      concluido: v.concluido === 'sim',
      link: t('link'),
      titulo_en: t('titulo_en'),
      titulo_es: t('titulo_es'),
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
                titulo_en: editando.titulo_en ?? '',
                titulo_es: editando.titulo_es ?? '',
                ver: 'PT-BR',
              }
            : { tipo: 'Curso', concluido: 'sim', ver: 'PT-BR' }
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
