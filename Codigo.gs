// Celeste · backend no Google (planilha CELESTE)
// A senha fica guardada no projeto, não no código: Configurações do projeto (engrenagem) → Propriedades do script → SENHA.
const SENHA = PropertiesService.getScriptProperties().getProperty("SENHA") || "";

const ABA = "REGISTROS";
const SORTEADOR_ID = "1DqxTQzoF6-YOa27nDKd2kVdISjKopLyntFxnbbjBb70";
const FONTES = {
  s100: "SORTEIOS!B2:C",
  s60: "'SORTEIOS 60'!B2:C",
  loto: "'LOTOMANIA DADOS'!C2:C",
  mega: "'MEGA DADOS'!B2:C"
};

function doGet() {
  // Rode esta função uma vez pelo editor para autorizar o acesso às planilhas,
  // à internet (resultados da Lotomania) e ao gatilho diário.
  SpreadsheetApp.getActiveSpreadsheet();
  SpreadsheetApp.openById(SORTEADOR_ID);
  instalarGatilho();
  return ContentService.createTextOutput("Celeste ok");
}

// Gatilhos diários: Lotomania entre 22h e 23h; sorteio de 1000 números entre 9h e 10h.
function instalarGatilho() {
  const fs = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  if (fs.indexOf("lotoAtualizar") < 0) ScriptApp.newTrigger("lotoAtualizar").timeBased().everyDays(1).atHour(22).create();
  if (fs.indexOf("megaAtualizar") < 0) ScriptApp.newTrigger("megaAtualizar").timeBased().everyDays(1).atHour(22).create();
  if (fs.indexOf("sortearDiario") < 0) ScriptApp.newTrigger("sortearDiario").timeBased().everyDays(1).atHour(9).nearMinute(0).create();
}

// Sorteio automático do dia: 1000 números em cada aba (0 a 100 e 1 a 60).
const SORTEIO_DIARIO = 1000;
function sortearDiario() { sortear({ qtd: SORTEIO_DIARIO }); }

function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents || "{}");
    if (req.tool === "ervas_pub") { const d = ervasDados(); delete d.url; out = { ok: true, payload: d }; }
    else if (req.tool === "exame_upload") { out = { ok: true, payload: exameUpload(req) }; }
    else if (["dic_ver", "dic_enviar", "dic_votar", "dic_entrar", "dic_fotos"].indexOf(req.tool) >= 0) { out = { ok: true, payload: dicPublico(req.tool, req.input || {}) }; }
    else {
    const cache = CacheService.getScriptCache(), erros = Number(cache.get("erros") || 0);
    if (erros >= 5) throw new Error("Muitas tentativas. Espera 15 minutos.");
    if (!SENHA || String(req.k || "") !== SENHA) { cache.put("erros", String(erros + 1), 900); throw new Error("Senha errada."); }
    out = { ok: true, payload: rodar(req.tool, req.input || {}) };
    }
  } catch (err) {
    out = { ok: false, erro: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function rodar(tool, i) {
  if (tool === "ping") return { ok: true };
  if (/^dic_/.test(tool)) return dicComando(tool, i);
  if (tool === "reg_ler") return regLer();
  if (tool === "reg_salvar") return regSalvar(i);
  if (tool === "reg_apagar") return regApagar(i);
  if (tool === "sorteios") return sorteios(i);
  if (tool === "sortear") return sortear(i);
  if (tool === "loto_atualizar") return lotoAtualizar();
  if (tool === "mega_atualizar") { instalarGatilho(); return megaAtualizar(); }
  if (tool === "pasta") return pasta(i);
  if (tool === "fin_dados") return finDados();
  if (tool === "fin_lancar") return finLancar(i);
  if (tool === "ervas") return ervasDados();
  if (tool === "vacinas") return vacinasDados();
  if (tool === "saude") return saudeDados();
  if (tool === "agenda_sync") return agendaSync();
  if (tool === "exame_novo") return exameNovo(i);
  if (tool === "pdf") return pdfDe(i);
  if (tool === "cal") return calEventos(i);
  if (tool === "audio_salvar") return audioSalvar(i);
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
  if (n < 2) return { paes: [], queijos: [], alquimias: [], usos: [], casa: [] };
  const vs = sh.getRange(2, 1, n - 1, 6).getValues();
  const paes = [], queijos = [], alquimias = [], usos = [], casa = [];
  vs.forEach(r => {
    if (!r[0] || !r[5]) return;
    let o; try { o = JSON.parse(r[5]); } catch (e) { return; }
    o.id = String(r[0]);
    if (r[1] === "pao") paes.push(o);
    else if (r[1] === "alquimia" || o.cat === "alq") alquimias.push(o);
    else if (r[1] === "uso" || o.cat === "uso") usos.push(o);
    else if (r[1] === "casa" || o.cat === "faxina" || o.cat === "manut") casa.push(o);
    else queijos.push(o);
  });
  return { paes, queijos, alquimias, usos, casa };
}

function regSalvar(i) {
  const o = i.reg || {}, tipo = i.tipo === "pao" ? "pao" : i.tipo === "alquimia" ? "alquimia" : i.tipo === "uso" ? "uso" : i.tipo === "casa" ? "casa" : "queijo";
  if (!o.id) throw new Error("Registro sem id.");
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = aba(), n = sh.getLastRow();
    const ids = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0])) : [];
    const row = [o.id, tipo, o.data || "", tipo === "pao" ? (o.receita || "Pão") : tipo === "alquimia" ? (o.nome || "Alquimia") : tipo === "uso" ? (o.erva || "Erva") : tipo === "casa" ? (o.tipo || "Casa") : (o.tipo || "Queijo"),
      tipo === "pao" ? (o.nota ? o.nota + " estrelas" : "") : tipo === "uso" ? (o.forma || "") : (o.status || ""), JSON.stringify(o), new Date()];
    const k = ids.indexOf(String(o.id));
    if (k >= 0) sh.getRange(k + 2, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);
    if (o.cat === "checkup") { try { agendaSync(); } catch (e) {} }
    if (o.cat === "lembrete") { try { lembreteSync(o); } catch (e) {} }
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
    lembreteApagar(i.id);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function sorteios(i) {
  const r = FONTES[i.fonte];
  if (!r) throw new Error("Fonte desconhecida.");
  const v = SpreadsheetApp.openById(SORTEADOR_ID).getRange(r).getDisplayValues();
  const out = [], datas = [], comData = i.fonte !== "loto";
  for (const x of v) {
    const num = comData ? x[1] : x[0];
    if (String(num).trim() === "") continue;
    out.push(String(num));
    if (comData) datas.push(String(x[0]));
  }
  return comData ? { valores: out, datas: datas } : { valores: out };
}

