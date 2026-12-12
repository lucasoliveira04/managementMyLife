export interface EstiloBanco {
  banco: string; // nome reconhecido ("Nubank") ou "Cartão"
  fundo: string; // cor do cartao
  texto: string; // cor do texto sobre o fundo
  detalhe: string; // barras e realces
  sigla: string; // 1-2 letras para o selo
}

const BRANCO = '#FFFFFF';
const PRETO = '#111111';

// Palavras que identificam o banco no nome do cartao (sem acento, minusculas).
const BANCOS: { chaves: string[]; estilo: EstiloBanco }[] = [
  { chaves: ['nubank', 'nu'], estilo: { banco: 'Nubank', fundo: '#820AD1', texto: BRANCO, detalhe: '#E5C2FF', sigla: 'Nu' } },
  { chaves: ['itau', 'itaucard', 'iti'], estilo: { banco: 'Itaú', fundo: '#EC7000', texto: PRETO, detalhe: '#1B2A6B', sigla: 'It' } },
  { chaves: ['bradesco'], estilo: { banco: 'Bradesco', fundo: '#CC092F', texto: BRANCO, detalhe: '#FFD2DA', sigla: 'Br' } },
  { chaves: ['santander'], estilo: { banco: 'Santander', fundo: '#B8001A', texto: BRANCO, detalhe: '#FFD2D8', sigla: 'Sa' } },
  { chaves: ['inter'], estilo: { banco: 'Inter', fundo: '#FF7A00', texto: PRETO, detalhe: '#3A1A00', sigla: 'In' } },
  { chaves: ['c6'], estilo: { banco: 'C6 Bank', fundo: '#1A1A1A', texto: BRANCO, detalhe: '#C9A96B', sigla: 'C6' } },
  { chaves: ['banco do brasil', 'bb'], estilo: { banco: 'Banco do Brasil', fundo: '#FCEA00', texto: PRETO, detalhe: '#0038A8', sigla: 'BB' } },
  { chaves: ['caixa'], estilo: { banco: 'Caixa', fundo: '#0A62B8', texto: BRANCO, detalhe: '#F7A21B', sigla: 'Cx' } },
  { chaves: ['mercado pago', 'mercadopago'], estilo: { banco: 'Mercado Pago', fundo: '#00A1E4', texto: PRETO, detalhe: '#003A52', sigla: 'MP' } },
  { chaves: ['picpay'], estilo: { banco: 'PicPay', fundo: '#117A3F', texto: BRANCO, detalhe: '#B5F5CE', sigla: 'Pp' } },
  { chaves: ['next'], estilo: { banco: 'Next', fundo: '#00B050', texto: PRETO, detalhe: '#003D1C', sigla: 'Nx' } },
  { chaves: ['neon'], estilo: { banco: 'Neon', fundo: '#0A9FA8', texto: PRETO, detalhe: '#00363A', sigla: 'Ne' } },
  { chaves: ['xp'], estilo: { banco: 'XP', fundo: '#101010', texto: BRANCO, detalhe: '#F5C400', sigla: 'XP' } },
  { chaves: ['btg'], estilo: { banco: 'BTG', fundo: '#0B2545', texto: BRANCO, detalhe: '#8DB6E8', sigla: 'BTG' } },
  { chaves: ['sicoob'], estilo: { banco: 'Sicoob', fundo: '#00695C', texto: BRANCO, detalhe: '#B9F1E8', sigla: 'Sc' } },
  { chaves: ['sicredi'], estilo: { banco: 'Sicredi', fundo: '#3FA535', texto: PRETO, detalhe: '#123A0E', sigla: 'Sr' } },
  { chaves: ['pan'], estilo: { banco: 'Pan', fundo: '#0070C0', texto: BRANCO, detalhe: '#BFE0FA', sigla: 'Pn' } },
  { chaves: ['will'], estilo: { banco: 'Will', fundo: '#FFD600', texto: PRETO, detalhe: '#3A3000', sigla: 'Wi' } },
  { chaves: ['pagbank', 'pagseguro'], estilo: { banco: 'PagBank', fundo: '#41B04C', texto: PRETO, detalhe: '#0F3A14', sigla: 'Pg' } },
];

// Para cartoes de bancos nao reconhecidos: cores fixas, escolhidas pelo nome (sempre a mesma para o mesmo nome).
const NEUTROS: Pick<EstiloBanco, 'fundo' | 'texto' | 'detalhe'>[] = [
  { fundo: '#2F6FED', texto: BRANCO, detalhe: '#CFE0FF' },
  { fundo: '#0F766E', texto: BRANCO, detalhe: '#B7F0E8' },
  { fundo: '#7C3AED', texto: BRANCO, detalhe: '#E4D4FF' },
  { fundo: '#B45309', texto: BRANCO, detalhe: '#FFE2B8' },
  { fundo: '#BE185D', texto: BRANCO, detalhe: '#FFD0E5' },
  { fundo: '#374151', texto: BRANCO, detalhe: '#D1D5DB' },
];

const semAcento = (t: string) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function sigla(nome: string): string {
  const partes = nome.replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '•';
  if (partes.length === 1) return partes[0].slice(0, 2);
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

/** Estilo do cartao (cores do banco) a partir do nome que a pessoa deu ao cartao ou ao banco. */
export function estiloDoBanco(nome: string): EstiloBanco {
  const n = semAcento(nome);
  // palavra inteira: "inter" nao casa com "internet", "nu" nao casa com "nubank2"
  const tem = (chave: string) => new RegExp(`(^|[^a-z0-9])${chave}([^a-z0-9]|$)`).test(n);
  for (const { chaves, estilo } of BANCOS) if (chaves.some(tem)) return estilo;
  let h = 0;
  for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { banco: 'Cartão', ...NEUTROS[h % NEUTROS.length], sigla: sigla(nome) };
}
