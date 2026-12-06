import type { Experiencia, Formacao, Perfil } from '../types';
import { emIdioma, textosDe, traduzirTipo, type Idioma } from './idiomas';

export const TIPOS_EXPERIENCIA = ['CLT', 'PJ', 'Estágio', 'Freelance', 'Voluntário', 'Outro'];
export const TIPOS_ACADEMICOS = ['Graduação', 'Pós-graduação', 'Técnico'];
export const TIPOS_FORMACAO = [...TIPOS_ACADEMICOS, 'Curso', 'Certificação', 'Idioma'];

export const perfilVazio: Perfil = {
  nome: '', titulo: '', resumo: '', email: '', telefone: '', cidade: '',
  linkedin: '', github: '', portfolio: '', habilidades: '',
};

// ---------- meses ("AAAA-MM" <-> "MM/AAAA") ----------

/** "2023-03" -> "03/2023" */
export function mesParaTexto(mes: string | null | undefined): string {
  if (!mes) return '';
  const [a, m] = mes.split('-');
  return `${m}/${a}`;
}

/** "03/2023" -> "2023-03"; null se o formato for invalido. */
export function textoParaMes(texto: string): string | null {
  const m = texto.trim().match(/^(0[1-9]|1[0-2])\/(\d{4})$/);
  return m ? `${m[2]}-${m[1]}` : null;
}

/** "2023-03" -> "mar/2023" (pt), "Mar/2023" (en), "mar/2023" (es) */
export function rotuloMesCurto(mes: string, idioma: Idioma = 'pt'): string {
  const [a, m] = mes.split('-').map(Number);
  return `${textosDe(idioma).mesesCurtos[m - 1]}/${a}`;
}

/** Meses entre duas datas, contando os dois extremos (mar a mar = 1 mes). */
export function mesesEntre(inicio: string, fim: string): number {
  const [ai, mi] = inicio.split('-').map(Number);
  const [af, mf] = fim.split('-').map(Number);
  return (af - ai) * 12 + (mf - mi) + 1;
}

/** "1 ano e 9 meses", "5 meses", "2 anos" (e equivalentes em ingles e espanhol). */
export function duracaoTexto(totalMeses: number, idioma: Idioma = 'pt'): string {
  const t = textosDe(idioma);
  const n = Math.max(totalMeses, 1);
  const anos = Math.floor(n / 12);
  const meses = n % 12;
  const a = anos ? `${anos} ${anos === 1 ? t.ano : t.anos}` : '';
  const m = meses ? `${meses} ${meses === 1 ? t.mes : t.meses}` : '';
  return a && m ? `${a} ${t.e} ${m}` : a || m;
}

/** "mar/2023 – atual · 1 ano e 9 meses" */
export function rotuloPeriodo(
  inicio: string | null,
  fim: string | null,
  atual: boolean,
  hoje: string,
  idioma: Idioma = 'pt',
): string {
  if (!inicio && !fim) return '';
  if (!inicio) return fim ? rotuloMesCurto(fim, idioma) : '';
  const ate = atual ? hoje : fim;
  const duracao = ate ? ` · ${duracaoTexto(mesesEntre(inicio, ate), idioma)}` : '';
  const fimTxt = atual ? textosDe(idioma).atual : fim ? rotuloMesCurto(fim, idioma) : '?';
  return `${rotuloMesCurto(inicio, idioma)} – ${fimTxt}${duracao}`;
}

// ---------- ordenacao ----------

/** Mais recente primeiro: o trabalho atual no topo, depois pelo fim e pelo inicio. */
export function ordenarExperiencias(lista: Experiencia[]): Experiencia[] {
  return [...lista].sort((a, b) => {
    if (a.atual !== b.atual) return a.atual ? -1 : 1;
    const fa = a.fim ?? '';
    const fb = b.fim ?? '';
    if (fa !== fb) return fb.localeCompare(fa);
    return b.inicio.localeCompare(a.inicio);
  });
}

export function ordenarFormacoes(lista: Formacao[]): Formacao[] {
  return [...lista].sort((a, b) => {
    if (a.concluido !== b.concluido) return a.concluido ? 1 : -1; // em andamento primeiro
    return (b.fim ?? b.inicio ?? '').localeCompare(a.fim ?? a.inicio ?? '');
  });
}

// ---------- texto ----------

export function habilidadesDe(texto: string): string[] {
  const vistas = new Set<string>();
  return texto
    .split(/[,;\n]/)
    .map((h) => h.trim())
    .filter((h) => {
      const k = h.toLowerCase();
      if (!h || vistas.has(k)) return false;
      vistas.add(k);
      return true;
    });
}