// ---- Novo sorteio: sorteia nas duas abas, como o menu da planilha ----
function sortear(i) {
  const qtd = Math.max(1, Math.min(1000, Math.floor(+i.qtd || 1)));
  const ss = SpreadsheetApp.openById(SORTEADOR_ID);
  const cfg = ss.getSheetByName("CONFIG");
  const min = cfg ? (+cfg.getRange("B3").getValue() || 1) : 1;
  const max100 = cfg ? (+cfg.getRange("B4").getValue() || 100) : 100;
  const max60 = cfg ? (+cfg.getRange("B6").getValue() || 60) : 60;
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const r100 = escreveSorteio(ss.getSheetByName("SORTEIOS"), qtd, 0, max100); // aba de 0 a 100
    const r60 = escreveSorteio(ss.getSheetByName("SORTEIOS 60"), qtd, min, max60);
    return { s100: r100, s60: r60 };
  } finally { lock.releaseLock(); }
}

function escreveSorteio(sh, qtd, min, max) {
  const col = sh.getRange("C:C").getValues();
  let ult = col.length;
  while (ult > 1 && String(col[ult - 1][0]).trim() === "") ult--;
  const agora = new Date(), out = [];
  for (let k = 0; k < qtd; k++) out.push(min + Math.floor(Math.random() * (max - min + 1)));
  if (ult + qtd > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), ult + qtd - sh.getMaxRows() + 100);
  sh.getRange(ult + 1, 2, qtd, 2).setValues(out.map(n => [agora, n]));
  return out;
}

// ---- Lotomania: busca os concursos que ainda não estão na planilha ----
// ---- Mega-Sena: mesma coisa, na aba MEGA DADOS (concurso, data, 6 dezenas) ----
function megaAtualizar() {
  const sh = SpreadsheetApp.openById(SORTEADOR_ID).getSheetByName("MEGA DADOS");
  const col = sh.getRange("A:A").getValues();
  let ult = col.length;
  while (ult > 1 && String(col[ult - 1][0]).trim() === "") ult--;
  let n = +col[ult - 1][0] || 0;
  const novos = [];
  for (let tent = 0; tent < 40; tent++) {
    const r = buscaConcurso(n + 1, "megasena", 6);
    if (!r) break;
    n = r.numero;
    novos.push(r);
  }
  if (!novos.length) return { novos: 0, ultimo: n };
  const lin = ult + 1;
  if (lin + novos.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), novos.length + 100);
  sh.getRange(lin, 1, novos.length, 3).setValues(novos.map(r => [r.numero, r.data, r.dezenas.join(" ")]));
  return { novos: novos.length, ultimo: n };
}

function lotoAtualizar() {
  const sh = SpreadsheetApp.openById(SORTEADOR_ID).getSheetByName("LOTOMANIA DADOS");
  const col = sh.getRange("A:A").getValues();
  let ult = col.length;
  while (ult > 1 && String(col[ult - 1][0]).trim() === "") ult--;
  let n = +col[ult - 1][0] || 0;
  const novos = [];
  for (let tent = 0; tent < 40; tent++) {
    const r = buscaConcurso(n + 1);
    if (!r) break;
    n = r.numero;
    novos.push(r);
  }
  if (!novos.length) return { novos: 0, ultimo: n };
  const lin = ult + 1;
  if (lin + novos.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), novos.length + 100);
  sh.getRange(lin, 1, novos.length, 3).setValues(novos.map(r => [r.numero, r.data, r.dezenas.join(" ")]));
  sh.getRange(lin, 26, novos.length, 1).setFormulasR1C1(novos.map(() => ['=IF(R[0]C1="","",SUMPRODUCT(COUNTIF(R[-1]C4:R[-1]C23,R[0]C4:R[0]C23)))']));
  return { novos: novos.length, ultimo: n };
}

function buscaConcurso(num, jogo, qtd) {
  jogo = jogo || "lotomania"; qtd = qtd || 20;
  const fontes = [
    "https://servicebus2.caixa.gov.br/portaldeloterias/api/" + jogo + "/" + num,
    "https://loteriascaixa-api.herokuapp.com/api/" + jogo + "/" + num
  ];
  for (const url of fontes) {
    try {
      const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0" } });
      if (res.getResponseCode() !== 200) continue;
      const j = JSON.parse(res.getContentText());
      const numero = +(j.numero || j.concurso);
      const dz = j.listaDezenas || j.dezenas;
      const dt = j.dataApuracao || j.data;
      if (numero !== num || !dz || dz.length !== qtd || !dt) continue;
      const p = String(dt).split("/");
      return { numero, data: new Date(+p[2], +p[1] - 1, +p[0]), dezenas: dz.map(Number).sort((a, b) => a - b) };
    } catch (e) {}
  }
  return null;
}

