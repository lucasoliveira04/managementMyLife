import {
  completudePerfil,
  duracaoTexto,
  habilidadesDe,
  linhasDeDescricao,
  mesesEntre,
  mesParaTexto,
  montarCurriculo,
  normalizarUrl,
  ordenarExperiencias,
  ordenarFormacoes,
  perfilVazio,
  rotuloMesCurto,
  rotuloPeriodo,
  textoParaMes,
  traducoesFaltando,
} from '../carreira';
import type { Experiencia, Formacao, Perfil } from '../../types';

// Pessoa FICTICIA (o repositorio e publico).
const perfil: Perfil = {
  nome: 'Ana Exemplo',
  titulo: 'Desenvolvedora Mobile',
  resumo: 'Desenvolvedora com foco em aplicativos móveis.',
  email: 'ana@exemplo.com',
  telefone: '(11) 90000-0000',
  cidade: 'São Paulo, SP',
  linkedin: 'linkedin.com/in/ana-exemplo',
  github: 'github.com/ana-exemplo',
  portfolio: '',
  habilidades: 'React Native, TypeScript, Firebase, Git, SQL',
};

const exp = (id: string, extra: Partial<Experiencia> = {}): Experiencia => ({
  id,
  empresa: 'Empresa X',
  cargo: 'Dev Júnior',
  tipo: 'CLT',
  local: 'Remoto',
  inicio: '2023-03',
  fim: '2024-02',
  atual: false,
  descricao: 'Criei telas do app\nReduzi o tempo de carga em 30%',
  ...extra,
});

const form = (id: string, extra: Partial<Formacao> = {}): Formacao => ({
  id,
  tipo: 'Graduação',
  titulo: 'Sistemas de Informação',
  instituicao: 'Universidade Y',
  inicio: '2021-02',
  fim: '2024-12',
  concluido: false,
  link: '',
  ...extra,
});

describe('meses e periodos', () => {
  it('converte entre "AAAA-MM" e "MM/AAAA"', () => {
    expect(mesParaTexto('2023-03')).toBe('03/2023');
    expect(mesParaTexto(null)).toBe('');
    expect(textoParaMes('03/2023')).toBe('2023-03');
    expect(textoParaMes(' 12/1999 ')).toBe('1999-12');
  });

  it.each(['13/2023', '00/2023', '3/2023', '2023-03', 'março', ''])('rejeita "%s"', (t) => {
    expect(textoParaMes(t)).toBeNull();
  });

  it('formata o mes curto e conta os meses incluindo as pontas', () => {
    expect(rotuloMesCurto('2023-03')).toBe('mar/2023');
    expect(mesesEntre('2023-03', '2023-03')).toBe(1);
    expect(mesesEntre('2023-03', '2024-02')).toBe(12);
    expect(mesesEntre('2023-11', '2024-01')).toBe(3);
  });

  it('escreve a duracao em portugues', () => {
    expect(duracaoTexto(1)).toBe('1 mês');
    expect(duracaoTexto(5)).toBe('5 meses');
    expect(duracaoTexto(12)).toBe('1 ano');
    expect(duracaoTexto(24)).toBe('2 anos');
    expect(duracaoTexto(21)).toBe('1 ano e 9 meses');
  });

  it('monta o periodo, usando hoje quando e o trabalho atual', () => {
    expect(rotuloPeriodo('2023-03', '2024-02', false, '2026-12')).toBe('mar/2023 – fev/2024 · 1 ano');
    expect(rotuloPeriodo('2025-01', null, true, '2026-12')).toBe('jan/2025 – atual · 2 anos');
    expect(rotuloPeriodo(null, null, false, '2026-12')).toBe('');
    expect(rotuloPeriodo(null, '2024-12', false, '2026-12')).toBe('dez/2024');
  });
});

