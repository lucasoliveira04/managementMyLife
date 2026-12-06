import type { Experiencia, Formacao, Perfil } from '../types';
import { estruturarCurriculo } from './carreira';
import { dataPorExtensoDoc, type Idioma } from './idiomas';

export interface DadosCarta {
  empresa: string;
  vaga: string;
  destinatario: string; // opcional: nome de quem vai ler
}

const FALTA: Record<Idioma, { empresa: string; vaga: string }> = {
  pt: { empresa: '[empresa]', vaga: '[vaga]' },
  en: { empresa: '[company]', vaga: '[position]' },
  es: { empresa: '[empresa]', vaga: '[puesto]' },
};

function saudacao(d: DadosCarta, idioma: Idioma): string {
  const empresa = d.empresa.trim() || FALTA[idioma].empresa;
  const nome = d.destinatario.trim();
  if (idioma === 'en') return nome ? `Dear ${nome},` : `Dear ${empresa} Hiring Team,`;
  if (idioma === 'es') return nome ? `Estimado(a) ${nome}:` : `Estimado equipo de selección de ${empresa}:`;
  return nome ? `Prezado(a) ${nome},` : `À equipe de recrutamento da ${empresa},`;
}

/**
 * Troca os marcadores do modelo pelos dados: {{empresa}}, {{vaga}}, {{saudacao}},
 * {{cidade}} e {{data}}. O que faltar vira um aviso entre colchetes, como "[empresa]".
 */
export function preencherCarta(
  modelo: string,
  dados: DadosCarta,
  perfil: Pick<Perfil, 'cidade'>,
  hojeIso: string,
  idioma: Idioma,
): string {
  const valores: Record<string, string> = {
    empresa: dados.empresa.trim() || FALTA[idioma].empresa,
    vaga: dados.vaga.trim() || FALTA[idioma].vaga,
    saudacao: saudacao(dados, idioma),
    cidade: perfil.cidade.trim(),
    data: dataPorExtensoDoc(hojeIso, idioma),
  };
  const texto = modelo.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, chave: string) => valores[chave] ?? '');
  // sem cidade, a primeira linha ficaria ", 6 de dezembro": tira a virgula solta
  return texto.replace(/^,\s*/, '');
}

/** O que o usuário ainda precisa informar para a carta ficar pronta. */
export function pendenciasDaCarta(dados: DadosCarta): ('empresa' | 'vaga')[] {
  const r: ('empresa' | 'vaga')[] = [];
  if (!dados.empresa.trim()) r.push('empresa');
  if (!dados.vaga.trim()) r.push('vaga');
  return r;
}

/**
 * Modelo de carta montado com os dados do perfil, usado quando o usuário ainda não
 * salvou um modelo próprio naquele idioma. Mantém os marcadores para preencher depois.
 */
export function modeloPadrao(
  perfil: Perfil,
  experiencias: Experiencia[],
  formacoes: Formacao[],
  hoje: string,
  idioma: Idioma,
): string {
  const d = estruturarCurriculo(perfil, experiencias, formacoes, hoje, idioma);
  const recente = d.experiencias[0];
  const destaques = recente
    ? [...recente.entregas.filter((l) => /\d/.test(l)), ...recente.entregas.filter((l) => !/\d/.test(l))].slice(0, 3)
    : [];
  const formacao = d.academica[0]?.texto;
  const tecnologias = d.habilidades.slice(0, 6).join(', ');
  const contato = [perfil.email.trim(), perfil.telefone.trim()].filter(Boolean).join(' · ');
  const links = d.links.map((l) => l.url.replace(/^https?:\/\//, '')).join(' · ');

  const T = {
    pt: {
      abertura: `Escrevo para me candidatar à vaga de {{vaga}} na {{empresa}}.${d.titulo ? ` Sou ${d.titulo.split('|')[0].trim()}` : ''}${d.titulo ? ' e acredito que minha experiência pode contribuir com o time.' : ''}`,
      exp: recente ? `Minha experiência mais recente: ${recente.topo.replace(' — ', ' na ')}.` : '',
      dest: destaques.length ? 'Entre minhas entregas:' : '',
      form: formacao ? `Formação: ${formacao}.` : '',
      tec: tecnologias ? `Principais tecnologias e competências: ${tecnologias}.` : '',
      fecho: 'Ficarei feliz em conversar sobre como posso contribuir com a {{empresa}}.',
      contato: contato ? `Fico à disposição pelo contato ${contato}.` : 'Fico à disposição para uma conversa.',
      despedida: 'Atenciosamente,',
    },
    en: {
      abertura: `I am writing to apply for the {{vaga}} position at {{empresa}}.${d.titulo ? ` I am a ${d.titulo.split('|')[0].trim()}` : ''}${d.titulo ? ' and I believe my experience can contribute to your team.' : ''}`,
      exp: recente ? `My most recent experience: ${recente.topo.replace(' — ', ' at ')}.` : '',
      dest: destaques.length ? 'Among my accomplishments:' : '',
      form: formacao ? `Education: ${formacao}.` : '',
      tec: tecnologias ? `Main technologies and skills: ${tecnologias}.` : '',
      fecho: 'I would be glad to talk about how I can contribute to {{empresa}}.',
      contato: contato ? `You can reach me at ${contato}.` : 'I am available for a conversation.',
      despedida: 'Sincerely,',
    },
    es: {
      abertura: `Le escribo para postularme al puesto de {{vaga}} en {{empresa}}.${d.titulo ? ` Soy ${d.titulo.split('|')[0].trim()}` : ''}${d.titulo ? ' y creo que mi experiencia puede aportar al equipo.' : ''}`,
      exp: recente ? `Mi experiencia más reciente: ${recente.topo.replace(' — ', ' en ')}.` : '',
      dest: destaques.length ? 'Entre mis logros:' : '',
      form: formacao ? `Formación: ${formacao}.` : '',
      tec: tecnologias ? `Principales tecnologías y habilidades: ${tecnologias}.` : '',
      fecho: 'Me encantaría conversar sobre cómo puedo contribuir a {{empresa}}.',
      contato: contato ? `Quedo a su disposición en ${contato}.` : 'Quedo a su disposición para conversar.',
      despedida: 'Atentamente,',
    },
  }[idioma];

  const bloco2 = [T.exp, T.dest, ...destaques.map((l) => `• ${l}`)].filter(Boolean).join('\n');
  const bloco3 = [T.form, T.tec].filter(Boolean).join(' ');

  return [
    '{{cidade}}, {{data}}',
    '{{saudacao}}',
    T.abertura,
    bloco2,
    bloco3,
    `${T.fecho} ${T.contato}`,
    [T.despedida, d.nome, links].filter(Boolean).join('\n'),
  ]
    .filter((b) => b.trim())
    .join('\n\n');
}
