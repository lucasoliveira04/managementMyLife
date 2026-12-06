import type { DocCurriculo } from './carreira';
import { textosDe, type Idioma } from './idiomas';

/** Escapa o texto do usuário antes de ir para dentro do HTML do PDF. */
export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CSS = `
  @page { size: A4; margin: 16mm 15mm; }
  * { box-sizing: border-box; }
  body { font-family: Helvetica, Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #1b2430; margin: 0; }
  h1 { font-size: 22pt; margin: 0; letter-spacing: 0.5px; }
  .titulo { color: #2f5fd0; font-size: 11.5pt; margin: 2px 0 6px; }
  .contato { color: #4a5568; font-size: 9.5pt; margin: 1px 0; }
  .contato a { color: #2f5fd0; text-decoration: none; }
  h2 { font-size: 11pt; letter-spacing: 1px; color: #1d3a8a; border-bottom: 1px solid #c9d3e6; padding-bottom: 2px; margin: 16px 0 6px; }
  .item { margin-bottom: 10px; page-break-inside: avoid; }
  .topo { font-weight: bold; }
  .periodo { color: #5b6677; font-size: 9.5pt; margin-bottom: 2px; }
  ul { margin: 3px 0 0; padding-left: 16px; }
  li { margin-bottom: 2px; }
  p { margin: 0 0 10px; }
  .carta p { margin-bottom: 12px; white-space: pre-line; }
  .carta { font-size: 11pt; line-height: 1.55; }
`;

function pagina(titulo: string, corpo: string, idioma: Idioma): string {
  const lang = textosDe(idioma).locale;
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${escaparHtml(titulo)}</title><style>${CSS}</style></head><body>${corpo}</body></html>`;
}

/** HTML (A4) do currículo, a partir da mesma estrutura usada no texto. */
export function htmlCurriculo(doc: DocCurriculo, idioma: Idioma): string {
  const t = textosDe(idioma);
  const e = escaparHtml;
  const secao = (titulo: string, conteudo: string) => (conteudo ? `<h2>${e(titulo)}</h2>${conteudo}` : '');
  const formacao = (itens: DocCurriculo['academica']) =>
    itens.length
      ? `<ul>${itens
          .map((f) => `<li>${e(f.texto)}${f.link ? ` <span class="contato">${e(f.link)}</span>` : ''}</li>`)
          .join('')}</ul>`
      : '';

  const experiencias = doc.experiencias
    .map(
      (x) =>
        `<div class="item"><div class="topo">${e(x.topo)}</div>${x.periodo ? `<div class="periodo">${e(x.periodo)}</div>` : ''}${
          x.entregas.length ? `<ul>${x.entregas.map((l) => `<li>${e(l)}</li>`).join('')}</ul>` : ''
        }</div>`,
    )
    .join('');

  const links = doc.links
    .map((l) => `<a href="${e(l.url)}">${e(l.rotulo)}: ${e(l.url.replace(/^https?:\/\//, ''))}</a>`)
    .join(' &nbsp;•&nbsp; ');

  const cabecalho = `<h1>${e(doc.nome.toUpperCase())}</h1>${doc.titulo ? `<div class="titulo">${e(doc.titulo)}</div>` : ''}${
    doc.contato ? `<div class="contato">${e(doc.contato)}</div>` : ''
  }${links ? `<div class="contato">${links}</div>` : ''}`;

  const corpo = [
    cabecalho,
    secao(t.resumo, doc.resumo ? `<p>${e(doc.resumo)}</p>` : ''),
    secao(t.experiencia, experiencias),
    secao(t.formacaoAcademica, formacao(doc.academica)),
    secao(t.cursos, formacao(doc.cursos)),
    secao(t.idiomas, formacao(doc.idiomas)),
    secao(t.habilidades, doc.habilidades.length ? `<p>${doc.habilidades.map(e).join(' · ')}</p>` : ''),
  ].join('');

  return pagina(doc.nome || 'CV', corpo, idioma);
}

/** HTML (A4) da carta: cada bloco separado por linha em branco vira um parágrafo. */
export function htmlCarta(texto: string, idioma: Idioma, titulo = 'Carta'): string {
  const paragrafos = texto
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => `<p>${escaparHtml(b)}</p>`)
    .join('');
  return pagina(titulo, `<div class="carta">${paragrafos}</div>`, idioma);
}

/** "Curriculo-Lucas-Oliveira-EN" : nome de arquivo seguro, sem acentos nem espaços. */
export function nomeDeArquivo(base: string, nome: string, idioma: Idioma): string {
  const limpo = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return [base, limpo, idioma.toUpperCase()].filter(Boolean).join('-');
}
