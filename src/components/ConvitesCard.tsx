import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import FormularioModal, { ErroDeFormulario, type CampoForm } from './FormularioModal';
import { Botao, Card } from './ui';
import * as fs from '../services/firestore';
import { criarConvidado, enviarRedefinicao } from '../services/convites';
import { copiarOuCompartilhar } from '../services/compartilhar';
import { LINK_DO_APP } from '../config/admin';
import type { Convidado } from '../types';
import { erroDoConvite, gerarSenha, textoDoConvite, validarConvite } from '../utils/convites';
import { criarEstilos, useCores } from '../theme';

const CAMPOS: CampoForm[] = [
  { chave: 'nome', rotulo: 'Nome da pessoa', tipo: 'texto', placeholder: 'Ex.: Maria Silva', obrigatorio: true },
  { chave: 'email', rotulo: 'E-mail', tipo: 'texto', placeholder: 'maria@exemplo.com', obrigatorio: true },
  { chave: 'senha', rotulo: 'Senha temporária (opcional)', tipo: 'texto', placeholder: 'Deixe vazio para gerar uma' },
];

/** Convidar pessoas e gerenciar o acesso delas. So aparece para o dono do app. */
export default function ConvitesCard() {
  const s = useEstilos();
  const cores = useCores();
  const [lista, setLista] = useState<Convidado[] | null>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [aberto, setAberto] = useState(false);
  const [convite, setConvite] = useState<{ nome: string; email: string; senha: string } | null>(null);

  useEffect(
    () => fs.ouvirConvidados(setLista, () => setErro(erroDoConvite('permission-denied'))),
    [],
  );

  const convidar = async (v: Record<string, string>) => {
    const senha = v.senha.trim() || gerarSenha();
    try {
      await criarConvidado(v.nome, v.email, senha);
    } catch (e: any) {
      // o modal mostra o erro e fica aberto
      throw new ErroDeFormulario(erroDoConvite(e?.code ?? e?.name ?? (e?.message ? String(e.message).slice(0, 80) : undefined)));
    }
    setAberto(false);
    setConvite({ nome: v.nome.trim(), email: v.email.trim().toLowerCase(), senha });
  };

  const alternarAcesso = async (c: Convidado) => {
    setAviso('');
    try {
      await fs.atualizarConvidado(c.id, { ativo: !c.ativo });
    } catch {
      setAviso('Não foi possível alterar o acesso.');
    }
  };

  const redefinir = async (c: Convidado) => {
    setAviso('');
    try {
      await enviarRedefinicao(c.email);
      setAviso(`Link de nova senha enviado para ${c.email}.`);
    } catch {
      setAviso('Não foi possível enviar o link agora.');
    }
  };

  const compartilhar = async () => {
    if (!convite) return;
    try {
      const r = await copiarOuCompartilhar(textoDoConvite(convite.nome, convite.email, convite.senha, LINK_DO_APP));
      setAviso(r === 'copiado' ? 'Convite copiado.' : '');
    } catch {
      setAviso('Não foi possível compartilhar.');
    }
  };

  return (
    <>
      <Card titulo="Convidados">
        <Text style={s.ajuda}>
          Só você vê esta área. Crie a conta da pessoa aqui e mande o e-mail e a senha para ela.
        </Text>
        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        {(lista ?? []).map((c) => (
          <View key={c.id} style={s.item}>
            <View style={{ flex: 1 }}>
              <Text style={s.nome}>{c.nome}</Text>
              <Text style={s.ajuda}>{c.email}</Text>
              <Text style={[s.status, { color: c.ativo ? cores.ok : cores.ruim }]}>
                {c.ativo ? 'Acesso liberado' : 'Acesso bloqueado'}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 8 }}>
              <Pressable onPress={() => redefinir(c)} accessibilityLabel={`Enviar link de senha para ${c.nome}`}>
                <Text style={s.acao}>Link de senha</Text>
              </Pressable>
              <Pressable
                onPress={() => alternarAcesso(c)}
                accessibilityLabel={`${c.ativo ? 'Bloquear' : 'Reativar'} ${c.nome}`}
              >
                <Text style={[s.acao, c.ativo && { color: cores.ruim }]}>{c.ativo ? 'Bloquear' : 'Reativar'}</Text>
              </Pressable>
            </View>
          </View>
        ))}
        {lista && lista.length === 0 && !erro ? <Text style={s.ajuda}>Ninguém convidado ainda.</Text> : null}
        {aviso ? <Text style={s.ajuda}>{aviso}</Text> : null}

        <View style={{ height: 8 }} />
        <Botao titulo="+ Convidar pessoa" onPress={() => setAberto(true)} />
      </Card>

      <FormularioModal
        visivel={aberto}
        titulo="Convidar pessoa"
        campos={CAMPOS}
        validar={(v) => validarConvite(v.nome, v.email, v.senha)}
        onSalvar={convidar}
        onFechar={() => setAberto(false)}
      />

      <Modal visible={!!convite} transparent animationType="fade" onRequestClose={() => setConvite(null)}>
        <View style={s.fundo}>
          <View style={s.folha}>
            <Text style={s.titulo}>Conta criada</Text>
            {convite ? (
              <>
                <Text style={s.ajuda}>Mande estes dados para {convite.nome}. A senha só aparece agora.</Text>
                <Text style={s.dado} selectable>E-mail: {convite.email}</Text>
                <Text style={s.dado} selectable>Senha: {convite.senha}</Text>
              </>
            ) : null}
            <Botao titulo="Compartilhar convite" onPress={compartilhar} />
            <Botao titulo="Fechar" tipo="suave" onPress={() => setConvite(null)} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const useEstilos = criarEstilos((cores) =>
  StyleSheet.create({
    ajuda: { color: cores.suave, fontSize: 13, marginTop: 2, lineHeight: 18 },
    erro: { color: cores.ruim, fontSize: 13, marginTop: 8 },
    item: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: cores.borda,
    },
    nome: { color: cores.texto, fontSize: 15, fontWeight: '700' },
    status: { fontSize: 12, fontWeight: '600', marginTop: 2 },
    acao: { color: cores.primaria, fontWeight: '700', fontSize: 13 },
    fundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 },
    folha: { backgroundColor: cores.bg, borderRadius: 16, padding: 20, maxWidth: 420, width: '100%', alignSelf: 'center' },
    titulo: { fontSize: 20, fontWeight: '800', color: cores.texto, marginBottom: 8 },
    dado: { color: cores.texto, fontSize: 16, fontWeight: '600', marginTop: 10 },
  }),
);
