import React, { useEffect, useMemo, useState } from 'react';
import { Share, StyleSheet, Text } from 'react-native';
import TelaBase from '../components/TelaBase';
import SeletorIdioma from '../components/SeletorIdioma';
import { Botao, Card } from '../components/ui';
import { useIdiomaDoc } from '../navigation/IdiomaDocContext';
import * as fs from '../services/firestore';
import { baixarPdf } from '../services/pdf';
import type { Experiencia, Formacao, Perfil } from '../types';
import { estruturarCurriculo, montarCurriculo, perfilVazio, traducoesFaltando } from '../utils/carreira';
import { mesAtual } from '../utils/mes';
import { htmlCurriculo, nomeDeArquivo } from '../utils/pdf';
import { criarEstilos } from '../theme';

// Aba "Currículo": junta perfil, experiências e formação num texto (ou PDF) no idioma escolhido.
export default function CurriculoScreen() {
  const s = useEstilos();
  const { idioma } = useIdiomaDoc();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [experiencias, setExperiencias] = useState<Experiencia[] | null>(null);
  const [formacoes, setFormacoes] = useState<Formacao[] | null>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [gerando, setGerando] = useState(false);

  useEffect(() => {
    const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');
    const subs = [
      fs.ouvirPerfil((p) => setPerfil({ ...perfilVazio, ...p }), falha),
      fs.ouvirExperiencias(setExperiencias, falha),
      fs.ouvirFormacoes(setFormacoes, falha),
    ];
    return () => subs.forEach((u) => u());
  }, []);

  const pronto = perfil !== null && experiencias !== null && formacoes !== null;
  const texto = useMemo(
    () => (pronto ? montarCurriculo(perfil, experiencias, formacoes, mesAtual(), idioma) : ''),
    [pronto, perfil, experiencias, formacoes, idioma],
  );
  const faltando = useMemo(
    () => (pronto ? traducoesFaltando(perfil, experiencias, formacoes, idioma) : []),
    [pronto, perfil, experiencias, formacoes, idioma],
  );

  const compartilhar = async () => {
    setAviso('');
    try {
      await Share.share({ message: texto, title: 'Currículo' });
    } catch {
      setAviso('Não foi possível abrir o compartilhamento. Selecione o texto abaixo e copie.');
    }
  };

  const baixar = async () => {
    if (!pronto) return;
    setAviso('');
    setGerando(true);
    try {
      const doc = estruturarCurriculo(perfil, experiencias, formacoes, mesAtual(), idioma);
      const onde = await baixarPdf(htmlCurriculo(doc, idioma), nomeDeArquivo('Curriculo', perfil.nome, idioma));
      setAviso(
        onde === 'web'
          ? 'Na janela que abriu, escolha "Salvar como PDF" no destino da impressão.'
          : 'PDF pronto. Escolha onde salvar ou para quem enviar.',
      );
    } catch {
      setAviso('Não foi possível gerar o PDF. Tente de novo ou use "Compartilhar o texto".');
    } finally {
      setGerando(false);
    }
  };

  return (
    <TelaBase titulo="Currículo" subtitulo="Tudo organizado, pronto para baixar ou compartilhar">
      {erro ? <Text style={s.erro}>{erro}</Text> : null}
      {!pronto && !erro ? <Text style={s.suave}>Carregando…</Text> : null}

      {pronto ? (
        texto.trim() ? (
          <>
            <SeletorIdioma />
            {faltando.length ? (
              <Text style={s.alerta}>
                Sem tradução para este idioma (sai em português): {faltando.join(', ')}. Edite em Perfil,
                Experiências e Formação.
              </Text>
            ) : null}

            <Botao
              titulo={gerando ? 'Gerando PDF…' : 'Baixar currículo em PDF'}
              onPress={baixar}
              desativado={gerando}
            />
            <Botao titulo="Compartilhar o texto" tipo="suave" onPress={compartilhar} />
            {aviso ? <Text style={s.aviso}>{aviso}</Text> : null}

            <Card titulo="Pré-visualização">
              <Text selectable style={s.texto}>
                {texto}
              </Text>
            </Card>
          </>
        ) : (
          <Card titulo="Currículo vazio">
            <Text style={s.suave}>
              Comece pelo Perfil (nome, título e contato), depois cadastre Experiências e Formação.
            </Text>
          </Card>
        )
      ) : null}
    </TelaBase>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    erro: { color: cores.ruim, marginBottom: 12, fontSize: 14 },
    suave: { color: cores.suave, fontSize: 14, lineHeight: 20 },
    alerta: { color: cores.suave, fontSize: 13, lineHeight: 19, marginVertical: 8 },
    aviso: { color: cores.suave, fontSize: 13, textAlign: 'center', marginVertical: 8 },
    texto: { color: cores.texto, fontSize: 14, lineHeight: 21 },
  }),
);
