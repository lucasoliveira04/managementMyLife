/** "Bom dia", "Boa tarde"... conforme a hora. */
export function saudacao(d: Date = new Date()): string {
  const h = d.getHours();
  if (h < 5) return 'Boa madrugada';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** "Sábado, 28 de novembro". Vazio se o aparelho não suportar a formatação. */
export function dataPorExtenso(d: Date = new Date()): string {
  try {
    const t = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  } catch {
    return '';
  }
}
