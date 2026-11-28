/**
 * Importa a planilha de gestao financeira para o Firestore do usuario.
 *
 * Uso:
 *   npm run importar -- "C:/caminho/Gestao_Financeira_Atualizada.xlsx" --dry-run   (so le e confere)
 *   npm run importar -- "C:/caminho/Gestao_Financeira_Atualizada.xlsx"             (grava no Firestore)
 *
 * - Le as chaves do Firebase e o e-mail de login do .env.
 * - Pede a master secret no terminal (digitacao oculta); ela nao e gravada em lugar nenhum.
 * - Pode rodar de novo sem duplicar: os documentos tem IDs fixos e sao sobrescritos.
 * - A planilha tem dados pessoais: NAO a coloque no repositorio (*.xlsx esta no .gitignore).
 */
import ExcelJS from 'exceljs';
import readline from 'node:readline';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getFirestore, writeBatch } from 'firebase/firestore';

const MESES = { Jan: '01', Fev: '02', Mar: '03', Abr: '04', Mai: '05', Jun: '06', Jul: '07', Ago: '08', Set: '09', Out: '10', Nov: '11', Dez: '12' };

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const arquivo = args.find((a) => !a.startsWith('--'));
if (!arquivo) {
  console.error('Informe o caminho da planilha .xlsx');
  process.exit(1);
}

// ---------- leitura ----------
const valorCelula = (ws, endereco) => {
  const v = ws.getCell(endereco).value;
  if (v && typeof v === 'object' && 'result' in v) return v.result; // formula: usa o ultimo resultado
  if (v && typeof v === 'object' && 'richText' in v) return v.richText.map((t) => t.text).join('');
  return v;
};
const texto = (v) => String(v ?? '').trim();
const centavos = (v) => Math.round(Number(v ?? 0) * 100);
const slug = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** "Nov.2026" -> "2026-11" */
const nomeAbaParaMes = (nome) => {
  const m = nome.match(/^([A-Za-z]{3})\.(\d{4})$/);
  return m && MESES[m[1]] ? `${m[2]}-${MESES[m[1]]}` : null;
};

const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(arquivo);

const abaFontes = wb.worksheets.find((w) => slug(w.name) === 'lancamentos');
const abaReserva = wb.worksheets.find((w) => slug(w.name).startsWith('reserva'));
const abasMes = wb.worksheets.filter((w) => nomeAbaParaMes(w.name));

const fontes = []; // { id, nome, tipo, valorPadrao }
if (abaFontes) {
  for (let r = 5; r <= abaFontes.rowCount; r++) {
    const nome = texto(valorCelula(abaFontes, `A${r}`));
    if (!nome) continue;
    if (/^total/i.test(nome)) break;
    fontes.push({
      id: slug(nome),
      nome,
      tipo: texto(valorCelula(abaFontes, `C${r}`)) || 'Renda',
      valorPadrao: centavos(valorCelula(abaFontes, `B${r}`)),
    });
  }
}

const lancamentos = []; // { id, ... }
const avisos = [];
for (const ws of abasMes) {
  const mes = nomeAbaParaMes(ws.name);
  let n = 0;
  for (let r = 12; r <= ws.rowCount; r++) {
    const descricao = texto(valorCelula(ws, `A${r}`));
    const valor = centavos(valorCelula(ws, `B${r}`));
    if (!descricao || valor <= 0) continue;
    const origem = texto(valorCelula(ws, `C${r}`));
    const fonte = fontes.find((f) => f.nome === origem);
    if (!fonte) {
      avisos.push(`${ws.name} linha ${r}: origem "${origem}" nao existe em Lancamentos; "${descricao}" ignorado`);
      continue;
    }
    const [ano, mm] = mes.split('-').map(Number);
    lancamentos.push({
      id: `import-${mes}-${String(r).padStart(3, '0')}`,
      descricao,
      valor,
      fonteId: fonte.id,
      mes,
      // a data preserva a ordem das linhas da planilha
      data: new Date(Date.UTC(ano, mm - 1, 1, 12, n)).toISOString(),
      reserva: /^sim$/i.test(texto(valorCelula(ws, `E${r}`))),
      recorrente: false,
    });
    n++;
  }
}

