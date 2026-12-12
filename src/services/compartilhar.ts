import { Platform, Share } from 'react-native';

/** Copia na web; no celular abre o menu de compartilhar (sem modulo nativo extra). */
export async function copiarOuCompartilhar(texto: string): Promise<'copiado' | 'compartilhado'> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(texto);
    return 'copiado';
  }
  await Share.share({ message: texto });
  return 'compartilhado';
}
