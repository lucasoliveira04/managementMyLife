import React, { useEffect, useMemo, useState } from 'react';
import { Share, StyleSheet, Text } from 'react-native';
import TelaBase from '../components/TelaBase';
import { Botao, Card } from '../components/ui';
import * as fs from '../services/firestore';
import type { Experiencia, Formacao, Perfil } from '../types';
import { montarCurriculo, perfilVazio } from '../utils/carreira';
import { mesAtual } from '../utils/mes';
import { criarEstilos } from '../theme';

// Aba "Currículo": junta perfil, experiências e formação num texto pronto para usar.
export default function CurriculoScreen() {
  const s = useEstilos();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [experiencias, setExperiencias] = useState<Experiencia[] | null>(null);
  const [formacoes, setFormacoes] = useState<Formacao[] | null>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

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
    () => (pronto ? montarCurriculo(perfil, experiencias, formacoes, mesAtual()) : ''),
    [pronto, perfil, experiencias, formacoes],
  );

  const compartilhar = async () => {
    setAviso('');
    try {
      await Share.share({ message: texto, title: 'Currículo' });
    } catch {
      setAviso('Não foi possível abrir o compartilhamento. Selecione o texto abaixo e copie.');
    }
  };

  return (
    <TelaBase titulo="Currículo" subtitulo="Tudo organizado num texto, pronto para usar">
      {erro ? <Text style={s.erro}>{erro}</Text> : null}
      {!pronto && !erro ? <Text style={s.suave}>Carregando…</Text> : null}

      {pronto ? (
        texto.trim() ? (
          <>
            <Botao titulo="Compartilhar ou copiar o currículo" onPress={compartilhar} />
            {aviso ? <Text style={s.aviso}>{aviso}</Text> : null}
            <Text style={s.dica}>
              Ele usa o que está em Perfil, Experiências e Formação. Para o LinkedIn, copie o resumo, as
              entregas de cada experiência e as habilidades.
            </Text>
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
    aviso: { color: cores.suave, fontSize: 13, textAlign: 'center', marginTop: 6 },
    dica: { color: cores.suave, fontSize: 13, lineHeight: 19, marginVertical: 12 },
    texto: { color: cores.texto, fontSize: 14, lineHeight: 21 },
  }),
);