describe('ordenacao', () => {
  it('experiencias: atual primeiro, depois a que terminou mais recentemente', () => {
    const lista = [
      exp('a', { inicio: '2019-01', fim: '2020-01' }),
      exp('b', { inicio: '2024-03', fim: null, atual: true }),
      exp('c', { inicio: '2021-01', fim: '2022-06' }),
    ];
    expect(ordenarExperiencias(lista).map((e) => e.id)).toEqual(['b', 'c', 'a']);
  });

  it('formacoes: em andamento primeiro, depois as concluidas mais recentes', () => {
    const lista = [
      form('a', { concluido: true, fim: '2020-12' }),
      form('b', { concluido: false, fim: '2026-12' }),
      form('c', { concluido: true, fim: '2023-06' }),
    ];
    expect(ordenarFormacoes(lista).map((f) => f.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('texto', () => {
  it('separa habilidades por virgula, ponto e virgula ou linha, sem repetir', () => {
    expect(habilidadesDe('React, react; SQL\n Git ,, ')).toEqual(['React', 'SQL', 'Git']);
    expect(habilidadesDe('')).toEqual([]);
  });

  it('acrescenta https:// aos links', () => {
    expect(normalizarUrl('linkedin.com/in/x')).toBe('https://linkedin.com/in/x');
    expect(normalizarUrl('http://a.com')).toBe('http://a.com');
    expect(normalizarUrl('  ')).toBe('');
  });

  it('separa as entregas por linha, ignorando marcadores', () => {
    expect(linhasDeDescricao('- Fiz A\n• Fiz B\n\n  Fiz C')).toEqual(['Fiz A', 'Fiz B', 'Fiz C']);
  });
});

describe('completudePerfil', () => {
  it('um perfil vazio nao tem nada pronto', () => {
    const c = completudePerfil(perfilVazio, [], []);
    expect(c.percentual).toBe(0);
    expect(c.itens.every((i) => !i.ok)).toBe(true);
  });

  it('um perfil bem preenchido chega a 100%', () => {
    const longo = { ...perfil, resumo: 'x'.repeat(160) };
    const c = completudePerfil(longo, [exp('a')], [form('a')]);
    expect(c.percentual).toBe(1);
  });

  it('aponta o que falta', () => {
    const c = completudePerfil({ ...perfil, linkedin: '', resumo: 'curto' }, [exp('a', { descricao: '' })], []);
    const faltam = c.itens.filter((i) => !i.ok).map((i) => i.chave);
    expect(faltam).toEqual(expect.arrayContaining(['resumo', 'linkedin', 'entregas', 'formacao']));
    expect(faltam).not.toContain('nome');
    expect(c.percentual).toBeLessThan(1);
  });
});

describe('montarCurriculo', () => {
  const texto = montarCurriculo(
    perfil,
    [exp('a'), exp('b', { empresa: 'Empresa Z', cargo: 'Dev Pleno', inicio: '2024-03', fim: null, atual: true })],
    [
      form('f1'),
      form('f2', { tipo: 'Curso', titulo: 'React Native', instituicao: 'Plataforma W', concluido: true, inicio: null, fim: '2023-05' }),
      form('f3', { tipo: 'Idioma', titulo: 'Inglês', instituicao: 'Escola V', inicio: null, fim: null, concluido: true }),
    ],
    '2026-12',
  );

  it('abre com nome, titulo, contato e links', () => {
    const topo = texto.split('\n\n')[0];
    expect(topo).toContain('ANA EXEMPLO');
    expect(topo).toContain('Desenvolvedora Mobile');
    expect(topo).toContain('ana@exemplo.com · (11) 90000-0000 · São Paulo, SP');
    expect(topo).toContain('LinkedIn: https://linkedin.com/in/ana-exemplo');
    expect(topo).toContain('GitHub: https://github.com/ana-exemplo');
    expect(topo).not.toContain('Portfólio');
  });

  it('lista as experiencias do trabalho atual para o mais antigo, com as entregas', () => {
    expect(texto).toContain('EXPERIÊNCIA PROFISSIONAL');
    expect(texto.indexOf('Dev Pleno — Empresa Z')).toBeLessThan(texto.indexOf('Dev Júnior — Empresa X'));
    expect(texto).toContain('mar/2024 – atual · 2 anos e 10 meses');
    expect(texto).toContain('• Reduzi o tempo de carga em 30%');
  });

  it('separa formacao, cursos, idiomas e habilidades', () => {
    expect(texto).toContain('FORMAÇÃO ACADÊMICA\n• Sistemas de Informação — Universidade Y (fev/2021 – dez/2024, em andamento)');
    expect(texto).toContain('CURSOS E CERTIFICAÇÕES\n• React Native — Plataforma W (mai/2023)');
    expect(texto).toContain('IDIOMAS\n• Inglês — Escola V');
    expect(texto).toContain('HABILIDADES\nReact Native · TypeScript · Firebase · Git · SQL');
  });

  it('escreve uma formacao sem instituicao sem deixar um traco solto', () => {
    const so = montarCurriculo(
      { ...perfilVazio, nome: 'Fulano' },
      [],
      [form('i', { tipo: 'Idioma', titulo: 'Inglês avançado', instituicao: '', inicio: null, fim: null, concluido: true })],
      '2026-12',
    );
    expect(so).toContain('IDIOMAS\n• Inglês avançado');
    expect(so).not.toContain('Inglês avançado —');
  });

  it('omite as secoes sem conteudo', () => {
    const so = montarCurriculo({ ...perfilVazio, nome: 'Fulano' }, [], [], '2026-12');
    expect(so).toBe('FULANO');
  });
});

describe('traducoesFaltando', () => {
  const base = { ...perfil, titulo_en: 'Mobile Developer' };
  const e1 = exp('a', { cargo_en: 'Dev', descricao_en: 'Did things' });
  const e2 = exp('b'); // sem traducao
  const f1 = form('a', { titulo_en: 'Information Systems' });
  const f2 = form('b');

  it('em portugues nunca falta nada', () => {
    expect(traducoesFaltando(perfilVazio, [e2], [f2], 'pt')).toEqual([]);
  });

  it('lista o que está sem tradução no idioma escolhido', () => {
    expect(traducoesFaltando(base, [e1, e2], [f1, f2], 'en')).toEqual([
      'resumo', 'habilidades', '1 experiência', '1 formação',
    ]);
  });

  it('as traduções de outro idioma não contam', () => {
    expect(traducoesFaltando(base, [e1], [f1], 'es')).toEqual([
      'título', 'resumo', 'habilidades', '1 experiência', '1 formação',
    ]);
  });

  it('não cobra tradução do que está vazio e fica sem pendências quando tudo existe', () => {
    const completo = { ...base, resumo_en: 'x', habilidades_en: 'y' };
    expect(traducoesFaltando(completo, [e1], [f1], 'en')).toEqual([]);
    expect(traducoesFaltando({ ...perfilVazio, nome: 'Fulano' }, [], [], 'en')).toEqual([]);
  });
});