/** Garante "https://" para o link poder ser aberto. */
export function normalizarUrl(url: string): string {
  const t = url.trim();
  if (!t) return '';
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

export const linhasDeDescricao = (descricao: string): string[] =>
  descricao.split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);

// ---------- completude do perfil ----------

export interface ItemCompletude {
  chave: string;
  texto: string;
  ok: boolean;
}

export interface Completude {
  itens: ItemCompletude[];
  percentual: number; // 0..1
}

/** Checklist no estilo "forca do perfil" do LinkedIn. */
export function completudePerfil(
  perfil: Perfil,
  experiencias: Experiencia[],
  formacoes: Formacao[],
): Completude {
  const itens: ItemCompletude[] = [
    { chave: 'nome', texto: 'Nome e título profissional', ok: !!perfil.nome.trim() && !!perfil.titulo.trim() },
    { chave: 'contato', texto: 'E-mail ou telefone para contato', ok: !!(perfil.email.trim() || perfil.telefone.trim()) },
    { chave: 'resumo', texto: 'Resumo com pelo menos 150 caracteres', ok: perfil.resumo.trim().length >= 150 },
    { chave: 'linkedin', texto: 'Link do LinkedIn', ok: !!perfil.linkedin.trim() },
    { chave: 'experiencia', texto: 'Pelo menos uma experiência', ok: experiencias.length > 0 },
    {
      chave: 'entregas',
      texto: 'Experiências com o que você entregou',
      ok: experiencias.length > 0 && experiencias.every((e) => linhasDeDescricao(e.descricao).length > 0),
    },
    { chave: 'formacao', texto: 'Pelo menos uma formação ou curso', ok: formacoes.length > 0 },
    { chave: 'habilidades', texto: 'Pelo menos 5 habilidades', ok: habilidadesDe(perfil.habilidades).length >= 5 },
  ];
  return { itens, percentual: itens.filter((i) => i.ok).length / itens.length };
}

// ---------- curriculo (estrutura + texto) ----------

export interface ItemExperienciaDoc {
  topo: string; // "Cargo — Empresa (Tipo)"
  periodo: string; // "mar/2023 – atual · 1 ano · Local"
  entregas: string[];
}

export interface ItemFormacaoDoc {
  texto: string; // "Titulo — Instituicao (periodo)"
  link: string;
}

/** O curriculo ja no idioma escolhido, em partes, para virar texto ou PDF. */
export interface DocCurriculo {
  nome: string;
  titulo: string;
  contato: string; // "email · telefone · cidade"
  links: { rotulo: string; url: string }[];
  resumo: string;
  experiencias: ItemExperienciaDoc[];
  academica: ItemFormacaoDoc[];
  cursos: ItemFormacaoDoc[];
  idiomas: ItemFormacaoDoc[];
  habilidades: string[];
}

function itemFormacao(f: Formacao, idioma: Idioma): ItemFormacaoDoc {
  const t = textosDe(idioma);
  const titulo = emIdioma(f, 'titulo', idioma);
  const inst = f.instituicao.trim() ? ` — ${f.instituicao.trim()}` : '';
  let periodo = '';
  if (f.inicio || f.fim) {
    const ini = f.inicio ? rotuloMesCurto(f.inicio, idioma) : '';
    const fim = f.fim ? rotuloMesCurto(f.fim, idioma) : '';
    periodo = ` (${ini}${ini && fim ? ' – ' : ''}${fim}${f.concluido ? '' : `, ${t.emAndamento}`})`;
  } else if (!f.concluido) {
    periodo = ` (${t.emAndamento})`;
  }
  return { texto: `${titulo}${inst}${periodo}`, link: f.link };
}

