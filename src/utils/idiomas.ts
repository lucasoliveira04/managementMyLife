// Idiomas dos documentos (currículo e carta). O resto do app continua em português.

export type Idioma = 'pt' | 'en' | 'es';

export const IDIOMAS: { id: Idioma; rotulo: string }[] = [
  { id: 'pt', rotulo: 'PT-BR' },
  { id: 'en', rotulo: 'EN-US' },
  { id: 'es', rotulo: 'ES' },
];

export interface TextosDocumento {
  resumo: string;
  experiencia: string;
  formacaoAcademica: string;
  cursos: string;
  idiomas: string;
  habilidades: string;
  portfolio: string;
  atual: string;
  emAndamento: string;
  e: string; // "1 ano e 9 meses"
  ano: string;
  anos: string;
  mes: string;
  meses: string;
  mesesCurtos: string[];
  locale: string;
}

const TEXTOS: Record<Idioma, TextosDocumento> = {
  pt: {
    resumo: 'RESUMO',
    experiencia: 'EXPERIÊNCIA PROFISSIONAL',
    formacaoAcademica: 'FORMAÇÃO ACADÊMICA',
    cursos: 'CURSOS E CERTIFICAÇÕES',
    idiomas: 'IDIOMAS',
    habilidades: 'HABILIDADES',
    portfolio: 'Portfólio',
    atual: 'atual',
    emAndamento: 'em andamento',
    e: 'e',
    ano: 'ano',
    anos: 'anos',
    mes: 'mês',
    meses: 'meses',
    mesesCurtos: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
    locale: 'pt-BR',
  },
  en: {
    resumo: 'SUMMARY',
    experiencia: 'PROFESSIONAL EXPERIENCE',
    formacaoAcademica: 'EDUCATION',
    cursos: 'COURSES AND CERTIFICATIONS',
    idiomas: 'LANGUAGES',
    habilidades: 'SKILLS',
    portfolio: 'Portfolio',
    atual: 'present',
    emAndamento: 'in progress',
    e: 'and',
    ano: 'year',
    anos: 'years',
    mes: 'month',
    meses: 'months',
    mesesCurtos: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    locale: 'en-US',
  },
  es: {
    resumo: 'RESUMEN',
    experiencia: 'EXPERIENCIA PROFESIONAL',
    formacaoAcademica: 'FORMACIÓN ACADÉMICA',
    cursos: 'CURSOS Y CERTIFICACIONES',
    idiomas: 'IDIOMAS',
    habilidades: 'HABILIDADES',
    portfolio: 'Portafolio',
    atual: 'actual',
    emAndamento: 'en curso',
    e: 'y',
    ano: 'año',
    anos: 'años',
    mes: 'mes',
    meses: 'meses',
    mesesCurtos: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
    locale: 'es-ES',
  },
};

export const textosDe = (i: Idioma): TextosDocumento => TEXTOS[i];

// Tipos que o usuário escolhe em português; no documento saem no idioma escolhido.
const TIPOS: Record<string, { en: string; es: string }> = {
  'Estágio': { en: 'Internship', es: 'Prácticas' },
  'Freelance': { en: 'Freelance', es: 'Freelance' },
  'Voluntário': { en: 'Volunteer', es: 'Voluntariado' },
  'Outro': { en: 'Other', es: 'Otro' },
  'Graduação': { en: "Bachelor's degree", es: 'Grado' },
  'Pós-graduação': { en: 'Postgraduate', es: 'Posgrado' },
  'Técnico': { en: 'Technical', es: 'Técnico' },
  'Curso': { en: 'Course', es: 'Curso' },
  'Certificação': { en: 'Certification', es: 'Certificación' },
  'Idioma': { en: 'Language', es: 'Idioma' },
};

export function traduzirTipo(tipo: string, idioma: Idioma): string {
  if (idioma === 'pt') return tipo;
  return TIPOS[tipo]?.[idioma] ?? tipo;
}

const MESES_LONGOS: Record<Idioma, string[]> = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
};

/** Data da carta por extenso: "6 de dezembro de 2026" / "December 6, 2026" / "6 de diciembre de 2026". */
export function dataPorExtensoDoc(iso: string, idioma: Idioma): string {
  const [a, m, d] = iso.split('-').map(Number);
  const mes = MESES_LONGOS[idioma][m - 1];
  if (idioma === 'en') return `${mes} ${d}, ${a}`;
  return `${d} de ${mes} de ${a}`;
}

/** Texto de um campo no idioma; se faltar a tradução, cai no português. */
export function emIdioma<T extends object>(obj: T, campo: string, idioma: Idioma): string {
  const rec = obj as Record<string, unknown>;
  if (idioma !== 'pt') {
    const traduzido = rec[`${campo}_${idioma}`];
    if (typeof traduzido === 'string' && traduzido.trim()) return traduzido;
  }
  const base = rec[campo];
  return typeof base === 'string' ? base : '';
}
