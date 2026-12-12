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
  // So nas parcelas (geradas a partir de uma CompraParcelada; nao existem no banco como lancamento)
  compraId?: string;
  parcela?: number; // 1..parcelas
  parcelas?: number;
  cartaoId?: string;
}

/** Cartao de credito cadastrado, ao qual as compras parceladas se ligam. */
export interface Cartao {
  id: string;
  nome: string; // ex.: "Nubank"
  limite: Centavos; // 0 = sem limite informado
  diaFechamento?: number; // 1..31
  diaVencimento?: number; // 1..31
}

/** Chave Pix guardada na carteira. */
export interface ChavePix {
  id: string;
  apelido: string; // ex.: "Meu CPF", "Pix do trabalho"
  tipo: string; // CPF, CNPJ, E-mail, Telefone, Aleatória
  chave: string;
  banco?: string;
}

/**
 * Compra parcelada. As parcelas nao viram documentos: sao calculadas a partir de
 * `mesesParcelas` (um mes por parcela), que muda quando uma parcela e adiada.
 */
export interface CompraParcelada {
  id: string;
  descricao: string;
  valorTotal: Centavos;
  parcelas: number;
  mesesParcelas: string[]; // "2026-11", uma por parcela, na ordem
  fonteId: string;
  cartaoId?: string;
  criadoEm: string; // ISO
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
  // traducoes (opcionais): usadas no curriculo e na carta em ingles/espanhol
  titulo_en?: string;
  titulo_es?: string;
  resumo_en?: string;
  resumo_es?: string;
  habilidades_en?: string;
  habilidades_es?: string;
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
  cargo_en?: string;
  cargo_es?: string;
  descricao_en?: string;
  descricao_es?: string;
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
  titulo_en?: string;
  titulo_es?: string;
}

/** Modelo da carta de apresentacao, um texto por idioma, com {{empresa}}, {{vaga}} e {{destinatario}}. */
export interface Carta {
  texto_pt?: string;
  texto_en?: string;
  texto_es?: string;
}

/** Pessoa convidada a usar o app (o id e o uid da conta no Firebase Auth). So o dono ve a lista. */
export interface Convidado {
  id: string;
  nome: string;
  email: string;
  ativo: boolean; // false = acesso aos dados bloqueado
  criadoEm: string; // ISO
}
