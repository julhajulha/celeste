// Celeste · backend no Google (planilha CELESTE)
// Antes de implantar, troque a senha abaixo pela que você quiser usar no app.
const SENHA = "ESCOLHA_UMA_SENHA";

const ABA = "REGISTROS";
const SORTEADOR_ID = "1DqxTQzoF6-YOa27nDKd2kVdISjKopLyntFxnbbjBb70";
const FONTES = {
  s100: "SORTEIOS!C2:C",
  s60: "'SORTEIOS 60'!C2:C",
  loto: "'LOTOMANIA DADOS'!C2:C"
};

function doGet() {
  // Rode esta função uma vez pelo editor para autorizar o acesso às planilhas.
  SpreadsheetApp.getActiveSpreadsheet();
  SpreadsheetApp.openById(SORTEADOR_ID);
  return ContentService.createTextOutput("Celeste ok");
}

function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents || "{}");
    if (String(req.k || "") !== SENHA) throw new Error("Senha errada.");
    out = { ok: true, payload: rodar(req.tool, req.input || {}) };
  } catch (err) {
    out = { ok: false, erro: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function rodar(tool, i) {
  if (tool === "ping") return { ok: true };
  if (tool === "reg_ler") return regLer();
  if (tool === "reg_salvar") return regSalvar(i);
  if (tool === "reg_apagar") return regApagar(i);
  if (tool === "sorteios") return sorteios(i);
  throw new Error("Operação desconhecida: " + tool);
}

function aba() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(ABA);
  if (!sh) {
    sh = ss.insertSheet(ABA);
    sh.appendRow(["ID", "Tipo", "Data", "Nome", "Situação", "Dados (não editar)", "Atualizado"]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function regLer() {
  const sh = aba(), n = sh.getLastRow();
  if (n < 2) return { paes: [], queijos: [] };
  const vs = sh.getRange(2, 1, n - 1, 6).getValues();
  const paes = [], queijos = [];
  vs.forEach(r => {
    if (!r[0] || !r[5]) return;
    let o; try { o = JSON.parse(r[5]); } catch (e) { return; }
    o.id = String(r[0]);
    (r[1] === "pao" ? paes : queijos).push(o);
  });
  return { paes, queijos };
}

function regSalvar(i) {
  const o = i.reg || {}, tipo = i.tipo === "pao" ? "pao" : "queijo";
  if (!o.id) throw new Error("Registro sem id.");
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = aba(), n = sh.getLastRow();
    const ids = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0])) : [];
    const row = [o.id, tipo, o.data || "", tipo === "pao" ? (o.receita || "Pão") : (o.tipo || "Queijo"),
      tipo === "pao" ? (o.nota ? o.nota + " estrelas" : "") : (o.status || ""), JSON.stringify(o), new Date()];
    const k = ids.indexOf(String(o.id));
    if (k >= 0) sh.getRange(k + 2, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function regApagar(i) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = aba(), n = sh.getLastRow();
    if (n < 2) return { ok: true };
    const ids = sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0]));
    const k = ids.indexOf(String(i.id));
    if (k >= 0) sh.deleteRow(k + 2);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function sorteios(i) {
  const r = FONTES[i.fonte];
  if (!r) throw new Error("Fonte desconhecida.");
  const v = SpreadsheetApp.openById(SORTEADOR_ID).getRange(r).getDisplayValues();
  const out = [];
  for (const x of v) { if (String(x[0]).trim() !== "") out.push(String(x[0])); }
  return { valores: out };
}
