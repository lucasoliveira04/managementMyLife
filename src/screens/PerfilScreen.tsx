import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TelaBase from '../components/TelaBase';
import FormularioModal, { type CampoForm } from '../components/FormularioModal';
import { Barra, Botao, Card, Chip } from '../components/ui';
import * as fs from '../services/firestore';
import type { Experiencia, Formacao, Perfil } from '../types';
import { completudePerfil, habilidadesDe, normalizarUrl, perfilVazio } from '../utils/carreira';
import { formatPct } from '../utils/money';
import { criarEstilos, useCores } from '../theme';

const CAMPOS: CampoForm[] = [
  { chave: 'nome', rotulo: 'Nome completo', tipo: 'texto', obrigatorio: true, placeholder: 'Como aparece no currículo' },
  { chave: 'titulo', rotulo: 'Título profissional', tipo: 'texto', placeholder: 'Ex.: Desenvolvedor Mobile' },
  { chave: 'resumo', rotulo: 'Resumo', tipo: 'multilinha', placeholder: 'Quem você é, o que faz e onde quer chegar (ideal: 150+ caracteres)' },
  { chave: 'email', rotulo: 'E-mail', tipo: 'texto' },
  { chave: 'telefone', rotulo: 'Telefone', tipo: 'texto' },
  { chave: 'cidade', rotulo: 'Cidade', tipo: 'texto', placeholder: 'Ex.: São Paulo, SP' },
  { chave: 'linkedin', rotulo: 'LinkedIn', tipo: 'texto', placeholder: 'linkedin.com/in/seu-nome' },
  { chave: 'github', rotulo: 'GitHub', tipo: 'texto', placeholder: 'github.com/seu-usuario' },
  { chave: 'portfolio', rotulo: 'Portfólio ou site', tipo: 'texto' },
  { chave: 'habilidades', rotulo: 'Habilidades', tipo: 'multilinha', placeholder: 'Separe por vírgula: React Native, TypeScript, Firebase' },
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

  const salvar = async (v: Record<string, string>) => {
    await fs.salvarPerfil({
      nome: v.nome.trim(),
      titulo: v.titulo.trim(),
      resumo: v.resumo.trim(),
      email: v.email.trim(),
      telefone: v.telefone.trim(),
      cidade: v.cidade.trim(),
      linkedin: v.linkedin.trim(),
      github: v.github.trim(),
      portfolio: v.portfolio.trim(),
      habilidades: v.habilidades.trim(),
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
        inicial={perfil ? { ...perfil } : undefined}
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