// ---- Pastas do Celeste no Drive ----
const RAIZ = "1THCzPVIuoUe2Bx9GIMMyUdRxOMy7yZfV"; // pasta CELESTE
function dentroDoCeleste(f) {
  for (let k = 0; k < 8 && f; k++) {
    if (f.getId() === RAIZ) return true;
    const ps = f.getParents(); f = ps.hasNext() ? ps.next() : null;
  }
  return false;
}
function pasta(i) {
  const f = DriveApp.getFolderById(i.id);
  if (!dentroDoCeleste(f)) throw new Error("Pasta fora do Celeste.");
  const pastas = [], arquivos = [];
  const it = f.getFolders();
  while (it.hasNext()) { const p = it.next(); pastas.push({ id: p.getId(), nome: p.getName() }); }
  const ia = f.getFiles();
  while (ia.hasNext()) {
    const a = ia.next();
    arquivos.push({ id: a.getId(), nome: a.getName(), tipo: a.getMimeType(), url: a.getUrl(), data: a.getLastUpdated().getTime() });
  }
  pastas.sort((a, b) => a.nome.localeCompare(b.nome));
  arquivos.sort((a, b) => b.data - a.data);
  return { nome: f.getName(), url: f.getUrl(), pastas, arquivos };
}

// ---- Varredura do Drive: lista seus arquivos na aba INVENTARIO ----
// Rode "inventarioDrive" pelo editor. Se o Drive for grande, ele continua sozinho em partes.
function inventarioDrive() {
  const props = PropertiesService.getScriptProperties();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("INVENTARIO");
  let token = props.getProperty("inv_token");
  if (!token) {
    if (!sh) sh = ss.insertSheet("INVENTARIO"); else sh.clear();
    sh.appendRow(["ID", "Nome", "Tipo", "Caminho", "Modificado", "Link"]);
    sh.setFrozenRows(1);
  }
  const it = token ? DriveApp.continueFileIterator(token) : DriveApp.searchFiles("'me' in owners and trashed = false");
  const inicio = Date.now(), cache = {}, linhas = [];
  const caminho = f => {
    const ps = f.getParents(); if (!ps.hasNext()) return "";
    const p = ps.next(), id = p.getId();
    if (cache[id] === undefined) { cache[id] = ""; const c = caminho(p); cache[id] = (c ? c + " / " : "") + p.getName(); }
    return cache[id];
  };
  const docNome = /identidade|rg|cpf|cnh|passaporte|certid|comprovante|diploma|document|exame|laudo|receita|nota|recibo|contrato/i;
  while (it.hasNext() && Date.now() - inicio < 280000) {
    const f = it.next(), m = f.getMimeType();
    if (/^(image|video|audio)\//.test(m) && !docNome.test(f.getName())) continue;
    linhas.push([f.getId(), f.getName(), m.replace("application/vnd.google-apps.", "google-"), caminho(f), f.getLastUpdated(), f.getUrl()]);
    if (linhas.length >= 500) { sh.getRange(sh.getLastRow() + 1, 1, linhas.length, 6).setValues(linhas); linhas.length = 0; }
  }
  if (linhas.length) sh.getRange(sh.getLastRow() + 1, 1, linhas.length, 6).setValues(linhas);
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "inventarioDrive").forEach(t => ScriptApp.deleteTrigger(t));
  if (it.hasNext()) {
    props.setProperty("inv_token", it.getContinuationToken());
    ScriptApp.newTrigger("inventarioDrive").timeBased().after(60 * 1000).create();
  } else {
    props.deleteProperty("inv_token");
    sh.getRange(1, 8).setValue("Terminado em " + new Date().toLocaleString("pt-BR"));
  }
}

// ---- Autorização completa do Drive (pra mover arquivos e criar atalhos) ----
// Rode "autorizarDrive" uma vez pelo editor e aceite. Ele não muda nada no Drive.
function autorizarDrive() {
  const raiz = DriveApp.getFolderById(RAIZ);
  if (false) { raiz.createFolder("teste"); raiz.createShortcut(RAIZ); DriveApp.getFileById(RAIZ).moveTo(raiz); }
  SpreadsheetApp.getActiveSpreadsheet().toast("Drive autorizado. Agora rode organizar.");
}

