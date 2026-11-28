/** Valores monetarios sempre em centavos (inteiros). */
export type Centavos = number;

export interface Fonte {
  id: string;
  nome: string; // ex.: "Salario", "Vale Home office"
  tipo: string; // ex.: "Renda Fixa", "Beneficio"
  valorPadrao: Centavos;
}

export interface Lancamento {
  id: string;
  descricao: string;
  valor: Centavos;
  fonteId: string;
  mes: string; // "2026-11"
  data?: string; // ISO
  categoria?: string;
  reserva: boolean;
  recorrente: boolean;
}

export interface ReservaManual {
  id: string;
  mes: string;
  valor: Centavos; // positivo = aporte, negativo = retirada
  nota?: string;
}

export interface Essencial {
  id: string;
  nome: string;
  valorMensal: Centavos;
}
