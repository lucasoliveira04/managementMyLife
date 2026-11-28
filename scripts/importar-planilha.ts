/**
 * Importa a planilha de gestao financeira para o Firestore.
 *
 * Uso:
 *   npm run importar -- "C:/caminho/Gestao_Financeira_Atualizada.xlsx"
 *
 * Variaveis (.env): chaves EXPO_PUBLIC_FIREBASE_* + IMPORT_EMAIL e IMPORT_PASSWORD
 * (conta ja criada no app). A planilha NAO deve ser commitada (repo publico).
 */
import 'dotenv/config';
import ExcelJS from 'exceljs';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { addDoc, collection, getFirestore, setDoc, doc } from 'firebase/firestore';

const centavos = (v: unknown) => Math.round(Number(v ?? 0) * 100);
const txt = (v: unknown) => String(v ?? '').trim();

const MESES: Record<string, string> = {
  Jan: '01', Fev: '02', Mar: '03', Abr: '04', Mai: '05', Jun: '06',
  Jul: '07', Ago: '08', Set: '09', Out: '10', Nov: '11', Dez: '12',
};

/** "Nov.2026" -> "2026-11" */
function nomeAbaParaMes(nome: string): string | null {
  const m = nome.match(/^([A-Za-z]{3})\.(\d{4})$/);
  return m && MESES[m[1]] ? `${m[2]}-${MESES[m[1]]}` : null;
}

async function main() {
  const arquivo = process.argv[2];
  if (!arquivo) throw new Error('Informe o caminho da planilha .xlsx');

  const { IMPORT_EMAIL, IMPORT_PASSWORD } = process.env;
  if (!IMPORT_EMAIL || !IMPORT_PASSWORD) throw new Error('Defina IMPORT_EMAIL e IMPORT_PASSWORD no .env');

  const app = initializeApp({
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  });
  const cred = await signInWithEmailAndPassword(getAuth(app), IMPORT_EMAIL, IMPORT_PASSWORD);
  const db = getFirestore(app);
  const base = (nome: string) => collection(db, 'users', cred.user.uid, nome);

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(arquivo);

  // Fontes de renda: aba "Lancamentos" (A=descricao, B=valor, C=categoria), linhas 5..
  const abaFontes = wb.worksheets.find((w) => /lan.amentos$/i.test(w.name) && !nomeAbaParaMes(w.name));
  const fonteIds = new Map<string, string>();
  if (abaFontes) {
    for (let r = 5; r <= abaFontes.rowCount; r++) {
      const nome = txt(abaFontes.getCell(r, 1).value);
      if (!nome || /^total/i.test(nome)) continue;
      const ref = await addDoc(base('fontes'), {
        nome,
        tipo: txt(abaFontes.getCell(r, 3).value) || 'Renda',
        valorPadrao: centavos(abaFontes.getCell(r, 2).value),
      });
      fonteIds.set(nome, ref.id);
      console.log(`fonte: ${nome}`);
    }
  }

  // Abas mensais: gastos nas linhas 12.. (A=gasto, B=valor, C=origem, E=reserva?)
  for (const ws of wb.worksheets) {
    const mes = nomeAbaParaMes(ws.name);
    if (!mes) continue;
    let n = 0;
    for (let r = 12; r <= ws.rowCount; r++) {
      const descricao = txt(ws.getCell(r, 1).value);
      const valor = centavos(ws.getCell(r, 2).value);
      if (!descricao || valor <= 0) continue;
      const fonteNome = txt(ws.getCell(r, 3).value);
      const fonteId = fonteIds.get(fonteNome);
      if (!fonteId) {
        console.warn(`  linha ${r}: origem "${fonteNome}" desconhecida, ignorada`);
        continue;
      }
      await addDoc(base('lancamentos'), {
        descricao, valor, fonteId, mes,
        data: `${mes}-01T12:00:00.000Z`,
        reserva: /^sim$/i.test(txt(ws.getCell(r, 5).value)),
        recorrente: false,
      });
      n++;
    }
    console.log(`${ws.name}: ${n} lancamentos`);
  }

  // Reserva de emergencia: meta (B7), aportes manuais (A16.., C) e essenciais (G16.., H)
  const abaRes = wb.worksheets.find((w) => /reserva/i.test(w.name));
  if (abaRes) {
    const meta = Number(abaRes.getCell('B7').value);
    if (meta > 0) await setDoc(doc(db, 'users', cred.user.uid, 'settings', 'geral'), { metaReservaMeses: meta }, { merge: true });

    for (let r = 16; r <= 27; r++) {
      const mes = nomeAbaParaMes(txt(abaRes.getCell(r, 1).value));
      const manual = centavos(abaRes.getCell(r, 3).value);
      if (mes && manual !== 0) await addDoc(base('reservaManual'), { mes, valor: manual, nota: 'Importado da planilha' });
    }
    for (let r = 16; r <= 35; r++) {
      const nome = txt(abaRes.getCell(r, 7).value);
      const v = centavos(abaRes.getCell(r, 8).value);
      if (nome && v > 0) await addDoc(base('essenciais'), { nome, valorMensal: v });
    }
    console.log('reserva importada');
  }
  console.log('Concluido.');
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
