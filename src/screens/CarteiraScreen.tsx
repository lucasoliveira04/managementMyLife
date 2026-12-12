import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import TelaBase from '../components/TelaBase';
import BotaoOlho from '../components/BotaoOlho';
import { useBRL } from '../navigation/PrivacidadeContext';
import FormularioModal, { type CampoForm } from '../components/FormularioModal';
import { Botao, Card, Chip } from '../components/ui';
import * as fs from '../services/firestore';
import type { Cartao, ChavePix, CompraParcelada } from '../types';
import { centavosParaTexto, parseBRL } from '../utils/money';
import { mesAtual, rotuloMes } from '../utils/mes';
import { estiloDoBanco } from '../utils/bancos';
import { usoDoCartao } from '../utils/parcelas';
import { TIPOS_PIX, formatarChavePix, normalizarChavePix, validarChavePix } from '../utils/pix';
import { criarEstilos, useCores } from '../theme';

const CAMPOS_CARTAO: CampoForm[] = [
  { chave: 'nome', rotulo: 'Nome do cartão', tipo: 'texto', placeholder: 'Ex.: Nubank', obrigatorio: true },
  { chave: 'limite', rotulo: 'Limite (R$)', tipo: 'dinheiro', placeholder: '0,00' },
  { chave: 'fechamento', rotulo: 'Dia do fechamento da fatura', tipo: 'texto', placeholder: 'Ex.: 10' },
  { chave: 'vencimento', rotulo: 'Dia do vencimento', tipo: 'texto', placeholder: 'Ex.: 17' },
];

const CAMPOS_PIX: CampoForm[] = [
  { chave: 'apelido', rotulo: 'Apelido', tipo: 'texto', placeholder: 'Ex.: Meu CPF', obrigatorio: true },
  { chave: 'tipo', rotulo: 'Tipo da chave', tipo: 'opcoes', opcoes: [...TIPOS_PIX], obrigatorio: true },
  { chave: 'chave', rotulo: 'Chave', tipo: 'texto', placeholder: 'Ex.: 123.456.789-09', obrigatorio: true },
  { chave: 'banco', rotulo: 'Banco (opcional)', tipo: 'texto', placeholder: 'Ex.: Nubank' },
];

/** "10" -> 10; fora de 1..31 -> undefined. */
function diaDoMes(t: string): number | undefined {
  const n = Math.floor(Number(t.replace(/\D/g, '')));
  return n >= 1 && n <= 31 ? n : undefined;
}

/** Copia na web; no celular abre o menu de compartilhar (sem modulo nativo extra). */
async function copiarChave(texto: string): Promise<'copiado' | 'compartilhado'> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(texto);
    return 'copiado';
  }
  await Share.share({ message: texto });
  return 'compartilhado';
}

type Aba = 'cartoes' | 'pix';

