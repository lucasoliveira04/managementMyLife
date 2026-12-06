import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import TelaBase from '../components/TelaBase';
import FormularioModal, { type CampoForm } from '../components/FormularioModal';
import { Botao, Card } from '../components/ui';
import * as fs from '../services/firestore';
import type { Experiencia } from '../types';
import {
  linhasDeDescricao,
  mesParaTexto,
  ordenarExperiencias,
  rotuloPeriodo,
  textoParaMes,
  TIPOS_EXPERIENCIA,
} from '../utils/carreira';
import { mesAtual } from '../utils/mes';
import { criarEstilos } from '../theme';

const CAMPOS: CampoForm[] = [
  { chave: 'cargo', rotulo: 'Cargo', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: Desenvolvedor Mobile' },
  { chave: 'empresa', rotulo: 'Empresa', tipo: 'texto', obrigatorio: true, placeholder: 'Nome da empresa' },
  { chave: 'tipo', rotulo: 'Tipo de vínculo', tipo: 'opcoes', opcoes: TIPOS_EXPERIENCIA },
  { chave: 'local', rotulo: 'Local', tipo: 'texto', placeholder: 'Cidade ou Remoto' },
  { chave: 'inicio', rotulo: 'Início', tipo: 'mes', obrigatorio: true },
  { chave: 'atual', rotulo: 'Trabalho aqui atualmente', tipo: 'sim_nao' },
  { chave: 'fim', rotulo: 'Fim', tipo: 'mes', ocultoSe: (v) => v.atual === 'sim' },
  {
    chave: 'descricao',
    rotulo: 'O que você fez e entregou',
    tipo: 'multilinha',
    placeholder: 'Uma entrega por linha. Prefira resultados: "Reduzi o tempo de carga em 30%"',
  },
];

function validar(v: Record<string, string>): string | null {
  if (v.atual === 'sim') return null;
  if (!v.fim?.trim()) return 'Informe o fim ou marque "Trabalho aqui atualmente".';
  const ini = textoParaMes(v.inicio);
  const fim = textoParaMes(v.fim);
  if (ini && fim && fim < ini) return 'O fim não pode ser antes do início.';
  return null;
}

// Aba "Experiências": trabalhos, do mais recente para o mais antigo.
export default function ExperienciasScreen() {
  const s = useEstilos();
  const [lista, setLista] = useState<Experiencia[] | null>(null);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Experiencia | null>(null);

  useEffect(
    () =>
      fs.ouvirExperiencias(setLista, () =>
        setErro('Não foi possível carregar as experiências. Verifique a conexão.'),
      ),
    [],
  );

  const ordenada = useMemo(() => ordenarExperiencias(lista ?? []), [lista]);
  const hoje = mesAtual();

  const abrir = (e: Experiencia | null) => {
    setEditando(e);
    setAberto(true);
  };

  const salvar = async (v: Record<string, string>) => {
    const atual = v.atual === 'sim';
    const dados = {
      cargo: v.cargo.trim(),
      empresa: v.empresa.trim(),
      tipo: v.tipo,
      local: v.local.trim(),
      inicio: textoParaMes(v.inicio) as string,
      atual,
      fim: atual ? null : textoParaMes(v.fim),
      descricao: v.descricao.trim(),
    };
    if (editando) await fs.atualizarExperiencia(editando.id, dados);
    else await fs.adicionarExperiencia(dados);
    setAberto(false);
  };

  const excluir = async () => {
    if (editando) await fs.removerExperiencia(editando.id);
    setAberto(false);
  };

  return (
    <>
      <TelaBase titulo="Experiências" subtitulo="Seus trabalhos, do mais recente ao mais antigo">
        {erro ? <Text style={s.erro}>{erro}</Text> : null}
        {lista === null && !erro ? <Text style={s.suave}>Carregando…</Text> : null}

        {lista !== null && ordenada.length === 0 ? (
          <Card titulo="Nenhuma experiência ainda">
            <Text style={s.suave}>
              Cadastre seus trabalhos, estágios e freelas. Eles alimentam o currículo e a "força do perfil".
            </Text>
          </Card>
        ) : null}

        {ordenada.map((e) => (
          <Pressable
            key={e.id}
            onPress={() => abrir(e)}
            accessibilityRole="button"
            accessibilityLabel={`Editar ${e.cargo} em ${e.empresa}`}
          >
            <Card>
              <Text style={s.cargo}>{e.cargo}</Text>
              <Text style={s.empresa}>
                {e.empresa}
                {e.tipo ? ` · ${e.tipo}` : ''}
              </Text>
              <Text style={s.suave}>{rotuloPeriodo(e.inicio, e.fim, e.atual, hoje)}</Text>
              {e.local ? <Text style={s.suave}>{e.local}</Text> : null}
              {linhasDeDescricao(e.descricao).length ? (
                <View style={{ marginTop: 8 }}>
                  {linhasDeDescricao(e.descricao).map((l, i) => (
                    <Text key={i} style={s.entrega}>
                      • {l}
                    </Text>
                  ))}
                </View>
              ) : null}
            </Card>
          </Pressable>
        ))}

        <Botao titulo="+ Nova experiência" onPress={() => abrir(null)} />
      </TelaBase>

      <FormularioModal
        visivel={aberto}
        titulo={editando ? 'Editar experiência' : 'Nova experiência'}
        campos={CAMPOS}
        inicial={
          editando
            ? {
                cargo: editando.cargo,
                empresa: editando.empresa,
                tipo: editando.tipo,
                local: editando.local,
                inicio: mesParaTexto(editando.inicio),
                atual: editando.atual ? 'sim' : '',
                fim: mesParaTexto(editando.fim),
                descricao: editando.descricao,
              }
            : undefined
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
    cargo: { fontSize: 17, fontWeight: '800', color: cores.texto },
    empresa: { fontSize: 14, color: cores.primaria, fontWeight: '600', marginTop: 2, marginBottom: 4 },
    entrega: { color: cores.texto, fontSize: 14, lineHeight: 21 },
  }),
);
