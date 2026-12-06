import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

// Tamanho A4 em pontos (72 por polegada).
const A4 = { width: 595, height: 842 };

/** Na web o expo-print só imprime a página atual; por isso o documento vai para uma janela própria. */
function imprimirNaWeb(html: string): void {
  const janela = window.open('', '_blank');
  if (!janela) throw new Error('janela-bloqueada');
  janela.document.open();
  janela.document.write(html);
  janela.document.close();
  janela.focus();
  // dá tempo de renderizar antes de abrir o diálogo (de lá se escolhe "Salvar como PDF")
  setTimeout(() => janela.print(), 400);
}

/**
 * Gera o PDF a partir do HTML.
 * - Celular: cria o arquivo e abre o menu do sistema (salvar em Arquivos/Drive, enviar por e-mail ou WhatsApp...).
 * - Web: abre a janela de impressão, onde se escolhe "Salvar como PDF".
 */
export async function baixarPdf(html: string, nomeArquivo: string): Promise<'web' | 'celular'> {
  if (Platform.OS === 'web') {
    imprimirNaWeb(html);
    return 'web';
  }

  const { uri } = await Print.printToFileAsync({ html, ...A4 });

  // dá um nome legivel ao arquivo; se falhar, segue com o nome gerado pelo sistema
  let destino = uri;
  try {
    const gerado = new File(uri);
    const nomeado = new File(Paths.cache, `${nomeArquivo}.pdf`);
    if (nomeado.exists) nomeado.delete();
    gerado.move(nomeado);
    destino = nomeado.uri;
  } catch {
    destino = uri;
  }

  if (!(await Sharing.isAvailableAsync())) throw new Error('compartilhamento-indisponivel');
  await Sharing.shareAsync(destino, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: nomeArquivo,
  });
  return 'celular';
}