// Carteira: cartoes de credito (ligados as compras parceladas) e chaves Pix.
export default function CarteiraScreen() {
  const s = useEstilos();
  const brl = useBRL();
  const cores = useCores();
  const hoje = mesAtual();
  const [aba, setAba] = useState<Aba>('cartoes');
  const [cartoes, setCartoes] = useState<Cartao[] | null>(null);
  const [compras, setCompras] = useState<CompraParcelada[]>([]);
  const [chaves, setChaves] = useState<ChavePix[] | null>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const [cartaoAberto, setCartaoAberto] = useState(false);
  const [editandoCartao, setEditandoCartao] = useState<Cartao | null>(null);
  const [pixAberto, setPixAberto] = useState(false);
  const [editandoPix, setEditandoPix] = useState<ChavePix | null>(null);

  useEffect(() => {
    const falha = () => setErro('Não foi possível carregar os dados. Verifique a conexão.');
    const a = fs.ouvirCartoes(setCartoes, falha);
    const b = fs.ouvirCompras(setCompras, falha);
    const c = fs.ouvirChavesPix(setChaves, falha);
    return () => {
      a();
      b();
      c();
    };
  }, []);

  const abrirCartao = (c: Cartao | null) => {
    setEditandoCartao(c);
    setCartaoAberto(true);
  };
  const salvarCartao = async (v: Record<string, string>) => {
    const dados = {
      nome: v.nome.trim(),
      limite: parseBRL(v.limite),
      diaFechamento: diaDoMes(v.fechamento),
      diaVencimento: diaDoMes(v.vencimento),
    };
    if (editandoCartao) await fs.atualizarCartao(editandoCartao.id, dados);
    else await fs.adicionarCartao(dados);
    setCartaoAberto(false);
  };
  const excluirCartao = async () => {
    if (editandoCartao) await fs.removerCartao(editandoCartao.id);
    setCartaoAberto(false);
  };
  const comprasDoCartao = editandoCartao
    ? compras.filter((c) => c.cartaoId === editandoCartao.id).length
    : 0;

  const abrirPix = (c: ChavePix | null) => {
    setEditandoPix(c);
    setPixAberto(true);
  };
  const validarPix = (v: Record<string, string>) => validarChavePix(v.tipo, v.chave);
  const salvarPix = async (v: Record<string, string>) => {
    const dados = {
      apelido: v.apelido.trim(),
      tipo: v.tipo,
      chave: normalizarChavePix(v.tipo, v.chave),
      banco: v.banco.trim() || undefined,
    };
    if (editandoPix) await fs.atualizarChavePix(editandoPix.id, dados);
    else await fs.adicionarChavePix(dados);
    setPixAberto(false);
  };
  const excluirPix = async () => {
    if (editandoPix) await fs.removerChavePix(editandoPix.id);
    setPixAberto(false);
  };

  const copiar = async (c: ChavePix) => {
    setAviso('');
    try {
      const r = await copiarChave(c.chave);
      setAviso(r === 'copiado' ? `Chave "${c.apelido}" copiada.` : '');
    } catch {
      setAviso('Não foi possível copiar a chave.');
    }
  };

  const carregando = cartoes === null || chaves === null;

  return (
    <>
      <TelaBase titulo="Carteira" subtitulo="Seus cartões e chaves Pix" acao={<BotaoOlho />}>
        <View style={s.abas}>
          <Chip texto="Cartões" ativo={aba === 'cartoes'} onPress={() => setAba('cartoes')} />
          <Chip texto="Chaves Pix" ativo={aba === 'pix'} onPress={() => setAba('pix')} />
        </View>

        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        {carregando && !erro ? (
          <Text style={s.suave}>Carregando…</Text>
        ) : aba === 'cartoes' ? (
          <>
            {(cartoes ?? []).length === 0 ? (
              <Card>
                <Text style={s.suave}>
                  Nenhum cartão ainda. Cadastre o primeiro para relacionar suas compras parceladas.
                </Text>
              </Card>
            ) : (
              (cartoes ?? []).map((c) => {
                const u = usoDoCartao(c, compras, hoje);
                const e = estiloDoBanco(c.nome);
                const apagado = { color: e.texto, opacity: 0.8, fontSize: 13 } as const;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => abrirCartao(c)}
                    accessibilityLabel={`Editar cartão ${c.nome}`}
                    style={[s.cartao, { backgroundColor: e.fundo }]}
                  >
                    <View style={s.topo}>
                      <View style={[s.selo, { backgroundColor: e.texto }]}>
                        <Text style={[s.seloTxt, { color: e.fundo }]}>{e.sigla}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.nome, { color: e.texto }]}>{c.nome}</Text>
                        <Text style={apagado}>
                          {c.diaFechamento ? `Fecha dia ${c.diaFechamento}` : 'Fechamento não informado'}
                          {c.diaVencimento ? ` · vence dia ${c.diaVencimento}` : ''}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[s.valor, { color: e.texto }]}>{brl(u.faturaDoMes)}</Text>
                        <Text style={apagado}>fatura de {rotuloMes(hoje)}</Text>
                      </View>
                    </View>
                    {c.limite > 0 ? (
                      <View style={[s.trilho, { backgroundColor: e.texto + '33' }]}>
                        <View
                          style={{
                            width: `${Math.round(u.usoDoLimite * 100)}%`,
                            height: '100%',
                            borderRadius: 4,
                            backgroundColor: e.detalhe,
                          }}
                        />
                      </View>
                    ) : null}
                    <View style={s.linhaCartao}>
                      <Text style={apagado}>Parcelas em aberto</Text>
                      <Text style={{ color: e.texto, fontWeight: '700' }}>{brl(u.comprometido)}</Text>
                    </View>
                    {u.disponivel !== null ? (
                      <View style={s.linhaCartao}>
                        <Text style={apagado}>Limite disponível</Text>
                        <Text style={{ color: e.texto, fontWeight: '700' }}>{brl(u.disponivel)}</Text>
                      </View>
                    ) : null}
                    <Text style={[apagado, { marginTop: 6 }]}>
                      {u.compras} compra{u.compras === 1 ? '' : 's'} parcelada{u.compras === 1 ? '' : 's'} em aberto
                    </Text>
                  </Pressable>
                );
              })
            )}
            <Botao titulo="+ Novo cartão" onPress={() => abrirCartao(null)} />
          </>
        ) : (
          <>
            {(chaves ?? []).length === 0 ? (
              <Card>
                <Text style={s.suave}>Nenhuma chave Pix ainda. Guarde aqui as que você usa para receber.</Text>
              </Card>
            ) : (
              (chaves ?? []).map((c) => (
                <Card key={c.id}>
                  <Pressable onPress={() => abrirPix(c)} accessibilityLabel={`Editar chave ${c.apelido}`}>
                    <Text style={s.nome}>{c.apelido}</Text>
                    <View style={s.pixLinha}>
                      <Text style={s.suave}>{c.tipo}</Text>
                      {c.banco ? (
                        <View style={[s.bancoChip, { backgroundColor: estiloDoBanco(c.banco).fundo }]}>
                          <Text style={[s.bancoChipTxt, { color: estiloDoBanco(c.banco).texto }]}>{c.banco}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={s.chave} selectable>
                      {formatarChavePix(c.tipo, c.chave)}
                    </Text>
                  </Pressable>
                  <Botao
                    titulo={Platform.OS === 'web' ? 'Copiar chave' : 'Compartilhar chave'}
                    tipo="suave"
                    onPress={() => copiar(c)}
                  />
                </Card>
              ))
            )}
            {aviso ? <Text style={s.aviso}>{aviso}</Text> : null}
            <Botao titulo="+ Nova chave Pix" onPress={() => abrirPix(null)} />
          </>
        )}
      </TelaBase>

      <FormularioModal
        visivel={cartaoAberto}
        titulo={editandoCartao ? 'Editar cartão' : 'Novo cartão'}
        campos={CAMPOS_CARTAO}
        inicial={
          editandoCartao
            ? {
                nome: editandoCartao.nome,
                limite: editandoCartao.limite ? centavosParaTexto(editandoCartao.limite) : '',
                fechamento: editandoCartao.diaFechamento ? String(editandoCartao.diaFechamento) : '',
                vencimento: editandoCartao.diaVencimento ? String(editandoCartao.diaVencimento) : '',
              }
            : undefined
        }
        onSalvar={salvarCartao}
        onExcluir={editandoCartao ? excluirCartao : undefined}
        bloqueioExcluir={
          comprasDoCartao > 0
            ? `Há ${comprasDoCartao} compra${comprasDoCartao === 1 ? '' : 's'} parcelada${comprasDoCartao === 1 ? '' : 's'} neste cartão. Exclua-as na aba Parcelas antes de excluir o cartão.`
            : undefined
        }
        onFechar={() => setCartaoAberto(false)}
      />

      <FormularioModal
        visivel={pixAberto}
        titulo={editandoPix ? 'Editar chave Pix' : 'Nova chave Pix'}
        campos={CAMPOS_PIX}
        inicial={
          editandoPix
            ? {
                apelido: editandoPix.apelido,
                tipo: editandoPix.tipo,
                chave: formatarChavePix(editandoPix.tipo, editandoPix.chave),
                banco: editandoPix.banco ?? '',
              }
            : undefined
        }
        validar={validarPix}
        onSalvar={salvarPix}
        onExcluir={editandoPix ? excluirPix : undefined}
        onFechar={() => setPixAberto(false)}
      />
    </>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    abas: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
    erro: { color: cores.ruim, marginBottom: 12, fontSize: 14 },
    aviso: { color: cores.suave, fontSize: 13, textAlign: 'center', marginBottom: 8 },
    suave: { color: cores.suave, fontSize: 13, marginTop: 2, lineHeight: 18 },
    topo: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 8 },
    nome: { color: cores.texto, fontSize: 16, fontWeight: '700' },
    valor: { color: cores.texto, fontSize: 16, fontWeight: '700' },
    cartao: { borderRadius: 18, padding: 16, marginBottom: 14 },
    selo: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
    seloTxt: { fontSize: 14, fontWeight: '800' },
    trilho: { height: 8, borderRadius: 4, overflow: 'hidden', marginVertical: 6 },
    linhaCartao: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
    pixLinha: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
    bancoChip: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
    bancoChipTxt: { fontSize: 11, fontWeight: '700' },
    chave: { color: cores.texto, fontSize: 15, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  }),
);
