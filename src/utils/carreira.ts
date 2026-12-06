import type { Experiencia, Formacao, Perfil } from '../types';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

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

/** "2023-03" -> "mar/2023" */
export function rotuloMesCurto(mes: string): string {
  const [a, m] = mes.split('-').map(Number);
  return `${MESES[m - 1]}/${a}`;
}

/** Meses entre duas datas, contando os dois extremos (mar a mar = 1 mes). */
export function mesesEntre(inicio: string, fim: string): number {
  const [ai, mi] = inicio.split('-').map(Number);
  const [af, mf] = fim.split('-').map(Number);
  return (af - ai) * 12 + (mf - mi) + 1;
}

/** "1 ano e 9 meses", "5 meses", "2 anos". */
export function duracaoTexto(totalMeses: number): string {
  const n = Math.max(totalMeses, 1);
  const anos = Math.floor(n / 12);
  const meses = n % 12;
  const a = anos ? `${anos} ${anos === 1 ? 'ano' : 'anos'}` : '';
  const m = meses ? `${meses} ${meses === 1 ? 'mês' : 'meses'}` : '';
  return a && m ? `${a} e ${m}` : a || m;
}

/** "mar/2023 – atual · 1 ano e 9 meses" */
export function rotuloPeriodo(
  inicio: string | null,
  fim: string | null,
  atual: boolean,
  hoje: string,
): string {
  if (!inicio && !fim) return '';
  if (!inicio) return fim ? rotuloMesCurto(fim) : '';
  const ate = atual ? hoje : fim;
  const duracao = ate ? ` · ${duracaoTexto(mesesEntre(inicio, ate))}` : '';
  return `${rotuloMesCurto(inicio)} – ${atual ? 'atual' : fim ? rotuloMesCurto(fim) : '?'}${duracao}`;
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

// ---------- curriculo em texto ----------

function linhaFormacao(f: Formacao): string {
  const periodo = f.inicio || f.fim
    ? ` (${f.inicio ? rotuloMesCurto(f.inicio) : ''}${f.inicio && f.fim ? ' – ' : ''}${f.fim ? rotuloMesCurto(f.fim) : ''}${f.concluido ? '' : ', em andamento'})`
    : f.concluido ? '' : ' (em andamento)';
  const inst = f.instituicao.trim() ? ` — ${f.instituicao.trim()}` : '';
  return `• ${f.titulo}${inst}${periodo}${f.link ? `\n  ${f.link}` : ''}`;
}

/** Monta o curriculo em texto puro, pronto para compartilhar ou colar. */
export function montarCurriculo(
  perfil: Perfil,
  experiencias: Experiencia[],
  formacoes: Formacao[],
  hoje: string,
): string {
  const blocos: string[] = [];

  const cabecalho = [perfil.nome.trim().toUpperCase(), perfil.titulo.trim()];
  const contato = [perfil.email, perfil.telefone, perfil.cidade].map((x) => x.trim()).filter(Boolean).join(' · ');
  const links = [
    perfil.linkedin && `LinkedIn: ${normalizarUrl(perfil.linkedin)}`,
    perfil.github && `GitHub: ${normalizarUrl(perfil.github)}`,
    perfil.portfolio && `Portfólio: ${normalizarUrl(perfil.portfolio)}`,
  ].filter(Boolean) as string[];
  blocos.push([...cabecalho, contato, ...links].filter(Boolean).join('\n'));

  if (perfil.resumo.trim()) blocos.push(`RESUMO\n${perfil.resumo.trim()}`);

  if (experiencias.length) {
    const itens = ordenarExperiencias(experiencias).map((e) => {
      const topo = `${e.cargo} — ${e.empresa}${e.tipo ? ` (${e.tipo})` : ''}`;
      const periodo = rotuloPeriodo(e.inicio, e.fim, e.atual, hoje);
      const local = e.local ? `${e.local}` : '';
      const entregas = linhasDeDescricao(e.descricao).map((l) => `• ${l}`);
      return [topo, [periodo, local].filter(Boolean).join(' · '), ...entregas].filter(Boolean).join('\n');
    });
    blocos.push(`EXPERIÊNCIA PROFISSIONAL\n${itens.join('\n\n')}`);
  }

  const ordenadas = ordenarFormacoes(formacoes);
  const academicas = ordenadas.filter((f) => TIPOS_ACADEMICOS.includes(f.tipo));
  const cursos = ordenadas.filter((f) => f.tipo === 'Curso' || f.tipo === 'Certificação');
  const idiomas = ordenadas.filter((f) => f.tipo === 'Idioma');
  if (academicas.length) blocos.push(`FORMAÇÃO ACADÊMICA\n${academicas.map(linhaFormacao).join('\n')}`);
  if (cursos.length) blocos.push(`CURSOS E CERTIFICAÇÕES\n${cursos.map(linhaFormacao).join('\n')}`);
  if (idiomas.length) blocos.push(`IDIOMAS\n${idiomas.map(linhaFormacao).join('\n')}`);

  const habilidades = habilidadesDe(perfil.habilidades);
  if (habilidades.length) blocos.push(`HABILIDADES\n${habilidades.join(' · ')}`);

  return blocos.join('\n\n');
}
