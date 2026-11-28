import {
  addDoc, collection, deleteDoc, doc, onSnapshot, query, setDoc, updateDoc, where,
  type DocumentData, type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { Centavos, Essencial, Fonte, Lancamento, ReservaManual } from '../types';

const uid = () => {
  const u = auth.currentUser?.uid;
  if (!u) throw new Error('Usuario nao autenticado');
  return u;
};
const col = (nome: string) => collection(db, 'users', uid(), nome);
const ref = (nome: string, id: string) => doc(db, 'users', uid(), nome, id);

function ouvir<T>(
  nome: string, cb: (itens: T[]) => void, ...filtros: ReturnType<typeof where>[]
): Unsubscribe {
  const q = filtros.length ? query(col(nome), ...filtros) : col(nome);
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as DocumentData) }) as T)),
  );
}

// Lancamentos
export const ouvirLancamentos = (mes: string, cb: (l: Lancamento[]) => void) =>
  ouvir<Lancamento>('lancamentos', cb, where('mes', '==', mes));
export const ouvirTodosLancamentosReserva = (cb: (l: Lancamento[]) => void) =>
  ouvir<Lancamento>('lancamentos', cb, where('reserva', '==', true));
export const adicionarLancamento = (l: Omit<Lancamento, 'id'>) => addDoc(col('lancamentos'), l);
export const atualizarLancamento = (id: string, l: Partial<Omit<Lancamento, 'id'>>) =>
  updateDoc(ref('lancamentos', id), l);
export const removerLancamento = (id: string) => deleteDoc(ref('lancamentos', id));

// Fontes
export const ouvirFontes = (cb: (f: Fonte[]) => void) => ouvir<Fonte>('fontes', cb);
export const adicionarFonte = (f: Omit<Fonte, 'id'>) => addDoc(col('fontes'), f);
export const atualizarFonte = (id: string, f: Partial<Omit<Fonte, 'id'>>) =>
  updateDoc(ref('fontes', id), f);
export const removerFonte = (id: string) => deleteDoc(ref('fontes', id));

// Receita especifica de um mes (sobrescreve o valorPadrao da fonte)
export const definirReceitasMes = (mes: string, receitas: Record<string, Centavos>) =>
  setDoc(ref('meses', mes), { receitas }, { merge: true });
export const ouvirReceitasMes = (mes: string, cb: (r: Record<string, Centavos>) => void) =>
  onSnapshot(ref('meses', mes), (s) => cb((s.data()?.receitas as Record<string, Centavos>) ?? {}));

// Reserva
export const ouvirReservaManual = (cb: (r: ReservaManual[]) => void) =>
  ouvir<ReservaManual>('reservaManual', cb);
export const adicionarReservaManual = (r: Omit<ReservaManual, 'id'>) =>
  addDoc(col('reservaManual'), r);
export const ouvirEssenciais = (cb: (e: Essencial[]) => void) => ouvir<Essencial>('essenciais', cb);
export const adicionarEssencial = (e: Omit<Essencial, 'id'>) => addDoc(col('essenciais'), e);
export const removerEssencial = (id: string) => deleteDoc(ref('essenciais', id));

// Configuracoes
export const ouvirConfig = (cb: (c: { metaReservaMeses: number }) => void) =>
  onSnapshot(ref('settings', 'geral'), (s) =>
    cb({ metaReservaMeses: (s.data()?.metaReservaMeses as number) ?? 6 }),
  );
export const salvarConfig = (c: { metaReservaMeses: number }) =>
  setDoc(ref('settings', 'geral'), c, { merge: true });
