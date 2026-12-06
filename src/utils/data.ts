// Datas do calendario de tarefas. Sempre texto "AAAA-MM-DD" no fuso do aparelho
// (nunca toISOString, que usa UTC e erra o dia a noite).

const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DIAS_LONGOS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

export const nomesDiasCurtos = DIAS_CURTOS;

const pad = (n: number) => String(n).padStart(2, '0');

export function paraISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Meio-dia local: evita saltos de horario de verao ao somar dias. */
export function deISO(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
}

export const hojeISO = (agora: Date = new Date()): string => paraISO(agora);

export function somarDias(iso: string, n: number): string {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return paraISO(d);
}

/** Soma meses mantendo o dia, ou o ultimo dia do mes quando ele nao existe (31 jan + 1 = 28 fev). */
export function somarMeses(iso: string, n: number): string {
  const d = deISO(iso);
  const dia = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(dia, ultimo));
  return paraISO(d);
}

/** Domingo da semana que contem a data (calendario brasileiro). */
export function inicioDaSemana(iso: string): string {
  return somarDias(iso, -deISO(iso).getDay());
}

export function diasDaSemana(iso: string): string[] {
  const ini = inicioDaSemana(iso);
  return Array.from({ length: 7 }, (_, i) => somarDias(ini, i));
}

/** Semanas (de 7 dias) que cobrem o mes da data, incluindo dias vizinhos para completar as pontas. */
export function semanasDoMes(iso: string): string[][] {
  const d = deISO(iso);
  const primeiro = paraISO(new Date(d.getFullYear(), d.getMonth(), 1, 12));
  const ultimo = paraISO(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12));
  const semanas: string[][] = [];
  for (let ini = inicioDaSemana(primeiro); ini <= ultimo; ini = somarDias(ini, 7)) {
    semanas.push(diasDaSemana(ini));
  }
  return semanas;
}

export function mesmoMes(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/** "Sáb, 5 dez" */
export function rotuloDia(iso: string): string {
  const d = deISO(iso);
  return `${DIAS_CURTOS[d.getDay()]}, ${d.getDate()} ${MESES_CURTOS[d.getMonth()]}`;
}

/** "sábado, 5 de dezembro" */
export function rotuloDiaCompleto(iso: string): string {
  const d = deISO(iso);
  return `${DIAS_LONGOS[d.getDay()]}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()]}`;
}

/** "29 nov – 5 dez" */
export function rotuloSemana(iso: string): string {
  const dias = diasDaSemana(iso);
  const a = deISO(dias[0]);
  const b = deISO(dias[6]);
  return `${a.getDate()} ${MESES_CURTOS[a.getMonth()]} – ${b.getDate()} ${MESES_CURTOS[b.getMonth()]}`;
}

/** "dezembro de 2026" */
export function rotuloMesAno(iso: string): string {
  const d = deISO(iso);
  return `${MESES_LONGOS[d.getMonth()]} de ${d.getFullYear()}`;
}

/** "05/12/2026" */
export function formatarData(iso: string): string {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}
