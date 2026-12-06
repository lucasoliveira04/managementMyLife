import React, { useEffect, useMemo, useState } from 'react';
import { Share, StyleSheet, Text } from 'react-native';
import TelaBase from '../components/TelaBase';
import SeletorIdioma from '../components/SeletorIdioma';
import FormularioModal, { type CampoForm } from '../components/FormularioModal';
import { Botao, Campo, Card } from '../components/ui';
import { useIdiomaDoc } from '../navigation/IdiomaDocContext';
import * as fs from '../services/firestore';
import { baixarPdf } from '../services/pdf';
import type { Carta, Experiencia, Formacao, Perfil } from '../types';
import { perfilVazio } from '../utils/carreira';
import { modeloPadrao, pendenciasDaCarta, preencherCarta } from '../utils/carta';
import { hojeISO } from '../utils/data';
import { IDIOMAS } from '../utils/idiomas';
import { mesAtual } from '../utils/mes';
import { htmlCarta, nomeDeArquivo } from '../utils/pdf';
import { criarEstilos } from '../theme';

// Aba "Carta": carta de apresentação no idioma escolhido, com empresa e vaga trocáveis.
export default function CartaScreen() {
  const s = useEstilos();
  const { idioma } = useIdiomaDoc();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [experiencias, setExperiencias] = useState<Experiencia[] | null>(null);
  const [formacoes, setFormacoes] = useState<Formacao[] | null>(null);
  const [carta, setCarta] = useState<Carta | null>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [gerando, setGerando] = useState(false);
  const [editando, setEditando] = useState(false);

  const [empresa, setEmpresa] = useState('');
  const [vaga, setVaga] = useState('');
  const [destinatario, setDestinatario] = useState('');

  useEffect(() => {
    const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');
    const subs = [
      fs.ouvirPerfil((p) => setPerfil({ ...perfilVazio, ...p }), falha),
      fs.ouvirExperiencias(setExperiencias, falha),
      fs.ouvirFormacoes(setFormacoes, falha),
      fs.ouvirCarta(setCarta, falha),
    ];
    return () => subs.forEach((u) => u());
  }, []);

  const pronto = perfil !== null && experiencias !== null && formacoes !== null && carta !== null;
  const rotuloIdioma = IDIOMAS.find((i) => i.id === idioma)?.rotulo ?? '';

  // o modelo salvo no idioma; sem ele, um modelo montado com os dados do perfil
  const salvo = carta?.[`texto_${idioma}` as keyof Carta]?.trim() ?? '';
  const modelo = useMemo(
    () => (pronto ? salvo || modeloPadrao(perfil, experiencias, formacoes, mesAtual(), idioma) : ''),
    [pronto, salvo, perfil, experiencias, formacoes, idioma],
  );
  const dados = { empresa, vaga, destinatario };
  const texto = useMemo(
    () => (pronto ? preencherCarta(modelo, dados, perfil, hojeISO(), idioma) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pronto, modelo, empresa, vaga, destinatario, perfil, idioma],
  );
  const pendencias = pendenciasDaCarta(dados);

  const campos: CampoForm[] = [
    {
      chave: 'texto',
      rotulo: `Modelo da carta (${rotuloIdioma})`,
      tipo: 'multilinha',
      altura: 260,
      placeholder: 'Use {{empresa}}, {{vaga}}, {{saudacao}}, {{cidade}} e {{data}} onde quiser',
      obrigatorio: true,
    },
  ];

  const salvarModelo = async (v: Record<string, string>) => {
    await fs.salvarCarta({ [`texto_${idioma}`]: v.texto.trim() });
    setEditando(false);
  };

  const compartilhar = async () => {
    setAviso('');
    try {
      await Share.share({ message: texto, title: 'Carta de apresentação' });
    } catch {
      setAviso('Não foi possível abrir o compartilhamento. Selecione o texto abaixo e copie.');
    }
  };

  const baixar = async () => {
    if (!pronto) return;
    setAviso('');
    setGerando(true);
    try {
      const onde = await baixarPdf(htmlCarta(texto, idioma), nomeDeArquivo('Carta', perfil.nome, idioma));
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
    <>
      <TelaBase titulo="Carta" subtitulo="Carta de apresentação pronta para a vaga">
        {erro ? <Text style={s.erro}>{erro}</Text> : null}
        {!pronto && !erro ? <Text style={s.suave}>Carregando…</Text> : null}

        {pronto ? (
          <>
            <SeletorIdioma />

            <Card titulo="Para qual vaga?">
              <Campo rotulo="Empresa" value={empresa} onChangeText={setEmpresa} placeholder="Ex.: Acme" />
              <Campo rotulo="Vaga" value={vaga} onChangeText={setVaga} placeholder="Ex.: Desenvolvedor Back-End" />
              <Campo
                rotulo="Nome de quem vai ler (opcional)"
                value={destinatario}
                onChangeText={setDestinatario}
                placeholder="Ex.: Maria Silva"
              />
            </Card>

            {pendencias.length ? (
              <Text style={s.alerta}>
                Preencha {pendencias.map((p) => (p === 'empresa' ? 'a empresa' : 'a vaga')).join(' e ')} para a
                carta ficar completa.
              </Text>
            ) : null}

            <Botao
              titulo={gerando ? 'Gerando PDF…' : 'Baixar carta em PDF'}
              onPress={baixar}
              desativado={gerando}
            />
            <Botao titulo="Compartilhar o texto" tipo="suave" onPress={compartilhar} />
            <Botao titulo="Editar o modelo" tipo="suave" onPress={() => setEditando(true)} />
            {aviso ? <Text style={s.aviso}>{aviso}</Text> : null}

            <Card titulo="Pré-visualização">
              <Text selectable style={s.texto}>
                {texto}
              </Text>
            </Card>
            <Text style={s.suave}>
              {salvo
                ? `Usando o seu modelo salvo em ${rotuloIdioma}.`
                : `Modelo montado com os seus dados em ${rotuloIdioma}. Use "Editar o modelo" para ajustar e salvar.`}
            </Text>
          </>
        ) : null}
      </TelaBase>

      <FormularioModal
        visivel={editando}
        titulo="Editar o modelo da carta"
        campos={campos}
        inicial={{ texto: modelo }}
        onSalvar={salvarModelo}
        onFechar={() => setEditando(false)}
      />
    </>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    erro: { color: cores.ruim, marginBottom: 12, fontSize: 14 },
    suave: { color: cores.suave, fontSize: 13, lineHeight: 19, marginTop: 4 },
    alerta: { color: cores.suave, fontSize: 13, lineHeight: 19, marginBottom: 8 },
    aviso: { color: cores.suave, fontSize: 13, textAlign: 'center', marginVertical: 8 },
    texto: { color: cores.texto, fontSize: 14, lineHeight: 22 },
  }),
);
