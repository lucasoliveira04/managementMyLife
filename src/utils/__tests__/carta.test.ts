import { modeloPadrao, pendenciasDaCarta, preencherCarta } from '../carta';
import { montarCurriculo } from '../carreira';
import type { Experiencia, Formacao, Perfil } from '../../types';

// Pessoa FICTICIA (o repositorio e publico).
const perfil: Perfil = {
  nome: 'Ana Exemplo',
  titulo: 'Desenvolvedora Mobile | React Native · Firebase',
  titulo_en: 'Mobile Developer | React Native · Firebase',
  titulo_es: 'Desarrolladora Móvil | React Native · Firebase',
  resumo: 'Desenvolvedora com foco em aplicativos móveis.',
  resumo_en: 'Developer focused on mobile apps.',
  email: 'ana@exemplo.com',
  telefone: '(11) 90000-0000',
  cidade: 'São Paulo, SP',
  linkedin: 'linkedin.com/in/ana-exemplo',
  github: '',
  portfolio: '',
  habilidades: 'React Native, TypeScript, Firebase',
  habilidades_en: 'React Native, TypeScript, Firebase, Git',
};

const exps: Experiencia[] = [
  {
    id: 'a', empresa: 'Empresa X', cargo: 'Dev Pleno', cargo_en: 'Mid-level Developer', tipo: 'CLT', local: 'Remoto',
    inicio: '2024-03', fim: null, atual: true,
    descricao: 'Liderei a migração do app\nReduzi o tempo de carga em 30%\nParticipei de code reviews',
    descricao_en: 'Led the app migration\nReduced load time by 30%\nTook part in code reviews',
  },
];

const forms: Formacao[] = [
  { id: 'f', tipo: 'Graduação', titulo: 'Sistemas de Informação', titulo_en: 'Information Systems', instituicao: 'Universidade Y', inicio: '2021-02', fim: '2026-12', concluido: false, link: '' },
];

const dados = { empresa: 'Acme', vaga: 'Desenvolvedor Mobile', destinatario: '' };

describe('preencherCarta', () => {
  const modelo = '{{cidade}}, {{data}}\n\n{{saudacao}}\n\nVaga de {{vaga}} na {{empresa}}.';

  it('preenche empresa, vaga, cidade, data e a saudação padrão', () => {
    const t = preencherCarta(modelo, dados, perfil, '2026-12-06', 'pt');
    expect(t).toBe(
      'São Paulo, SP, 6 de dezembro de 2026\n\nÀ equipe de recrutamento da Acme,\n\nVaga de Desenvolvedor Mobile na Acme.',
    );
  });

  it('usa o nome do destinatário quando informado', () => {
    expect(preencherCarta('{{saudacao}}', { ...dados, destinatario: 'Maria Silva' }, perfil, '2026-12-06', 'pt')).toBe('Prezado(a) Maria Silva,');
    expect(preencherCarta('{{saudacao}}', { ...dados, destinatario: 'Maria Silva' }, perfil, '2026-12-06', 'en')).toBe('Dear Maria Silva,');
    expect(preencherCarta('{{saudacao}}', { ...dados, destinatario: 'Maria Silva' }, perfil, '2026-12-06', 'es')).toBe('Estimado(a) Maria Silva:');
  });

  it('a saudação sem destinatário muda de idioma', () => {
    expect(preencherCarta('{{saudacao}}', dados, perfil, '2026-12-06', 'en')).toBe('Dear Acme Hiring Team,');
    expect(preencherCarta('{{saudacao}}', dados, perfil, '2026-12-06', 'es')).toBe('Estimado equipo de selección de Acme:');
  });

  it('mostra um aviso entre colchetes no que ainda falta', () => {
    const t = preencherCarta('{{vaga}} / {{empresa}}', { empresa: '', vaga: '', destinatario: '' }, perfil, '2026-12-06', 'pt');
    expect(t).toBe('[vaga] / [empresa]');
    expect(preencherCarta('{{vaga}} / {{empresa}}', { empresa: '', vaga: '', destinatario: '' }, perfil, '2026-12-06', 'en')).toBe('[position] / [company]');
  });

  it('sem cidade não deixa uma vírgula solta no começo', () => {
    const t = preencherCarta('{{cidade}}, {{data}}', dados, { cidade: '' }, '2026-12-06', 'en');
    expect(t).toBe('December 6, 2026');
  });

  it('ignora marcadores desconhecidos', () => {
    expect(preencherCarta('a{{xyz}}b', dados, perfil, '2026-12-06', 'pt')).toBe('ab');
  });
});

