import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { Centavos, Fonte, Lancamento, ReservaManual } from '../types';

function uid(): string {
  const u = auth.currentUser?.uid;
  if (!u) throw new Error('Usuário não autenticado');
  return u;
}
const col = (nome: string) => collection(db, 'users', uid(), nome);
const ref = (nome: string, id: string) => doc(db, 'users', uid(), nome, id);

type Erro = (e: Error) => void;

function ouvir<T>(
  nome: string,
  cb: (itens: T[]) => void,
  onErro?: Erro,
  mes?: string,
): Unsubscribe {
  const q = mes ? query(col(nome), where('mes', '==', mes)) : col(nome);
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as DocumentData) }) as T)),
    onErro,
  );
}

// ---- Fontes de renda (Salario, Vale...) ----
export const ouvirFontes = (cb: (f: Fonte[]) => void, onErro?: Erro) =>
  ouvir<Fonte>('fontes', cb, onErro);

export const adicionarFonte = (f: Omit<Fonte, 'id'>) => addDoc(col('fontes'), f);

// ---- Lancamentos de gastos do mes ----
export const ouvirLancamentos = (mes: string, cb: (l: Lancamento[]) => void, onErro?: Erro) =>
  ouvir<Lancamento>('lancamentos', cb, onErro, mes);

/** Todos os lancamentos, de todos os meses (usado na tela Inicio). */
export const ouvirTodosLancamentos = (cb: (l: Lancamento[]) => void, onErro?: Erro) =>
  ouvir<Lancamento>('lancamentos', cb, onErro);

export const adicionarLancamento = (l: Omit<Lancamento, 'id'>) => addDoc(col('lancamentos'), l);

export const atualizarLancamento = (id: string, l: Partial<Omit<Lancamento, 'id'>>) =>
  updateDoc(ref('lancamentos', id), l);

export const removerLancamento = (id: string) => deleteDoc(ref('lancamentos', id));

/**
 * Copia para `mes` os gastos recorrentes do mes anterior que ainda nao existem
 * (mesma descricao e origem). A copia nasce com RESERVA? = nao. Retorna quantos copiou.
 */
export async function copiarRecorrentes(
  mes: string,
  mesAnterior: string,
  existentes: Lancamento[],
): Promise<number> {
  const snap = await getDocs(query(col('lancamentos'), where('mes', '==', mesAnterior)));
  const novos = snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as DocumentData) }) as Lancamento)
    .filter(
      (a) =>
        a.recorrente &&
        !existentes.some((l) => l.descricao === a.descricao && l.fonteId === a.fonteId),
    );
  if (!novos.length) return 0;

  const batch = writeBatch(db);
  const agora = new Date().toISOString();
  for (const { id: _id, ...resto } of novos) {
    batch.set(doc(col('lancamentos')), { ...resto, mes, data: agora, reserva: false });
  }
  await batch.commit();
  return novos.length;
}

// ---- Receita especifica de um mes (sobrescreve o valor padrao da fonte) ----
export const ouvirReceitasMes = (
  mes: string,
  cb: (r: Record<string, Centavos>) => void,
  onErro?: Erro,
) =>
  onSnapshot(
    ref('meses', mes),
    (s) => cb((s.data()?.receitas as Record<string, Centavos>) ?? {}),
    onErro,
  );

// ---- Reserva: aportes/retiradas manuais ----
export const ouvirReservaManual = (cb: (r: ReservaManual[]) => void, onErro?: Erro) =>
  ouvir<ReservaManual>('reservaManual', cb, onErro);