// ---- Organizar: move os arquivos marcados na aba ORGANIZAR ----
// Colunas: Mover? | Arquivo | Está em | Vai para | ID | ID da pasta destino | Situação | Pasta original | Abrir | Como (mover ou atalho)
function organizar() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("ORGANIZAR");
  const n = sh.getLastRow(); if (n < 2) return;
  const v = sh.getRange(2, 1, n - 1, 10).getValues();
  v.forEach((r, k) => {
    if (r[0] !== true || /^(movido|atalho criado)/.test(String(r[6]))) return;
    try {
      const destino = DriveApp.getFolderById(r[5]);
      if (String(r[9]).trim() === "atalho") {
        const at = destino.createShortcut(r[4]);
        sh.getRange(k + 2, 7, 1, 2).setValues([["atalho criado " + new Date().toLocaleString("pt-BR"), "atalho:" + at.getId()]]);
        return;
      }
      const f = item(r[4]), ps = f.getParents(), orig = ps.hasNext() ? ps.next().getId() : "";
      f.moveTo(destino);
      sh.getRange(k + 2, 7, 1, 2).setValues([["movido " + new Date().toLocaleString("pt-BR"), orig]]);
    } catch (e) { sh.getRange(k + 2, 7).setValue("erro: " + e.message); }
  });
}
// Arquivo ou pasta, pelo ID
function item(id) { const f = DriveApp.getFileById(id); return f.getMimeType() === MimeType.FOLDER ? DriveApp.getFolderById(id) : f; }
function desfazerOrganizar() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("ORGANIZAR");
  const n = sh.getLastRow(); if (n < 2) return;
  const v = sh.getRange(2, 1, n - 1, 8).getValues();
  v.forEach((r, k) => {
    if (!/^(movido|atalho criado)/.test(String(r[6])) || !r[7]) return;
    try {
      if (String(r[7]).indexOf("atalho:") === 0) { DriveApp.getFileById(String(r[7]).slice(7)).setTrashed(true); sh.getRange(k + 2, 7).setValue("atalho apagado"); return; }
      item(r[4]).moveTo(DriveApp.getFolderById(r[7])); sh.getRange(k + 2, 7).setValue("devolvido");
    }
    catch (e) { sh.getRange(k + 2, 7).setValue("erro ao devolver: " + e.message); }
  });
}

// ---- Finanças pessoais 2026 (planilha FINANÇAS PESSOAIS 2026) ----
const FIN_ID = "1TI6neTBofo9wF1IRRDwJ8ZxqJbGA82GTQ5tuI3yPh9o";
function finData(v) {
  if (v instanceof Date) return Utilities.formatDate(v, "America/Sao_Paulo", "yyyy-MM-dd");
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(String(v));
  return m ? m[3] + "-" + m[2] + "-" + m[1] : "";
}
function finDados() {
  const ss = SpreadsheetApp.openById(FIN_ID);
  const ler = (aba, cols) => { const sh = ss.getSheetByName(aba), n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, cols).getValues(); };
  const lanc = ler("LANÇAMENTOS", 6).filter(r => r[0] !== "" && r[2] !== "").map(r => ({ d: finData(r[0]), desc: String(r[1]), v: +r[2] || 0, cat: String(r[3]), pf: String(r[4]), obs: String(r[5] || "") }));
  const lh = ler("NU EMPRESAS (LH)", 4).filter(r => r[0] !== "" && r[2] !== "").map(r => ({ d: finData(r[0]), desc: String(r[1]), v: +r[2] || 0, cat: String(r[3]) }));
  const cats = ler("CATEGORIAS", 2).filter(r => r[0]).map(r => ({ nome: String(r[0]), grupo: String(r[1]) }));
  return { lanc, lh, cats, url: ss.getUrl() };
}
function finLancar(i) {
  const p = String(i.data || "").split("-");
  if (p.length !== 3 || !i.desc || !(+i.valor) || !i.cat) throw new Error("Preencha data, descrição, valor e categoria.");
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.openById(FIN_ID).getSheetByName("LANÇAMENTOS");
    const col = sh.getRange("A:A").getValues();
    let ult = col.length; while (ult > 1 && String(col[ult - 1][0]).trim() === "") ult--;
    if (ult + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
    sh.getRange(ult + 1, 1, 1, 6).setValues([[new Date(+p[0], +p[1] - 1, +p[2]), String(i.desc), +i.valor, String(i.cat), i.pf === "Fazenda" ? "Fazenda" : "Pessoal", String(i.obs || "")]]);
    return { ok: true, linha: ult + 1 };
  } finally { lock.releaseLock(); }
}

// ---- Ervas (planilha ERVAS no Drive) ----
const ERVAS_ID = "15zAxoiKxF2GnRsrHmLbV8rKgvL6X8Rb4gezAUX_uJ-0";
function ervasDados() {
  const ss = SpreadsheetApp.openById(ERVAS_ID);
  const sh = ss.getSheetByName("ERVAS");
  const v = sh.getDataRange().getDisplayValues();
  const cab = v[1] || [];
  const ervas = v.slice(2).filter(r => String(r[1] || "").trim()).map(r => ({
    cient: /^\d+$/.test(r[0].trim()) ? "" : r[0].trim(), nome: r[1].trim(), outros: /^\d+$/.test(r[2].trim()) ? "" : r[2].trim(),
    ativo: r[3].trim(), preparo: r[4].trim(), obs: r[5].trim(),
    usos: cab.map((c, k) => k > 5 && String(r[k] || "").trim() ? String(c).trim() : "").filter(Boolean)
  }));
  const aba = n => { const a = ss.getSheetByName(n); return a ? a.getDataRange().getDisplayValues() : []; };
  return { ervas, dosagens: aba("dosagens"), receitas: aba("receitas"), url: ss.getUrl() };
}

// ---- Saúde: carteira de vacinação (planilha "carteira de vacinacao" na pasta SAÚDE) ----
const VACINAS_ID = "1scnKWskBSvJh8swMdDBpgZYJTuPaOE4HpPBdUyTOF5k";
function vacinasDados() {
  const sh = SpreadsheetApp.openById(VACINAS_ID).getSheets()[0];
  const v = sh.getDataRange().getDisplayValues();
  const vis = SpreadsheetApp.openById(VACINAS_ID).getSheetByName("VISAO");
  const vv = vis ? vis.getDataRange().getDisplayValues().slice(1) : [];
  try { agendaSync(); } catch (e) {}
  return { linhas: v.slice(1).filter(r => String(r[0] || "").trim()), visao: vv };
}

