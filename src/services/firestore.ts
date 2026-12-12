import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type {
  Cartao,
  ChavePix,
  CompraParcelada,
  Convidado,
  Centavos,
  Essencial,
  Experiencia,
  Fonte,
  Formacao,
  Carta,
  Lancamento,
  Perfil,
  ReservaManual,
  Tarefa,
} from '../types';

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

export const atualizarFonte = (id: string, f: Partial<Omit<Fonte, 'id'>>) =>
  updateDoc(ref('fontes', id), f);

export const removerFonte = (id: string) => deleteDoc(ref('fontes', id));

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

export const adicionarReservaManual = (r: Omit<ReservaManual, 'id'>) =>
  addDoc(col('reservaManual'), r);

export const removerReservaManual = (id: string) => deleteDoc(ref('reservaManual', id));

// ---- Reserva: gastos essenciais mensais ----
export const ouvirEssenciais = (cb: (e: Essencial[]) => void, onErro?: Erro) =>
  ouvir<Essencial>('essenciais', cb, onErro);

export const adicionarEssencial = (e: Omit<Essencial, 'id'>) => addDoc(col('essenciais'), e);

export const atualizarEssencial = (id: string, e: Partial<Omit<Essencial, 'id'>>) =>
  updateDoc(ref('essenciais', id), e);

export const removerEssencial = (id: string) => deleteDoc(ref('essenciais', id));

// ---- Configuracoes (meta de cobertura da reserva, em meses) ----
export const ouvirConfig = (cb: (c: { metaReservaMeses: number }) => void, onErro?: Erro) =>
  onSnapshot(
    ref('settings', 'geral'),
    (s) => cb({ metaReservaMeses: (s.data()?.metaReservaMeses as number) ?? 6 }),
    onErro,
  );

export const salvarMetaReserva = (metaReservaMeses: number) =>
  setDoc(ref('settings', 'geral'), { metaReservaMeses }, { merge: true });

/**
 * Testa se o app consegue falar com o servidor do Firestore (ignora o cache).
 * Devolve o tempo gasto ou o codigo do erro (ex.: "unavailable", "permission-denied").
 */
export async function testarConexao(): Promise<{ ok: true; ms: number } | { ok: false; codigo: string }> {
  const inicio = Date.now();
  try {
    const limite = new Promise<never>((_, rej) => setTimeout(() => rej({ code: 'tempo-esgotado' }), 15000));
    await Promise.race([getDocFromServer(ref('settings', 'geral')), limite]);
    return { ok: true, ms: Date.now() - inicio };
  } catch (e: any) {
    return { ok: false, codigo: String(e?.code ?? e?.message ?? 'desconhecido') };
  }
}

// ---- A fazeres: tarefas do calendario ----
/** Tarefas com data entre `inicio` e `fim` (inclusive), no formato AAAA-MM-DD. */
export const ouvirTarefas = (
  inicio: string,
  fim: string,
  cb: (t: Tarefa[]) => void,
  onErro?: Erro,
) =>
  onSnapshot(
    query(col('tarefas'), where('data', '>=', inicio), where('data', '<=', fim)),
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as DocumentData) }) as Tarefa)),
    onErro,
  );

export const adicionarTarefa = (t: Omit<Tarefa, 'id'>) => addDoc(col('tarefas'), t);

export const atualizarTarefa = (id: string, t: Partial<Omit<Tarefa, 'id'>>) =>
  updateDoc(ref('tarefas', id), t);

export const removerTarefa = (id: string) => deleteDoc(ref('tarefas', id));

// ---- Carreira: perfil (curriculo/LinkedIn), experiencias e formacoes ----
export const ouvirPerfil = (cb: (p: Partial<Perfil>) => void, onErro?: Erro) =>
  onSnapshot(ref('carreira', 'perfil'), (s) => cb((s.data() as Partial<Perfil>) ?? {}), onErro);

export const salvarPerfil = (p: Perfil) => setDoc(ref('carreira', 'perfil'), p, { merge: true });

