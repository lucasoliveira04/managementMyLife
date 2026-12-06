import { estruturarCurriculo } from '../carreira';
import { escaparHtml, htmlCarta, htmlCurriculo, nomeDeArquivo } from '../pdf';
import type { Experiencia, Formacao, Perfil } from '../../types';

// Pessoa FICTICIA (o repositorio e publico).
const perfil: Perfil = {
  nome: 'Ana <Exemplo> & Cia',
  titulo: 'Desenvolvedora Mobile',
  titulo_en: 'Mobile Developer',
  resumo: 'Resumo "com aspas" e <tags>.',
  email: 'ana@exemplo.com',
  telefone: '',
  cidade: 'São Paulo, SP',
  linkedin: 'linkedin.com/in/ana-exemplo',
  github: '',
  portfolio: 'ana.dev',
  habilidades: 'React Native, TypeScript',
};
const exps: Experiencia[] = [
  { id: 'a', empresa: 'Empresa X', cargo: 'Dev', tipo: '', local: '', inicio: '2024-03', fim: null, atual: true, descricao: 'Fiz <b>algo</b>\nOutra entrega' },
];
const forms: Formacao[] = [
  { id: 'f', tipo: 'Curso', titulo: 'React Native', instituicao: 'Plataforma W', inicio: null, fim: '2023-05', concluido: true, link: 'plataforma.com/cert/1' },
];

describe('escaparHtml', () => {
  it('neutraliza caracteres especiais', () => {
    expect(escaparHtml(`<a href="x">&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  });
});

describe('htmlCurriculo', () => {
  const html = htmlCurriculo(estruturarCurriculo(perfil, exps, forms, '2026-12', 'pt'), 'pt');

  it('é uma página A4 completa com o conteúdo', () => {
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('@page { size: A4');
    expect(html).toContain('lang="pt-BR"');
    expect(html).toContain('EXPERIÊNCIA PROFISSIONAL');
    expect(html).toContain('<li>Fiz &lt;b&gt;algo&lt;/b&gt;</li>');
    expect(html).toContain('Portfólio: ana.dev');
  });

  it('nunca deixa texto do usuário virar tag (segurança)', () => {
    expect(html).not.toContain('<b>algo</b>');
    expect(html).toContain('ANA &lt;EXEMPLO&gt; &amp; CIA');
    expect(html).not.toContain('<tags>');
  });

  it('muda o idioma da página e dos títulos', () => {
    const en = htmlCurriculo(estruturarCurriculo(perfil, exps, forms, '2026-12', 'en'), 'en');
    expect(en).toContain('lang="en-US"');
    expect(en).toContain('PROFESSIONAL EXPERIENCE');
    expect(en).toContain('Mobile Developer');
    expect(en).toContain('Portfolio: ana.dev');
    const es = htmlCurriculo(estruturarCurriculo(perfil, exps, forms, '2026-12', 'es'), 'es');
    expect(es).toContain('EXPERIENCIA PROFESIONAL');
    expect(es).toContain('Portafolio: ana.dev');
  });

  it('omite as seções vazias', () => {
    const so = htmlCurriculo(estruturarCurriculo({ ...perfil, resumo: '' }, [], [], '2026-12', 'pt'), 'pt');
    expect(so).not.toContain('EXPERIÊNCIA PROFISSIONAL');
    expect(so).not.toContain('RESUMO');
  });
});

describe('htmlCarta', () => {
  it('separa os parágrafos e escapa o texto', () => {
    const html = htmlCarta('Olá <você>\n\nSegundo parágrafo\ncom quebra', 'pt');
    expect(html).toContain('<p>Olá &lt;você&gt;</p>');
    expect(html).toContain('<p>Segundo parágrafo\ncom quebra</p>');
    expect(html).toContain('class="carta"');
  });
});

describe('nomeDeArquivo', () => {
  it('gera um nome seguro com o idioma', () => {
    expect(nomeDeArquivo('Curriculo', 'Lúcia de Oliveira Çampos', 'en')).toBe('Curriculo-Lucia-de-Oliveira-Campos-EN');
    expect(nomeDeArquivo('Carta', '', 'pt')).toBe('Carta-PT');
  });
});