// ---- Saúde: exames (PDFs na pasta SAÚDE / EXAMES) ----
const EXAMES_PASTA = "1YrGFIEFiLOaqjXZZhfleFKKjGM9pq6er";
// Chave temporária só pra subir PDFs de exames pra pasta EXAMES (não lê nada). Deixe vazia quando não estiver usando.
// Chave pro Claude subir PDFs baixados dos sites dos laboratórios (só sobe, não lê nada). Fica em Propriedades do script → CHAVE_EXAMES.
const CHAVE_EXAMES = PropertiesService.getScriptProperties().getProperty("CHAVE_EXAMES") || "";
function exameUpload(req) {
  if (!CHAVE_EXAMES || String(req.chave || "") !== CHAVE_EXAMES) throw new Error("Chave de exames inválida.");
  const nome = String(req.nome || "").replace(/[\\/:*?"<>|]/g, "").slice(0, 150);
  if (!nome || !req.b64) throw new Error("Faltou o arquivo.");
  const pasta = DriveApp.getFolderById(EXAMES_PASTA);
  const ja = pasta.getFilesByName(nome);
  if (ja.hasNext()) { const f = ja.next(); return { id: f.getId(), url: f.getUrl(), existia: true }; }
  const f = pasta.createFile(Utilities.newBlob(Utilities.base64Decode(req.b64), "application/pdf", nome));
  return { id: f.getId(), url: f.getUrl() };
}
// Abas EXAMES, VALORES e MEDICOS da planilha CELESTE
function saudeDados() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ler = n => { const sh = ss.getSheetByName(n); if (!sh || sh.getLastRow() < 2) return []; const v = sh.getDataRange().getDisplayValues(); const c = v[0]; return v.slice(1).filter(r => r.some(x => String(x).trim())).map(r => { const o = {}; c.forEach((k, i) => o[k] = r[i]); return o; }); };
  return { exames: ler("EXAMES"), valores: ler("VALORES"), medicos: ler("MEDICOS"), pasta: "https://drive.google.com/drive/folders/" + EXAMES_PASTA };
}

// ---- Agenda: põe as próximas consultas (Rotina) e as próximas doses de vacina no Google Agenda desta conta ----
// Rode agendaSync uma vez pelo editor pra autorizar. Depois roda sozinho quando você salva um check-up ou abre Saúde.
function agendaSync() {
  const cal = CalendarApp.getDefaultCalendar(), pr = PropertiesService.getScriptProperties();
  const hoje = Utilities.formatDate(new Date(), "America/Sao_Paulo", "yyyy-MM-dd"), feitos = [];
  const marca = (k, stamp, cria) => {
    const old = pr.getProperty(k);
    if (old && old.split("|")[1] === stamp) return;
    if (old) { try { cal.getEventById(old.split("|")[0]).deleteEvent(); } catch (e) {} }
    const ev = cria(); pr.setProperty(k, ev.getId() + "|" + stamp); feitos.push(ev.getTitle());
  };
  const sh = aba(), n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, 6).getValues().forEach(r => {
    let o; try { o = JSON.parse(r[5]); } catch (e) { return; }
    if (o.cat !== "checkup" || !o.agenda || String(o.agenda).slice(0, 10) < hoje) return;
    const a = String(o.agenda), temHora = a.length > 10;
    const ini = new Date(a.slice(0, 10) + "T" + (temHora ? a.slice(11, 16) : "09:00") + ":00-03:00");
    const titulo = o.nome + (o.medico ? " · " + o.medico : "");
    marca("chk_" + r[0], [a, titulo, o.local || ""].join("~"), () => {
      const op = { location: o.local || "", description: "Celeste › Saúde › Rotina" + (o.obs ? "\n" + o.obs : "") };
      const ev = temHora ? cal.createEvent(titulo, ini, new Date(ini.getTime() + 3600000), op) : cal.createAllDayEvent(titulo, ini, op);
      ev.removeAllReminders(); ev.addPopupReminder(1440); if (temHora) ev.addPopupReminder(120);
      return ev;
    });
  });
  const br = s => { const m = String(s || "").match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? m[3] + "-" + m[2] + "-" + m[1] : ""; };
  SpreadsheetApp.openById(VACINAS_ID).getSheets()[0].getDataRange().getDisplayValues().slice(1).forEach(r => {
    const nome = String(r[0] || "").trim(), prox = br(r[5]);
    if (!nome || !prox || prox < hoje) return;
    const dose = parseInt(r[1], 10), titulo = "Vacina " + nome + (dose ? " · " + (dose + 1) + "ª dose" : "");
    marca("vac_" + nome + "_" + prox, titulo, () => {
      const ev = cal.createAllDayEvent(titulo, new Date(prox + "T12:00:00-03:00"), { location: r[4] || "", description: "Levar a carteirinha de vacina." });
      ev.removeAllReminders(); ev.addPopupReminder(7 * 1440); return ev;
    });
  });
  return { ok: true, criados: feitos };
}