describe('pendenciasDaCarta', () => {
  it('lista o que falta informar', () => {
    expect(pendenciasDaCarta({ empresa: '', vaga: '', destinatario: '' })).toEqual(['empresa', 'vaga']);
    expect(pendenciasDaCarta({ empresa: 'Acme', vaga: ' ', destinatario: '' })).toEqual(['vaga']);
    expect(pendenciasDaCarta(dados)).toEqual([]);
  });
});

describe('modeloPadrao', () => {
  it('monta uma carta com os dados do perfil e deixa os marcadores para preencher', () => {
    const m = modeloPadrao(perfil, exps, forms, '2026-12', 'pt');
    expect(m).toContain('{{cidade}}, {{data}}');
    expect(m).toContain('{{saudacao}}');
    expect(m).toContain('{{vaga}} na {{empresa}}');
    expect(m).toContain('Dev Pleno na Empresa X');
    expect(m).toContain('Ana Exemplo');
    expect(m).toContain('ana@exemplo.com');
  });

  it('destaca primeiro as entregas com números', () => {
    const m = modeloPadrao(perfil, exps, forms, '2026-12', 'pt');
    expect(m.indexOf('Reduzi o tempo de carga em 30%')).toBeGreaterThan(-1);
    expect(m.indexOf('Reduzi o tempo de carga em 30%')).toBeLessThan(m.indexOf('Liderei a migração do app'));
  });

  it('sai no idioma escolhido, com as traduções do perfil', () => {
    const en = modeloPadrao(perfil, exps, forms, '2026-12', 'en');
    expect(en).toContain('apply for the {{vaga}} position at {{empresa}}');
    expect(en).toContain('Mid-level Developer at Empresa X');
    expect(en).toContain('Reduced load time by 30%');
    expect(en).toContain('Sincerely,');
    expect(en).not.toContain('Reduzi');

    const es = modeloPadrao(perfil, exps, forms, '2026-12', 'es');
    expect(es).toContain('postularme al puesto de {{vaga}} en {{empresa}}');
    expect(es).toContain('Atentamente,');
  });

  it('funciona com o perfil vazio', () => {
    const m = modeloPadrao({ ...perfil, nome: '', titulo: '', email: '', telefone: '', habilidades: '' }, [], [], '2026-12', 'pt');
    expect(m).toContain('{{vaga}} na {{empresa}}');
    expect(m).toContain('Atenciosamente,');
  });
});

describe('curriculo em outro idioma', () => {
  it('usa as traduções e os títulos do idioma, e cai no português quando falta tradução', () => {
    const en = montarCurriculo(perfil, exps, forms, '2026-12', 'en');
    expect(en).toContain('Mobile Developer | React Native · Firebase');
    expect(en).toContain('SUMMARY\nDeveloper focused on mobile apps.');
    expect(en).toContain('PROFESSIONAL EXPERIENCE');
    expect(en).toContain('Mid-level Developer — Empresa X (CLT)');
    expect(en).toContain('Mar/2024 – present · 2 years and 10 months');
    expect(en).toContain('EDUCATION\n• Information Systems — Universidade Y (Feb/2021 – Dec/2026, in progress)');
    expect(en).toContain('SKILLS\nReact Native · TypeScript · Firebase · Git');

    const es = montarCurriculo(perfil, exps, forms, '2026-12', 'es');
    // sem resumo_es, o resumo cai no português; os títulos e as datas já saem em espanhol
    expect(es).toContain('RESUMEN\nDesenvolvedora com foco em aplicativos móveis.');
    expect(es).toContain('EXPERIENCIA PROFESIONAL');
    expect(es).toContain('mar/2024 – actual');
    expect(es).toContain('en curso');
    expect(es).toContain('HABILIDADES');
  });
});
