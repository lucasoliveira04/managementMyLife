import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TelaBase from '../components/TelaBase';
import FormularioModal, { type CampoForm } from '../components/FormularioModal';
import { Barra, Botao, Card, Chip } from '../components/ui';
import * as fs from '../services/firestore';
import type { Experiencia, Formacao, Perfil } from '../types';
import { completudePerfil, habilidadesDe, normalizarUrl, perfilVazio } from '../utils/carreira';
import { CAMPO_VER_IDIOMA, ocultoSeNaoEn, ocultoSeNaoEs, ocultoSeNaoPt } from '../utils/idiomaForm';
import { formatPct } from '../utils/money';
import { criarEstilos, useCores } from '../theme';

// PT-BR traz os dados principais; EN-US e ES só o título, o resumo e as habilidades traduzidos.
const CAMPOS: CampoForm[] = [
  CAMPO_VER_IDIOMA,
  { chave: 'nome', rotulo: 'Nome completo', tipo: 'texto', placeholder: 'Como aparece no currículo', ocultoSe: ocultoSeNaoPt },
  { chave: 'titulo', rotulo: 'Título profissional', tipo: 'texto', placeholder: 'Ex.: Desenvolvedor Mobile', ocultoSe: ocultoSeNaoPt },
  { chave: 'titulo_en', rotulo: 'Título profissional (inglês)', tipo: 'texto', ocultoSe: ocultoSeNaoEn },
  { chave: 'titulo_es', rotulo: 'Título profissional (espanhol)', tipo: 'texto', ocultoSe: ocultoSeNaoEs },
  { chave: 'resumo', rotulo: 'Resumo', tipo: 'multilinha', placeholder: 'Quem você é, o que faz e onde quer chegar (ideal: 150+ caracteres)', ocultoSe: ocultoSeNaoPt },
  { chave: 'resumo_en', rotulo: 'Resumo (inglês)', tipo: 'multilinha', ocultoSe: ocultoSeNaoEn },
  { chave: 'resumo_es', rotulo: 'Resumo (espanhol)', tipo: 'multilinha', ocultoSe: ocultoSeNaoEs },
  { chave: 'email', rotulo: 'E-mail', tipo: 'texto', ocultoSe: ocultoSeNaoPt },
  { chave: 'telefone', rotulo: 'Telefone', tipo: 'texto', ocultoSe: ocultoSeNaoPt },
  { chave: 'cidade', rotulo: 'Cidade', tipo: 'texto', placeholder: 'Ex.: São Paulo, SP', ocultoSe: ocultoSeNaoPt },
  { chave: 'linkedin', rotulo: 'LinkedIn', tipo: 'texto', placeholder: 'linkedin.com/in/seu-nome', ocultoSe: ocultoSeNaoPt },
  { chave: 'github', rotulo: 'GitHub', tipo: 'texto', placeholder: 'github.com/seu-usuario', ocultoSe: ocultoSeNaoPt },
  { chave: 'portfolio', rotulo: 'Portfólio ou site', tipo: 'texto', ocultoSe: ocultoSeNaoPt },
  { chave: 'habilidades', rotulo: 'Habilidades', tipo: 'multilinha', placeholder: 'Separe por vírgula: React Native, TypeScript, Firebase', ocultoSe: ocultoSeNaoPt },
  { chave: 'habilidades_en', rotulo: 'Habilidades (inglês)', tipo: 'multilinha', placeholder: 'Separadas por vírgula', ocultoSe: ocultoSeNaoEn },
  { chave: 'habilidades_es', rotulo: 'Habilidades (espanhol)', tipo: 'multilinha', placeholder: 'Separadas por vírgula', ocultoSe: ocultoSeNaoEs },
];

