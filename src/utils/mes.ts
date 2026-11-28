const NOMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function mesAtual(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function deslocarMes(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number);
  return mesAtual(new Date(a, m - 1 + delta, 1));
}

export function rotuloMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number);
  return `${NOMES[m - 1]}.${a}`;
}
