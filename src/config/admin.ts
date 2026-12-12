/**
 * Conta do dono do app (a unica que convida pessoas). O uid nao e segredo: quem manda de verdade
 * sao as regras do Firestore (firebase/firestore.rules), que tem o mesmo uid. Aqui so decide
 * se a tela "Convidados" aparece.
 */
export const ADMIN_UID = 'O47P9lJTLcTEfjGpObDZ6oA58R23';

export const ehAdmin = (uid?: string | null): boolean => !!uid && uid === ADMIN_UID;