const reservaManual = [];
const essenciais = [];
let metaReservaMeses = null;
if (abaReserva) {
  const meta = Number(valorCelula(abaReserva, 'B7'));
  if (meta > 0) metaReservaMeses = meta;
  for (let r = 16; r <= 27; r++) {
    const mes = nomeAbaParaMes(texto(valorCelula(abaReserva, `A${r}`)));
    const valor = centavos(valorCelula(abaReserva, `C${r}`));
    if (mes && valor !== 0) {
      reservaManual.push({ id: `import-${mes}`, mes, valor, nota: 'Importado da planilha' });
    }
  }
  for (let r = 16; r <= 35; r++) {
    const nome = texto(valorCelula(abaReserva, `G${r}`));
    const valor = centavos(valorCelula(abaReserva, `H${r}`));
    if (nome && valor > 0) essenciais.push({ id: `import-${slug(nome)}`, nome, valorMensal: valor });
  }
}

// ---------- conferencia ----------
const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const soma = (a, f) => a.reduce((s, x) => s + f(x), 0);
console.log(`Planilha: ${arquivo}`);
console.log(`Fontes de renda: ${fontes.map((f) => `${f.nome} (${brl(f.valorPadrao)})`).join(', ') || 'nenhuma'}`);
for (const ws of abasMes) {
  const mes = nomeAbaParaMes(ws.name);
  const doMes = lancamentos.filter((l) => l.mes === mes);
  const totalPlanilha = centavos(valorCelula(ws, 'B6'));
  const totalLido = soma(doMes, (l) => l.valor);
  const ok = totalPlanilha === totalLido ? 'confere com a planilha' : `DIFERENTE da planilha (${brl(totalPlanilha)})`;
  console.log(`${ws.name}: ${doMes.length} gastos, total ${brl(totalLido)} -> ${ok}`);
  for (const f of fontes) {
    console.log(`   ${f.nome}: gastou ${brl(soma(doMes.filter((l) => l.fonteId === f.id), (l) => l.valor))}`);
  }
  console.log(`   marcados como reserva: ${doMes.filter((l) => l.reserva).map((l) => `${l.descricao} ${brl(l.valor)}`).join(', ') || 'nenhum'}`);
}
console.log(`Aportes manuais na reserva: ${reservaManual.map((m) => `${m.mes} ${brl(m.valor)}`).join(', ') || 'nenhum'}`);
console.log(`Gastos essenciais: ${essenciais.map((e) => `${e.nome} ${brl(e.valorMensal)}`).join(', ') || 'nenhum'}`);
console.log(`Meta da reserva: ${metaReservaMeses ?? '-'} meses`);
for (const a of avisos) console.warn(`AVISO: ${a}`);

if (dryRun) {
  console.log('\nModo de teste (--dry-run): nada foi gravado.');
  process.exit(avisos.length ? 1 : 0);
}

// ---------- gravacao ----------
function pedirSenha(pergunta) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    // Depois de mostrar a pergunta, nao ecoa o que for digitado.
    rl.mutado = false;
    rl._writeToOutput = (s) => {
      if (!rl.mutado) rl.output.write(s);
    };
    rl.question(pergunta, (resp) => {
      rl.close();
      process.stdout.write('\n');
      resolve(resp.trim());
    });
    rl.mutado = true;
  });
}

const email = process.env.EXPO_PUBLIC_LOGIN_EMAIL;
if (!email || !process.env.EXPO_PUBLIC_FIREBASE_API_KEY) {
  console.error('Faltam EXPO_PUBLIC_LOGIN_EMAIL / chaves do Firebase no .env (rode com: npm run importar -- ...)');
  process.exit(1);
}

const app = initializeApp({
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
});

const senha = await pedirSenha(`Master secret de ${email}: `);
let usuario;
try {
  usuario = (await signInWithEmailAndPassword(getAuth(app), email, senha)).user;
} catch (e) {
  console.error(`Nao foi possivel entrar (${e?.code ?? e}).`);
  process.exit(1);
}

const db = getFirestore(app);
const caminho = (colecao, id) => doc(db, 'users', usuario.uid, colecao, id);

// writeBatch aceita ate 500 operacoes
const ops = [
  ...fontes.map(({ id, ...d }) => [caminho('fontes', id), d]),
  ...lancamentos.map(({ id, ...d }) => [caminho('lancamentos', id), d]),
  ...reservaManual.map(({ id, ...d }) => [caminho('reservaManual', id), d]),
  ...essenciais.map(({ id, ...d }) => [caminho('essenciais', id), d]),
  ...(metaReservaMeses ? [[caminho('settings', 'geral'), { metaReservaMeses }]] : []),
];
for (let i = 0; i < ops.length; i += 400) {
  const batch = writeBatch(db);
  for (const [ref, dados] of ops.slice(i, i + 400)) batch.set(ref, dados, { merge: true });
  await batch.commit();
}
console.log(`\nPronto: ${ops.length} documentos gravados no Firestore de ${email}.`);
process.exit(0);