// Exame novo pelo app (botão + Exame em Saúde › Exames): salva o PDF na pasta EXAMES e registra na aba EXAMES.
function exameNovo(i) {
  const nome = String(i.nome || "").replace(/[\\/:*?"<>|]/g, "").slice(0, 150);
  if (!nome || !i.b64) throw new Error("Faltou o arquivo.");
  const f = DriveApp.getFolderById(EXAMES_PASTA).createFile(Utilities.newBlob(Utilities.base64Decode(i.b64), "application/pdf", nome));
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("EXAMES");
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const o = { data: i.data || "", tipo: i.tipo || "", resumo: i.resumo || "", unidade: i.unidade || "", medico: i.medico || "", pedido: "", arquivo: f.getUrl(), exames: i.resumo || "" };
  const lin = sh.getLastRow() + 1;
  sh.getRange(lin, 1, 1, cab.length).setNumberFormat("@").setValues([cab.map(c => o[c] !== undefined ? o[c] : "")]);
  return { url: f.getUrl() };
}

// ---- Julia: devolve qualquer documento do Celeste como PDF, pro botão Enviar do app ----
function pdfDe(i) {
  let f = DriveApp.getFileById(i.id);
  if (!dentroDoCeleste(f)) throw new Error("Arquivo fora do Celeste.");
  if (f.getMimeType() === MimeType.SHORTCUT) f = DriveApp.getFileById(f.getTargetId());
  const tipo = f.getMimeType(), nome = f.getName().replace(/\.[^.]+$/, "");
  let pdf;
  if (tipo === MimeType.PDF) pdf = f.getBlob();
  else if (/^image\//.test(tipo)) {
    const b = f.getBlob(), src = "data:" + tipo + ";base64," + Utilities.base64Encode(b.getBytes());
    const html = '<html><body style="margin:0"><img src="' + src + '" style="width:100%"></body></html>';
    pdf = Utilities.newBlob(html, "text/html", nome + ".html").getAs(MimeType.PDF);
  } else pdf = f.getAs(MimeType.PDF);
  return { nome: nome + ".pdf", b64: Utilities.base64Encode(pdf.getBytes()) };
}

// ---- Calendário: junta todas as agendas do Google (as que aparecem nesta conta) ----
function calEventos(i) {
  const tz = "America/Sao_Paulo", fmt = (d, p) => Utilities.formatDate(d, tz, p);
  const ini = new Date(i.ini + "T00:00:00-03:00"), fim = new Date(i.fim + "T23:59:59-03:00"), ev = [];
  CalendarApp.getAllCalendars().forEach(c => {
    try { if (c.isHidden()) return; } catch (e) {}
    let es; try { es = c.getEvents(ini, fim); } catch (e) { return; }
    es.forEach(e => {
      if (/^Celeste › Lembretes/.test(e.getDescription() || "")) return; // os lembretes já vêm do Celeste
      const dia = e.isAllDayEvent();
      const s = dia ? e.getAllDayStartDate() : e.getStartTime();
      const f = dia ? new Date(e.getAllDayEndDate().getTime() - 1000) : e.getEndTime();
      ev.push({ t: e.getTitle(), d: fmt(s, "yyyy-MM-dd"), df: fmt(f, "yyyy-MM-dd"), h: dia ? "" : fmt(s, "HH:mm"), cal: c.getName(), cor: c.getColor(), local: e.getLocation() || "" });
    });
  });
  return { ev };
}

// Lembretes do Celeste também viram evento na agenda principal, com aviso no celular.
function lembreteSync(o) {
  const pr = PropertiesService.getScriptProperties(), k = "lem_" + o.id;
  const stamp = [o.data, o.hora, o.titulo, o.nota].join("~"), old = pr.getProperty(k);
  if (old && old.split("|").slice(1).join("|") === stamp) return;
  lembreteApagar(o.id);
  if (!o.data) return;
  const ini = new Date(o.data + "T" + (o.hora || "09:00") + ":00-03:00");
  const ev = CalendarApp.getDefaultCalendar().createEvent(o.titulo || "Lembrete", ini, new Date(ini.getTime() + 1800000), { description: "Celeste › Lembretes" + (o.nota ? "\n" + o.nota : "") });
  ev.removeAllReminders(); ev.addPopupReminder(0);
  pr.setProperty(k, ev.getId() + "|" + stamp);
}
function lembreteApagar(id) {
  const pr = PropertiesService.getScriptProperties(), k = "lem_" + id, old = pr.getProperty(k);
  if (!old) return;
  try { CalendarApp.getDefaultCalendar().getEventById(old.split("|")[0]).deleteEvent(); } catch (e) {}
  pr.deleteProperty(k);
}

// ---- Rotina › Sonhei?: guarda o áudio do sonho na pasta SONHOS do Celeste ----
const SONHOS_PASTA = "1Ssfq0KoeMj_K2W8fEUeoHT64cUtYKt5H";
function audioSalvar(i) {
  if (!i.b64) throw new Error("Faltou o áudio.");
  const nome = String(i.nome || "SONHO.m4a").replace(/[\\/:*?"<>|]/g, "").slice(0, 150);
  const f = DriveApp.getFolderById(SONHOS_PASTA).createFile(Utilities.newBlob(Utilities.base64Decode(i.b64), i.mime || "audio/mp4", nome));
  return { url: f.getUrl(), id: f.getId() };
}


// ================= JOGOS: Dicionário =================
// Palavras do Dicionário Aberto (dicionario-aberto.net, licença aberta).
// As salas ficam guardadas por 6 horas na memória do script.
const DIC_API = "https://api.dicionario-aberto.net";
function dicGet_(path) {
  const r = UrlFetchApp.fetch(DIC_API + path, { muteHttpExceptions: true, headers: { "User-Agent": "Celeste" } });
  if (r.getResponseCode() !== 200) return null;
  try { return JSON.parse(r.getContentText()); } catch (e) { return null; }
}
function dicLimpa_(h) { return String(h || "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").replace(/^[\s;,.]+/, "").trim(); }
function dicDef_(w) {
  const j = dicGet_("/word/" + encodeURIComponent(w));
  if (!j || !j.length) return null;
  for (const e of j) {
    const m = String(e.xml || "").match(/<def>([\s\S]*?)<\/def>/);
    if (m) { const d = dicLimpa_(m[1]); if (d) return d; }
  }
  return null;
}
function dicEntrada_(j) {
  if (!j || !j.length) return null;
  for (const e of j) {
    const x = String(e.xml || ""), m = x.match(/<def>([\s\S]*?)<\/def>/);
    if (m) { const d = dicLimpa_(m[1]); if (d) { const g = x.match(/<gramGrp>([\s\S]*?)<\/gramGrp>/); return { def: d.slice(0, 500), classe: g ? dicLimpa_(g[1]) : "" }; } }
  }
  return null;
}
// Livro: palavras em ordem alfabética a partir de uma palavra (ou id), com as definições.
function dicLivro(i) {
  const n = 39; let ini;
  if (i.id != null) ini = +i.id;
  else { const b = dicGet_("/browse/" + encodeURIComponent(String(i.de || "a").toLowerCase())); if (!b) return { itens: [] }; ini = +b.cid; }
  if (i.dir === -1) ini = Math.max(1, ini - n);
  const centros = [ini + 6, ini + 19, ini + 32];
  const rs = UrlFetchApp.fetchAll(centros.map(c => ({ url: DIC_API + "/browse/" + c, muteHttpExceptions: true })));
  const mapa = {};
  rs.forEach(r => { try { (JSON.parse(r.getContentText()).words || []).forEach(w => { if (w.id >= ini && w.id < ini + n) mapa[w.id] = w.word; }); } catch (e) {} });
  const ids = Object.keys(mapa).map(Number).sort((a, b) => a - b);
  const ws = UrlFetchApp.fetchAll(ids.map(id => ({ url: DIC_API + "/word/" + encodeURIComponent(mapa[id]), muteHttpExceptions: true })));
  const itens = ids.map((id, k) => { let e = null; try { e = dicEntrada_(JSON.parse(ws[k].getContentText())); } catch (x) {} return { id, palavra: mapa[id], def: e ? e.def : "", classe: e ? e.classe : "" }; }).filter(x => x.def);
  return { itens, ini, fim: ini + n };
}
function dicBoa_(d) { return d && d.length >= 12 && !/^(V\.|O mesmo que|Pl\. de|Fem\. de)/i.test(d); }
function dicRand(n) {
  n = Math.min(Math.max(+n || 5, 1), 8);
  const out = [], vistos = {};
  for (let t = 0; t < n * 4 && out.length < n; t++) {
    const r = dicGet_("/random"); if (!r || !r.word || vistos[r.word]) continue; vistos[r.word] = 1;
    if (/[\s.-]/.test(r.word)) continue;
    const d = dicDef_(r.word); if (dicBoa_(d)) out.push({ palavra: r.word, def: d.slice(0, 400) });
  }
  return out;
}
function dicBusca(q) {
  q = String(q || "").trim().toLowerCase(); if (!q) return [];
  const j = dicGet_("/prefix/" + encodeURIComponent(q)) || [];
  return j.slice(0, 60).map(e => ({ palavra: e.word, def: dicLimpa_(e.preview).replace(/^(adj|m|f|v|adv|t|i|p)\.[^;]*;\s*/i, "").slice(0, 400), classe: (dicLimpa_(e.preview).match(/^[^;]*;/) || [""])[0] })).filter(x => x.def);
}
function dicSala_(s) { const v = CacheService.getScriptCache().get("dic_" + String(s || "").toUpperCase()); return v ? JSON.parse(v) : null; }
function dicGuarda_(sala) { CacheService.getScriptCache().put("dic_" + sala.code, JSON.stringify(sala), 21600); return sala; }
function dicTrava_(f) { const l = LockService.getScriptLock(); l.waitLock(10000); try { return f(); } finally { l.releaseLock(); } }
function dicEmbaralha_(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function dicNome_(n) { return String(n || "").trim().slice(0, 24); }
function dicPontua_(sala) {
  const p = sala.placar; const real = "R";
  sala.defs.forEach(d => { if (!(d.nome in p)) p[d.nome] = 0; });
  Object.keys(sala.votos).forEach(nome => {
    const id = sala.votos[nome]; if (!(nome in p)) p[nome] = 0;
    if (id === real) p[nome] += 2;
    else { const d = sala.defs.find(x => x.id === id); if (d && d.nome !== nome) p[d.nome] = (p[d.nome] || 0) + 1; }
  });
}
function dicVisao_(sala, nome, tudo) {
  const v = { code: sala.code, rodada: sala.rodada, fase: sala.fase, palavra: sala.palavra, placar: sala.placar,
    enviaram: sala.defs.map(d => d.nome), votaram: Object.keys(sala.votos), jogadores: Object.values(sala.jogadores || {}), avv: sala.avv || 0 };
  if (nome) { const m = sala.defs.find(d => d.nome.toLowerCase() === nome.toLowerCase()); v.meu = m ? { id: m.id, txt: m.txt } : null; v.meuVoto = sala.votos[Object.keys(sala.votos).find(x => x.toLowerCase() === nome.toLowerCase())] || null; }
  if (sala.fase !== "escrita") v.opcoes = sala.ordem.map(id => ({ id, txt: id === "R" ? sala.real : (sala.defs.find(d => d.id === id) || {}).txt }));
  if (sala.fase === "resultado" || tudo) {
    const cont = {}; Object.values(sala.votos).forEach(id => cont[id] = (cont[id] || 0) + 1);
    v.resultado = { real: sala.real, votos: cont, autores: Object.fromEntries(sala.defs.map(d => [d.id, d.nome])), quem: sala.votos };
  }
  if (tudo) v.defs = sala.defs;
  return v;
}
function dicJogador_(sala, nome, cor, foto) {
  sala.jogadores = sala.jogadores || {}; const k = nome.toLowerCase(), j = sala.jogadores[k] || { nome, cor: "#d4651c", f: false };
  j.nome = nome; if (/^#[0-9a-f]{6}$/i.test(String(cor || ""))) j.cor = cor;
  if (foto && /^data:image\/(jpeg|png|webp);base64,/.test(foto) && foto.length < 90000) { CacheService.getScriptCache().put("dicav_" + sala.code + "_" + k, foto, 21600); j.f = true; sala.avv = (sala.avv || 0) + 1; }
  sala.jogadores[k] = j;
}
function dicPublico(tool, i) {
  const s = String(i.s || "").toUpperCase(), nome = dicNome_(i.nome);
  if (tool === "dic_ver") { const sala = dicSala_(s); if (!sala) throw new Error("Sala não encontrada. Confira o link com quem está comandando."); return dicVisao_(sala, nome, false); }
  if (tool === "dic_fotos") { const sala = dicSala_(s); if (!sala) throw new Error("Sala não encontrada."); const c = CacheService.getScriptCache(), ks = Object.keys(sala.jogadores || {}).filter(k => sala.jogadores[k].f), got = ks.length ? c.getAll(ks.map(k => "dicav_" + s + "_" + k)) : {}; const out = {}; ks.forEach(k => { const v = got["dicav_" + s + "_" + k]; if (v) out[sala.jogadores[k].nome] = v; }); return out; }
  if (!nome) throw new Error("Escreve seu nome.");
  return dicTrava_(() => {
    const sala = dicSala_(s); if (!sala) throw new Error("Sala não encontrada.");
    if (tool === "dic_entrar") { dicJogador_(sala, nome, i.cor, i.foto); }
    else if (tool === "dic_enviar") {
      if (sala.fase !== "escrita") throw new Error("As definições já foram fechadas.");
      const txt = String(i.txt || "").trim().slice(0, 400); if (!txt) throw new Error("Escreve a definição.");
      const d = sala.defs.find(x => x.nome.toLowerCase() === nome.toLowerCase());
      if (d) d.txt = txt; else sala.defs.push({ id: "d" + (sala.prox++), nome, txt });
    } else if (tool === "dic_votar") {
      if (sala.fase !== "votacao") throw new Error("A votação não está aberta.");
      const meu = sala.defs.find(x => x.nome.toLowerCase() === nome.toLowerCase());
      if (meu && meu.id === i.id) throw new Error("Não vale votar na sua.");
      if (!sala.ordem.includes(i.id)) throw new Error("Opção inválida.");
      const k = Object.keys(sala.votos).find(x => x.toLowerCase() === nome.toLowerCase()) || nome; sala.votos[k] = i.id;
    }
    dicGuarda_(sala); return dicVisao_(sala, nome, false);
  });
}
function dicComando(tool, i) {
  if (tool === "dic_rand") return dicRand(i.n);
  if (tool === "dic_busca") return dicBusca(i.q);
  if (tool === "dic_livro") return dicLivro(i);
  if (tool === "dic_criar") {
    const L = "ABCDEFGHJKLMNPQRSTUVWXYZ"; let c; do { c = ""; for (let k = 0; k < 4; k++) c += L[Math.floor(Math.random() * L.length)]; } while (dicSala_(c));
    return dicVisao_(dicGuarda_({ code: c, rodada: 1, fase: "escrita", palavra: String(i.palavra || ""), real: String(i.def || ""), defs: [], votos: {}, placar: {}, ordem: [], prox: 1, jogadores: {}, avv: 0 }), null, true);
  }
  return dicTrava_(() => {
    const sala = dicSala_(i.s); if (!sala) throw new Error("Sala não encontrada (elas duram 6 horas).");
    if (tool === "dic_estado") return dicVisao_(sala, null, true);
    if (tool === "dic_add") { const nome = dicNome_(i.nome), txt = String(i.txt || "").trim().slice(0, 400); if (!nome || !txt) throw new Error("Falta nome ou definição."); if (!(sala.jogadores || {})[nome.toLowerCase()]) dicJogador_(sala, nome, i.cor, null); const d = sala.defs.find(x => x.nome.toLowerCase() === nome.toLowerCase()); if (d) d.txt = txt; else sala.defs.push({ id: "d" + (sala.prox++), nome, txt }); }
    if (tool === "dic_tirar") { sala.defs = sala.defs.filter(d => d.id !== i.id); }
    if (tool === "dic_fase") {
      if (i.fase === "votacao") { sala.ordem = dicEmbaralha_(sala.defs.map(d => d.id).concat(["R"])); sala.votos = {}; sala.fase = "votacao"; }
      else if (i.fase === "resultado" && sala.fase === "votacao") { dicPontua_(sala); sala.fase = "resultado"; }
      else if (i.fase === "escrita") { sala.fase = "escrita"; sala.votos = {}; }
    }
    if (tool === "dic_nova") { sala.rodada++; sala.fase = "escrita"; sala.palavra = String(i.palavra || ""); sala.real = String(i.def || ""); sala.defs = []; sala.votos = {}; sala.ordem = []; }
    if (tool === "dic_zerar") { sala.placar = {}; }
    dicGuarda_(sala); return dicVisao_(sala, null, true);
  });
}