// Aba "Perfil": dados do currículo e do LinkedIn, com o checklist do que falta.
export default function PerfilScreen() {
  const s = useEstilos();
  const cores = useCores();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [experiencias, setExperiencias] = useState<Experiencia[]>([]);
  const [formacoes, setFormacoes] = useState<Formacao[]>([]);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');
    const subs = [
      fs.ouvirPerfil((p) => setPerfil({ ...perfilVazio, ...p }), falha),
      fs.ouvirExperiencias(setExperiencias, falha),
      fs.ouvirFormacoes(setFormacoes, falha),
    ];
    return () => subs.forEach((u) => u());
  }, []);

  const completude = useMemo(
    () => (perfil ? completudePerfil(perfil, experiencias, formacoes) : null),
    [perfil, experiencias, formacoes],
  );

  const validar = (v: Record<string, string>) =>
    v.nome?.trim() ? null : 'Informe o nome completo (na visão PT-BR).';

  const salvar = async (v: Record<string, string>) => {
    const t = (c: string) => (v[c] ?? '').trim();
    await fs.salvarPerfil({
      nome: t('nome'),
      titulo: t('titulo'),
      resumo: t('resumo'),
      email: t('email'),
      telefone: t('telefone'),
      cidade: t('cidade'),
      linkedin: t('linkedin'),
      github: t('github'),
      portfolio: t('portfolio'),
      habilidades: t('habilidades'),
      titulo_en: t('titulo_en'),
      titulo_es: t('titulo_es'),
      resumo_en: t('resumo_en'),
      resumo_es: t('resumo_es'),
      habilidades_en: t('habilidades_en'),
      habilidades_es: t('habilidades_es'),
    });
    setAberto(false);
  };

  const abrirLink = async (url: string) => {
    try {
      await Linking.openURL(normalizarUrl(url));
    } catch {
      setErro('Não foi possível abrir o link.');
    }
  };

  const links: { chave: keyof Perfil; rotulo: string; icone: React.ComponentProps<typeof Ionicons>['name'] }[] = [
    { chave: 'linkedin', rotulo: 'LinkedIn', icone: 'logo-linkedin' },
    { chave: 'github', rotulo: 'GitHub', icone: 'logo-github' },
    { chave: 'portfolio', rotulo: 'Portfólio', icone: 'globe-outline' },
  ];

  return (
    <>
      <TelaBase titulo="Perfil" subtitulo="Seus dados para o currículo e o LinkedIn">
        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        {perfil === null ? (
          <Text style={s.suave}>Carregando…</Text>
        ) : (
          <>
            {completude ? (
              <Card titulo="Força do perfil">
                <Text style={s.percentual}>{formatPct(completude.percentual)}</Text>
                <Barra progresso={completude.percentual} cor={completude.percentual >= 1 ? cores.ok : cores.primaria} />
                {completude.itens.map((i) => (
                  <View key={i.chave} style={s.item}>
                    <Ionicons
                      name={i.ok ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={i.ok ? cores.ok : cores.suave}
                    />
                    <Text style={[s.itemTexto, i.ok && { color: cores.suave }]}>{i.texto}</Text>
                  </View>
                ))}
              </Card>
            ) : null}

            <Card titulo="Dados">
              {perfil.nome || perfil.titulo ? (
                <>
                  {perfil.nome ? <Text style={s.nome}>{perfil.nome}</Text> : null}
                  {perfil.titulo ? <Text style={s.titulo}>{perfil.titulo}</Text> : null}
                  {[perfil.email, perfil.telefone, perfil.cidade].filter(Boolean).map((t) => (
                    <Text key={t} style={s.contato}>
                      {t}
                    </Text>
                  ))}
                </>
              ) : (
                <Text style={s.suave}>Preencha seu nome, título e contatos.</Text>
              )}
              <Botao titulo="Editar perfil" tipo="suave" onPress={() => setAberto(true)} />
            </Card>

            <Card titulo="Links">
              {links.map(({ chave, rotulo, icone }) => {
                const url = perfil[chave];
                return (
                  <Pressable
                    key={chave}
                    onPress={() => (url ? abrirLink(url) : setAberto(true))}
                    accessibilityRole="button"
                    accessibilityLabel={url ? `Abrir ${rotulo}` : `Adicionar ${rotulo}`}
                    style={s.link}
                  >
                    <Ionicons name={icone} size={22} color={url ? cores.primaria : cores.suave} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.linkRotulo}>{rotulo}</Text>
                      <Text style={url ? s.linkUrl : s.suave} numberOfLines={1}>
                        {url || 'Toque para adicionar'}
                      </Text>
                    </View>
                    {url ? <Ionicons name="open-outline" size={18} color={cores.suave} /> : null}
                  </Pressable>
                );
              })}
            </Card>

            <Card titulo="Resumo">
              {perfil.resumo ? (
                <Text style={s.texto}>{perfil.resumo}</Text>
              ) : (
                <Text style={s.suave}>Escreva um parágrafo sobre você.</Text>
              )}
            </Card>

            <Card titulo={`Habilidades (${habilidadesDe(perfil.habilidades).length})`}>
              {perfil.habilidades.trim() ? (
                <View style={s.chips}>
                  {habilidadesDe(perfil.habilidades).map((h) => (
                    <Chip key={h} texto={h} />
                  ))}
                </View>
              ) : (
                <Text style={s.suave}>Liste as tecnologias e competências que você domina.</Text>
              )}
            </Card>
          </>
        )}
      </TelaBase>

      <FormularioModal
        visivel={aberto}
        titulo="Editar perfil"
        campos={CAMPOS}
        inicial={{ ...(perfil ?? {}), ver: 'PT-BR' } as Record<string, string>}
        validar={validar}
        onSalvar={salvar}
        onFechar={() => setAberto(false)}
      />
    </>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    erro: { color: cores.ruim, marginBottom: 12, fontSize: 14 },
    suave: { color: cores.suave, fontSize: 14, lineHeight: 20 },
    percentual: { fontSize: 28, fontWeight: '800', color: cores.texto },
    item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
    itemTexto: { color: cores.texto, fontSize: 14, flex: 1 },
    nome: { fontSize: 20, fontWeight: '800', color: cores.texto },
    titulo: { fontSize: 15, color: cores.primaria, fontWeight: '600', marginTop: 2, marginBottom: 6 },
    contato: { color: cores.suave, fontSize: 14, lineHeight: 20 },
    link: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
    linkRotulo: { color: cores.texto, fontSize: 15, fontWeight: '600' },
    linkUrl: { color: cores.primaria, fontSize: 13 },
    texto: { color: cores.texto, fontSize: 15, lineHeight: 22 },
    chips: { flexDirection: 'row', flexWrap: 'wrap' },
  }),
);
