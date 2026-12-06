import type { CampoForm } from '../components/FormularioModal';
import type { Idioma } from './idiomas';

/**
 * Seletor "Idioma do texto" dos formulários da Carreira. O formulário mostra só os campos do
 * idioma escolhido: os dados principais em PT-BR e os textos traduzidos em EN-US e ES.
 */
export const CAMPO_VER_IDIOMA: CampoForm = {
  chave: 'ver',
  rotulo: 'Idioma do texto',
  tipo: 'opcoes',
  opcoes: ['PT-BR', 'EN-US', 'ES'],
};

export function idiomaDoForm(v: Record<string, string>): Idioma {
  if (v.ver === 'EN-US') return 'en';
  if (v.ver === 'ES') return 'es';
  return 'pt';
}

/** `ocultoSe` dos campos de cada idioma (vazio conta como PT-BR). */
export const ocultoSeNaoPt = (v: Record<string, string>) => idiomaDoForm(v) !== 'pt';
export const ocultoSeNaoEn = (v: Record<string, string>) => idiomaDoForm(v) !== 'en';
export const ocultoSeNaoEs = (v: Record<string, string>) => idiomaDoForm(v) !== 'es';