export function estruturarCurriculo(
  perfil: Perfil,
  experiencias: Experiencia[],
  formacoes: Formacao[],
  hoje: string,
  idioma: Idioma = 'pt',
): DocCurriculo {
  const t = textosDe(idioma);

  const links = [
    perfil.linkedin && { rotulo: 'LinkedIn', url: normalizarUrl(perfil.linkedin) },
    perfil.github && { rotulo: 'GitHub', url: normalizarUrl(perfil.github) },
    perfil.portfolio && { rotulo: t.portfolio, url: normalizarUrl(perfil.portfolio) },
  ].filter(Boolean) as { rotulo: string; url: string }[];

  const itensExp = ordenarExperiencias(experiencias).map((e) => {
    const tipo = e.tipo ? ` (${traduzirTipo(e.tipo, idioma)})` : '';
    const periodo = [rotuloPeriodo(e.inicio, e.fim, e.atual, hoje, idioma), e.local]
      .filter(Boolean)
      .join(' · ');
    return {
      topo: `${emIdioma(e, 'cargo', idioma)} — ${e.empresa}${tipo}`,
      periodo,
      entregas: linhasDeDescricao(emIdioma(e, 'descricao', idioma)),
    };
  });

  const ordenadas = ordenarFormacoes(formacoes);
  const doTipo = (tipos: string[]) =>
    ordenadas.filter((f) => tipos.includes(f.tipo)).map((f) => itemFormacao(f, idioma));

  return {
    nome: perfil.nome.trim(),
    titulo: emIdioma(perfil, 'titulo', idioma).trim(),
    contato: [perfil.email, perfil.telefone, perfil.cidade].map((x) => x.trim()).filter(Boolean).join(' · '),
    links,
    resumo: emIdioma(perfil, 'resumo', idioma).trim(),
    experiencias: itensExp,
    academica: doTipo(TIPOS_ACADEMICOS),
    cursos: doTipo(['Curso', 'Certificação']),
    idiomas: doTipo(['Idioma']),
    habilidades: habilidadesDe(emIdioma(perfil, 'habilidades', idioma)),
  };
}

/** Monta o curriculo em texto puro, pronto para compartilhar ou colar. */
export function montarCurriculo(
  perfil: Perfil,
  experiencias: Experiencia[],
  formacoes: Formacao[],
  hoje: string,
  idioma: Idioma = 'pt',
): string {
  const d = estruturarCurriculo(perfil, experiencias, formacoes, hoje, idioma);
  const t = textosDe(idioma);
  const linhaForm = (f: ItemFormacaoDoc) => `• ${f.texto}${f.link ? `\n  ${f.link}` : ''}`;

  const blocos: string[] = [];
  blocos.push(
    [
      d.nome.toUpperCase(),
      d.titulo,
      d.contato,
      ...d.links.map((l) => `${l.rotulo}: ${l.url}`),
    ]
      .filter(Boolean)
      .join('\n'),
  );
  if (d.resumo) blocos.push(`${t.resumo}\n${d.resumo}`);
  if (d.experiencias.length) {
    const itens = d.experiencias.map((e) =>
      [e.topo, e.periodo, ...e.entregas.map((l) => `• ${l}`)].filter(Boolean).join('\n'),
    );
    blocos.push(`${t.experiencia}\n${itens.join('\n\n')}`);
  }
  if (d.academica.length) blocos.push(`${t.formacaoAcademica}\n${d.academica.map(linhaForm).join('\n')}`);
  if (d.cursos.length) blocos.push(`${t.cursos}\n${d.cursos.map(linhaForm).join('\n')}`);
  if (d.idiomas.length) blocos.push(`${t.idiomas}\n${d.idiomas.map(linhaForm).join('\n')}`);
  if (d.habilidades.length) blocos.push(`${t.habilidades}\n${d.habilidades.join(' · ')}`);
  return blocos.join('\n\n');
}

/**
 * O que ainda está sem tradução no idioma escolhido (nesses itens o documento usa o
 * português). Devolve rótulos como ["título", "resumo", "2 experiências"].
 */
export function traducoesFaltando(
  perfil: Perfil,
  experiencias: Experiencia[],
  formacoes: Formacao[],
  idioma: Idioma,
): string[] {
  if (idioma === 'pt') return [];
  // "tem tradução" = o campo `campo_en` / `campo_es` existe e não está vazio
  const tem = (obj: object, campo: string): boolean => {
    const v = (obj as Record<string, unknown>)[`${campo}_${idioma}`];
    return typeof v === 'string' && v.trim() !== '';
  };
  const r: string[] = [];
  if (perfil.titulo.trim() && !tem(perfil, 'titulo')) r.push('título');
  if (perfil.resumo.trim() && !tem(perfil, 'resumo')) r.push('resumo');
  if (perfil.habilidades.trim() && !tem(perfil, 'habilidades')) r.push('habilidades');
  const exp = experiencias.filter((e) => !tem(e, 'cargo') || (e.descricao.trim() && !tem(e, 'descricao'))).length;
  if (exp) r.push(`${exp} ${exp === 1 ? 'experiência' : 'experiências'}`);
  const form = formacoes.filter((f) => !tem(f, 'titulo')).length;
  if (form) r.push(`${form} ${form === 1 ? 'formação' : 'formações'}`);
  return r;
}
