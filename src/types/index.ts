/** Valores monetarios sempre em centavos (inteiros). */
export type Centavos = number;

export interface Fonte {
  id: string;
  nome: string; // ex.: "Salario", "Vale"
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

/** Tarefa do calendario "A fazeres". */
export interface Tarefa {
  id: string;
  titulo: string;
  data: string; // "AAAA-MM-DD" (dia em que deve ser feita)
  feita: boolean;
  criadoEm?: string; // ISO
}

/** Dados do curriculo/LinkedIn (um unico documento por usuario). */
export interface Perfil {
  nome: string;
  titulo: string; // titulo profissional (headline do LinkedIn)
  resumo: string;
  email: string;
  telefone: string;
  cidade: string;
  linkedin: string;
  github: string;
  portfolio: string;
  habilidades: string; // separadas por virgula
}

export interface Experiencia {
  id: string;
  empresa: string;
  cargo: string;
  tipo: string; // CLT, PJ, Estagio, Freelance...
  local: string;
  inicio: string; // "AAAA-MM"
  fim: string | null; // "AAAA-MM"; null quando e o trabalho atual
  atual: boolean;
  descricao: string; // uma entrega por linha
}

export interface Formacao {
  id: string;
  tipo: string; // Graduacao, Pos-graduacao, Tecnico, Curso, Certificacao, Idioma
  titulo: string;
  instituicao: string;
  inicio: string | null; // "AAAA-MM"
  fim: string | null; // "AAAA-MM" (conclusao ou previsao)
  concluido: boolean;
  link: string; // credencial/certificado
}