export const ouvirExperiencias = (cb: (e: Experiencia[]) => void, onErro?: Erro) =>
  ouvir<Experiencia>('experiencias', cb, onErro);
export const adicionarExperiencia = (e: Omit<Experiencia, 'id'>) => addDoc(col('experiencias'), e);
export const atualizarExperiencia = (id: string, e: Partial<Omit<Experiencia, 'id'>>) =>
  updateDoc(ref('experiencias', id), e);
export const removerExperiencia = (id: string) => deleteDoc(ref('experiencias', id));

export const ouvirFormacoes = (cb: (f: Formacao[]) => void, onErro?: Erro) =>
  ouvir<Formacao>('formacoes', cb, onErro);
export const adicionarFormacao = (f: Omit<Formacao, 'id'>) => addDoc(col('formacoes'), f);
export const atualizarFormacao = (id: string, f: Partial<Omit<Formacao, 'id'>>) =>
  updateDoc(ref('formacoes', id), f);
export const removerFormacao = (id: string) => deleteDoc(ref('formacoes', id));

// ---- Carreira: modelo da carta de apresentacao (um texto por idioma) ----
export const ouvirCarta = (cb: (c: Carta) => void, onErro?: Erro) =>
  onSnapshot(ref('carreira', 'carta'), (s) => cb((s.data() as Carta) ?? {}), onErro);

export const salvarCarta = (c: Partial<Carta>) => setDoc(ref('carreira', 'carta'), c, { merge: true });

// ---- Cartoes de credito ----
export const ouvirCartoes = (cb: (c: Cartao[]) => void, onErro?: Erro) =>
  ouvir<Cartao>('cartoes', cb, onErro);
export const adicionarCartao = (c: Omit<Cartao, 'id'>) => addDoc(col('cartoes'), semUndefined(c));
export const atualizarCartao = (id: string, c: Partial<Omit<Cartao, 'id'>>) =>
  updateDoc(ref('cartoes', id), semUndefined(c));
export const removerCartao = (id: string) => deleteDoc(ref('cartoes', id));

// ---- Chaves Pix ----
export const ouvirChavesPix = (cb: (c: ChavePix[]) => void, onErro?: Erro) =>
  ouvir<ChavePix>('chavesPix', cb, onErro);
export const adicionarChavePix = (c: Omit<ChavePix, 'id'>) => addDoc(col('chavesPix'), semUndefined(c));
export const atualizarChavePix = (id: string, c: Partial<Omit<ChavePix, 'id'>>) =>
  updateDoc(ref('chavesPix', id), semUndefined(c));
export const removerChavePix = (id: string) => deleteDoc(ref('chavesPix', id));

// ---- Compras parceladas (as parcelas sao calculadas, nao ficam no banco) ----
export const ouvirCompras = (cb: (c: CompraParcelada[]) => void, onErro?: Erro) =>
  ouvir<CompraParcelada>('compras', cb, onErro);
export const adicionarCompra = (c: Omit<CompraParcelada, 'id'>) =>
  addDoc(col('compras'), semUndefined(c));
export const atualizarCompra = (id: string, c: Partial<Omit<CompraParcelada, 'id'>>) =>
  updateDoc(ref('compras', id), semUndefined(c));
export const removerCompra = (id: string) => deleteDoc(ref('compras', id));

/** O Firestore recusa `undefined`: tira os campos sem valor. */
function semUndefined<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}

// ---- Convidados (so o dono do app; ver firebase/firestore.rules) ----
export const ouvirConvidados = (cb: (c: Convidado[]) => void, onErro?: Erro) =>
  onSnapshot(
    collection(db, 'convidados'),
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as DocumentData) }) as Convidado)),
    onErro,
  );

/** O id do documento e o uid da conta criada. */
export const salvarConvidado = (uidConvidado: string, c: Omit<Convidado, 'id'>) =>
  setDoc(doc(db, 'convidados', uidConvidado), c);

export const atualizarConvidado = (uidConvidado: string, c: Partial<Omit<Convidado, 'id'>>) =>
  updateDoc(doc(db, 'convidados', uidConvidado), c);
