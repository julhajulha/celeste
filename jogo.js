// Dicionário: o jogo das definições. Página pública (não mostra nada do resto do Celeste).
const API = "https://script.google.com/macros/s/AKfycbzODT3Yz0QUOX5DCH2-wBk-M0ecmqAgoVHxjvNoozqBgKVpi4WomdaQ53U_7dVOwL6G/exec";
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo');
const CORES = ['#d4651c', '#b23a2a', '#c0407a', '#7a4cc0', '#2f5fb3', '#1f8a9a', '#25633c', '#7a9a2a', '#c9a44c', '#5a3d2b'];
const m = document.getElementById('m');
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const PFX = DEMO ? 'dicdemo_' : 'dic_';
let est = null, fotos = {}, avv = -1, timer = null, ult = '';

async function api(tool, input) {
  if (DEMO) { await new Promise(r => setTimeout(r, 250)); return mock(tool, input || {}); }
  const r = await fetch(API, { method: 'POST', body: JSON.stringify({ tool, input }) });
  const j = await r.json(); if (!j.ok) throw new Error(j.erro); return j.payload;
}
const link = code => location.origin + location.pathname + '?' + (DEMO ? 'demo&' : '') + 's=' + code;
const meus = () => ls.get(PFX + 'meus', []);
function guardaMeu(g) { const l = meus().filter(x => x.code !== g.code); const velho = meus().find(x => x.code === g.code) || {}; l.unshift(Object.assign(velho, g, { quando: Date.now() })); ls.set(PFX + 'meus', l.slice(0, 60)); }
function cab(t, sub) { $('tit').textContent = t; $('sub').textContent = sub || ''; }
function para() { clearTimeout(timer); timer = null; }
function erro(msg) { return `<p class="erro">${esc(msg)}</p>`; }

function av(nome, extra) {
  const j = (est && est.jogadores || []).find(x => x.nome.toLowerCase() === String(nome).toLowerCase()) || { cor: '#7a6250' }, f = fotos[j.nome || nome];
  return `<div class="av" style="background-color:${esc(j.cor)};${f ? `background-image:url(${f})` : ''}">${f ? '' : esc(String(nome).trim()[0] || '?').toUpperCase()}${extra || ''}</div>`;
}
function gente() {
  if (!est) return ''; const js = est.jogadores || [];
  if (!js.length) return '<p class="note" style="margin:0">Ninguém entrou ainda.</p>';
  return `<div class="gente">${js.map(j => { const n = j.nome.toLowerCase(), ok = est.fase === 'escrita' ? est.enviaram.some(x => x.toLowerCase() === n) : est.fase === 'votacao' ? est.votaram.some(x => x.toLowerCase() === n) : false; return `<div>${av(j.nome, ok ? '<i>✓</i>' : '')}${esc(j.nome)}</div>` }).join('')}</div>`;
}
function placar() { const pl = Object.entries(est && est.placar || {}).sort((a, b) => b[1] - a[1]); return pl.length ? `<h3>Placar</h3>${pl.map(([n, p]) => `<div class="pl">${av(n)}<span>${esc(n)}</span><b>${p}</b></div>`).join('')}` : ''; }
function gfoto(big) { const f = fotos.__grupo; return `<div class="gfoto" style="${f ? `background-image:url(${f})` : ''}">${f ? '' : esc((est && est.nome || '?')[0]).toUpperCase()}</div>`; }
async function pegaFotos(s) { if (est.avv !== avv) { avv = est.avv; try { Object.assign(fotos, await api('dic_fotos', { s })) } catch (e) { } } }
function reduzFoto(src, lado, q) { const o = document.createElement('canvas'); o.width = o.height = lado; const x = o.getContext('2d'); const s = Math.max(lado / src.width, lado / src.height), w = src.width * s, h = src.height * s; x.drawImage(src, (lado - w) / 2, (lado - h) / 2, w, h); return o.toDataURL('image/jpeg', q || .72); }

const OLHO_A = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const OLHO_F = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.1 3.9M6.2 6.3C3.6 8 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.3-1"/></svg>';
// botão de olho: mostra ou esconde a definição logo depois dele
function olho(txt) { return `<div class="olho"><button type="button" class="olhob" aria-label="mostrar ou esconder a definição">${OLHO_F}</button><span class="oculto">${txt}</span></div>`; }
m.addEventListener('click', e => { const b = e.target.closest('.olhob'); if (!b) return; const sp = b.nextElementSibling, ab = sp.classList.toggle('visto'); b.innerHTML = ab ? OLHO_A : OLHO_F; });
// pontos da rodada: acertar a verdadeira vale 2; cada voto na sua inventada vale 1
function pontosRodada() {
  const r = est.resultado || {}, quem = r.quem || {}, aut = r.autores || {}, p = {};
  Object.values(aut).forEach(n => p[n] = p[n] || 0);
  Object.entries(quem).forEach(([v, id]) => { p[v] = p[v] || 0; if (id === 'R') p[v] += 2; else { const a = aut[id]; if (a && a.toLowerCase() !== v.toLowerCase()) p[a] = (p[a] || 0) + 1; } });
  const vs = Object.values(quem); if (vs.length && !vs.includes('R') && est.mestreRodada) p[est.mestreRodada] = (p[est.mestreRodada] || 0) + 3;
  return p;
}
function mini(n) { return `<span class="mini">${av(n)}<span>${esc(n)}</span></span>`; }
function resumo() {
  const r = est.resultado || {}, quem = r.quem || {}, pts = pontosRodada();
  return est.opcoes.map((o, i) => {
    const vs = Object.keys(quem).filter(v => quem[v] === o.id), aut = o.id === 'R' ? '' : (r.autores[o.id] || '');
    return `<div class="op ${o.id === 'R' ? 'real' : ''}" style="cursor:default"><b>${String.fromCharCode(65 + i)}</b>${esc(o.txt)}
    <div class="quem">${o.id === 'R' ? '<span class="tag ok">✅ a verdadeira</span>' : `<span class="tag">inventada por</span>${mini(aut)}${vs.length ? `<span class="tag mais">+${vs.length} pra ${esc(aut)}</span>` : ''}`}</div>
    <div class="quem"><span class="tag">${vs.length ? 'caíram aqui:' : 'ninguém votou'}</span>${vs.map(mini).join('')}</div></div>`;
  }).join('');
}
function pontosLista() { const p = Object.entries(pontosRodada()).sort((a, b) => b[1] - a[1]); return p.length ? `<h3>Pontos desta rodada</h3>${p.map(([n, v]) => `<div class="pl">${av(n)}<span>${esc(n)}</span><b>+${v}</b></div>`).join('')}` : ''; }

function olhoG(sz, cor, fechado) {
  if (fechado) return `<svg class="pisca" width="${sz}" height="${sz * .6}" viewBox="0 0 100 60" aria-hidden="true"><path d="M8 24 Q50 58 92 24" fill="none" stroke="${cor}" stroke-width="7" stroke-linecap="round"/><path d="M22 38l-8 12M40 46l-3 13M60 46l3 13M78 38l8 12" stroke="${cor}" stroke-width="6" stroke-linecap="round"/></svg>`;
  return `<svg class="pisca" width="${sz}" height="${sz * .6}" viewBox="0 0 100 60" aria-hidden="true"><path d="M6 30 Q50 -8 94 30 Q50 68 6 30Z" fill="#1B0F29" stroke="${cor}" stroke-width="6"/><circle cx="50" cy="30" r="15" fill="${cor}"/><circle cx="50" cy="30" r="6" fill="#1B0F29"/><circle cx="56" cy="24" r="3.5" fill="#fff"/></svg>`;
}
// "desmascarados": quem enganou quem, e quem achou a verdadeira
function desmasc() {
  const r = est.resultado || {}, quem = r.quem || {}, aut = r.autores || {}, L = [];
  Object.entries(quem).forEach(([v, id]) => { if (id === 'R') L.push(`<div class="dm">${av(v)}<span><b>${esc(v)}</b> achou a verdadeira ★</span><b class="p">+2</b></div>`); else if (aut[id]) L.push(`<div class="dm">${av(aut[id])}<span><b>${esc(aut[id])}</b> enganou <b>${esc(v)}</b></span><b class="p">+1</b></div>`); });
  const vs = Object.values(quem); if (vs.length && !vs.includes('R') && est.mestreRodada) L.push(`<div class="dm">${av(est.mestreRodada)}<span><b>${esc(est.mestreRodada)}</b> enganou todo mundo com a palavra</span><b class="p">+3</b></div>`);
  return L.length ? `<p class="tit" style="margin:16px 0 4px">Desmascarados</p>${L.join('')}` : '<p class="note">Ninguém votou nesta rodada.</p>';
}
function verdade() { const r = est.resultado || {}; return `<p class="tit" style="text-align:center;margin:0">A verdade era</p><div class="word" style="margin:4px 0 8px">${esc(est.palavra)}</div><div class="op real" style="cursor:default;text-align:center">${esc(r.real || (est.opcoes || []).filter(o => o.id === 'R').map(o => o.txt)[0] || '')}</div>`; }
(function () { const c = $('ceu'); if (!c) return; let h = ''; for (let k = 0; k < 60; k++) { const s = [2, 2, 2, 3, 4][k % 5], cor = ['#FFD23F', '#B69CFF', '#ffffff'][k % 3]; h += `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${s}px;height:${s}px;background:${cor};animation-delay:${(Math.random() * 4).toFixed(1)}s"></i>`; } c.innerHTML = h; })();

// ============ início ============
function inicio() {
  para(); est = null; cab('', '');
  m.innerHTML = `<div class="abre"><img src="icone-jogo.png" alt=""><h2>Dicionário</h2><p>uma palavra verdadeira.<br>o resto é mentira.</p></div><div class="hub" style="margin-top:26px"><button id="bcriar">Criar jogo</button><button id="bpart">Participar</button><button id="bhist">Histórico</button></div>
  <p class="note" style="margin-top:18px">A cada rodada uma pessoa da roda escolhe a palavra e comanda; a vez passa no sentido anti-horário. As outras inventa uma definição no próprio celular, e todo mundo tenta achar a verdadeira. Acertar vale 2 pontos; cada pessoa que cai na sua definição inventada vale 1; se ninguém acertar, quem comandou ganha 3.</p>`;
  $('bcriar').onclick = () => ir('criar'); $('bpart').onclick = () => ir('participar'); $('bhist').onclick = () => ir('historico');
}

// ============ criar ============
function criar() {
  para(); cab('Criar jogo', 'dê um nome pro grupo'); let foto = null;
  m.innerHTML = `<button class="lnk" id="volta">‹ voltar</button><div class="card"><label for="gn" style="margin-top:0">Nome do grupo</label><input id="gn" maxlength="40" placeholder="Ex.: Réveillon na fazenda">
  <label>Foto do grupo <span class="note">(se quiser)</span></label><div class="gfoto big" id="gf">tocar pra escolher</div><input type="file" id="arq" accept="image/*" hidden>
  <div id="msg"></div><button class="pri" id="ok" style="width:100%;margin-top:14px">Criar o grupo</button></div>`;
  $('volta').onclick = () => ir('');
  $('gf').onclick = () => $('arq').click();
  $('arq').onchange = () => { const f = $('arq').files[0]; if (!f) return; const im = new Image(); im.onload = () => { foto = reduzFoto(im, 240, .75); $('gf').style.backgroundImage = `url(${foto})`; $('gf').textContent = '' }; im.src = URL.createObjectURL(f); };
  $('ok').onclick = async () => {
    const nome = $('gn').value.trim(); if (!nome) { $('gn').focus(); return; }
    const b = $('ok'); b.disabled = true; b.textContent = 'Criando…';
    try { const g = await api('dic_criar', { nome, foto }); ls.set(PFX + 'cmd_' + g.code, g.chave); guardaMeu({ code: g.code, nome, cmd: true }); ir('j=' + g.code); }
    catch (e) { b.disabled = false; b.textContent = 'Criar o grupo'; $('msg').innerHTML = erro(e.message); }
  };
}

// ============ participar ============
function participar() {
  para(); cab('Participar', 'entre num grupo');
  m.innerHTML = `<button class="lnk" id="volta">‹ voltar</button><div class="card"><label for="cod" style="margin-top:0">Código do grupo (ou cole o link)</label><input id="cod" autocapitalize="characters" placeholder="Ex.: KQTR"><div id="msg"></div><button class="pri" id="ok" style="width:100%;margin-top:14px">Entrar</button></div>`;
  $('volta').onclick = () => ir('');
  $('ok').onclick = () => { const v = $('cod').value.trim(), mm = v.match(/[?&]s=([A-Za-z]{4})/), c = (mm ? mm[1] : v).toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) { $('msg').innerHTML = erro('O código tem 4 letras.'); return; } ir('j=' + c); };
}

// ============ histórico ============
async function historico() {
  para(); cab('Histórico', 'seus grupos neste celular');
  const l = meus(); m.innerHTML = `<button class="lnk" id="volta">‹ voltar</button><div class="card" id="hl">${l.length ? '<p class="note">Carregando…</p>' : '<p class="note" style="margin:0">Nenhum grupo ainda. Crie um ou participe de um.</p>'}</div>`;
  $('volta').onclick = () => ir('');
  if (!l.length) return;
  let info = []; try { info = await api('dic_hist', { codes: l.map(x => x.code) }) } catch (e) { }
  const por = Object.fromEntries(info.map(x => [x.code, x]));
  $('hl').innerHTML = l.map(g => {
    const i = por[g.code] || {}, pl = Object.entries(i.placar || {}).sort((a, b) => b[1] - a[1]), dt = new Date(i.atualizado || g.quando);
    return `<div class="hi" data-c="${g.code}" data-cmd="${g.cmd ? 1 : ''}"><div class="gfoto" style="width:52px;height:52px;font-size:22px;${i.foto ? `background-image:url(${i.foto})` : ''}">${i.foto ? '' : esc((i.nome || g.nome || '?')[0]).toUpperCase()}</div><div style="flex:1"><b>${esc(i.nome || g.nome)}</b> <span class="note">${g.cmd ? '· você criou' : '· você joga'}</span><br><span class="note">${dt.toLocaleDateString('pt-BR')} · ${i.rodada || 0} rodada${i.rodada === 1 ? '' : 's'}${pl.length ? ` · 1º ${esc(pl[0][0])} (${pl[0][1]})` : ''}</span>${(i.palavras || []).length ? `<br><span class="note">Palavras: ${esc(i.palavras.slice(-6).join(', '))}</span>` : ''}</div><span>›</span></div>`;
  }).join('');
  m.querySelectorAll('.hi').forEach(d => d.onclick = () => ir('j=' + d.dataset.c));
}

// ============ o jogo (todo mundo entra por aqui; quem comanda muda a cada rodada) ============
const C = { cand: null, modo: '', livro: null, lista: [], titulo: '', q: '', arrumar: null };
let rascunho = '', EU = null, CODE = '';
const igual = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
const cred = () => Object.assign({ s: CODE, nome: EU.nome, tok: EU.tok }, ls.get(PFX + 'cmd_' + CODE, null) ? { chave: ls.get(PFX + 'cmd_' + CODE, null) } : {});
const souDono = () => !!ls.get(PFX + 'cmd_' + CODE, null);

function jogar(code) {
  para(); est = null; ult = ''; fotos = {}; avv = -1; CODE = code; EU = ls.get(PFX + 'eu_' + code, null);
  Object.assign(C, { cand: null, modo: '', livro: null, lista: [], titulo: '', q: '', arrumar: null });
  m.innerHTML = '<p class="note">Abrindo o grupo…</p>';
  api('dic_ver', EU ? { s: code, nome: EU.nome, tok: EU.tok } : { s: code }).then(async v => { est = v; await pegaFotos(code); if (EU) ciclo(); else cadastro(code); })
    .catch(e => { m.innerHTML = `<div class="card">${erro(e.message)}<button id="volta">Voltar ao início</button></div>`; $('volta').onclick = () => ir(''); });
}
function cadastro(code, msg) {
  para(); const eu = EU, cor = (eu && eu.cor) || CORES[Math.floor(Math.random() * CORES.length)], dono = souDono() && !eu;
  cab(est.nome, 'grupo ' + code);
  m.innerHTML = `<div class="card"><div class="row" style="flex-wrap:nowrap">${gfoto()}<div>${dono ? 'Grupo criado! Agora se cadastre:<br>você comanda a primeira rodada' : 'Chamaram você pro grupo'}<br><b style="font-size:20px">${esc(est.nome)}</b></div></div></div>
  <div class="card"><h2>Quem é você?</h2>${msg ? erro(msg) : ''}
  <label for="nome">Seu nome</label><input id="nome" maxlength="24" autocomplete="nickname" value="${esc(eu ? eu.nome : '')}">
  <label>Sua cor</label><div class="cores" id="cores">${CORES.map(c => `<button type="button" data-c="${c}" class="${c === cor ? 'on' : ''}" style="background:${c}" aria-label="cor"></button>`).join('')}</div>
  <label>Sua foto ou desenho</label><p class="note" style="margin:0">Suba uma foto, desenhe por cima com o dedo, ou só desenhe.</p>
  <div class="pad"><canvas id="pad" width="480" height="480"></canvas></div>
  <div class="row" style="justify-content:center"><button type="button" id="foto">Subir foto</button><button type="button" id="limpa">Limpar</button></div>
  <input type="file" id="arq" accept="image/*" hidden>
  <button class="pri" id="entrar" style="width:100%;margin-top:16px">Entrar no jogo</button>${eu ? '<button class="lnk" id="cancela">cancelar</button>' : ''}</div>`;
  const cv = $('pad'), x = cv.getContext('2d'); let corSel = cor, bg = null, traco = [], on = null;
  const redesenha = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, 480, 480); if (bg) { const s = Math.max(480 / bg.width, 480 / bg.height), w = bg.width * s, h = bg.height * s; x.drawImage(bg, (480 - w) / 2, (480 - h) / 2, w, h); } x.lineCap = 'round'; x.lineJoin = 'round'; for (const t of traco) { x.strokeStyle = t.c; x.lineWidth = 14; x.beginPath(); t.p.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (t.p.length === 1) x.lineTo(t.p[0][0] + .1, t.p[0][1]); x.stroke(); } };
  redesenha();
  $('cores').onclick = e => { const b = e.target.closest('button'); if (!b) return; corSel = b.dataset.c; m.querySelectorAll('#cores button').forEach(y => y.classList.toggle('on', y === b)); };
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 480, (e.clientY - r.top) / r.height * 480]; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); on = { c: corSel, p: [pos(e)] }; traco.push(on); redesenha(); };
  cv.onpointermove = e => { if (!on) return; on.p.push(pos(e)); redesenha(); }; cv.onpointerup = cv.onpointercancel = () => { on = null; };
  $('limpa').onclick = () => { traco = []; bg = null; redesenha(); };
  $('foto').onclick = () => $('arq').click();
  $('arq').onchange = () => { const f = $('arq').files[0]; if (!f) return; const im = new Image(); im.onload = () => { bg = im; redesenha(); }; im.src = URL.createObjectURL(f); };
  if ($('cancela')) $('cancela').onclick = () => { ult = ''; ciclo(); };
  $('entrar').onclick = async () => {
    const nome = $('nome').value.trim(); if (!nome) { $('nome').focus(); return; }
    const foto = (bg || traco.length) ? reduzFoto(cv, 160, .72) : null, b = $('entrar'); b.disabled = true; b.textContent = 'Entrando…';
    try {
      const v = await api('dic_entrar', { s: code, nome, cor: corSel, foto, tok: eu ? eu.tok : '', antigo: eu ? eu.nome : '' });
      est = v; EU = { nome, cor: corSel, tok: v.tok }; ls.set(PFX + 'eu_' + code, EU); guardaMeu({ code, nome: est.nome, cmd: souDono() }); if (foto) fotos[nome] = foto; avv = -1; ult = ''; ciclo();
    } catch (e) { cadastro(code, e.message); }
  };
}
async function ciclo() {
  para();
  try {
    const v = await api('dic_ver', { s: CODE, nome: EU.nome, tok: EU.tok }); const mudou = JSON.stringify(v) !== JSON.stringify(est); est = v; await pegaFotos(CODE);
    if (chaveJ() !== ult) tela(); else if (mudou) parcial();
  } catch (e) { m.innerHTML = `<div class="card">${erro(e.message)}</div>`; }
  timer = setTimeout(ciclo, 3000);
}
const comandoRodada = () => igual(EU.nome, est.mestreRodada) && est.fase !== 'espera';
const escolhoAgora = () => igual(EU.nome, est.mestre) && (est.fase === 'espera' || est.fase === 'resultado');
const chaveJ = () => est ? [est.fase, est.rodada, est.palavra, est.mestre, est.mestreRodada, est.meu && est.meu.txt, est.meuVoto, comandoRodada() && est.fase === 'escrita' ? est.enviaram.join(',') : '', comandoRodada() && est.fase === 'votacao' ? est.votaram.length : ''].join('|') : '';
function parcial() { const r = $('roda'); if (r) r.innerHTML = roda(); const p = $('plac'); if (p) p.innerHTML = placar(); const c = $('cont'); if (c) c.textContent = contTxt(); }
const contTxt = () => { const t = (est.roda || []).length - 1, n = est.fase === 'escrita' ? est.enviaram.length : est.votaram.length; return est.fase === 'escrita' ? `${n} de ${Math.max(t, 0)} já mandaram` : `${n} de ${Math.max(t, 0)} já votaram`; };

// a roda: as pessoas em círculo, na ordem em que a vez passa (sentido anti-horário)
function roda() {
  const r = C.arrumar || est.roda || [], n = r.length; if (!n) return '<p class="note">Ninguém entrou ainda.</p>';
  const R = n < 5 ? 92 : 110, W = 2 * R + 90;
  const itens = r.map((nome, i) => {
    const a = (-90 - i * 360 / n) * Math.PI / 180, x = W / 2 + R * Math.cos(a), y = W / 2 + R * Math.sin(a);
    const ok = est.fase === 'escrita' ? est.enviaram.some(z => igual(z, nome)) : est.fase === 'votacao' ? est.votaram.some(z => igual(z, nome)) : false;
    const cmd = est.fase === 'espera' || est.fase === 'resultado' ? igual(nome, est.mestre) : igual(nome, est.mestreRodada);
    return `<div class="rp ${C.arrumar && C.sel === i ? 'sel' : ''}" data-rp="${i}" style="left:${x}px;top:${y}px">${cmd ? '<span class="coroa">♛</span>' : ''}${av(nome, ok ? '<i>✓</i>' : '')}<span>${esc(nome)}${igual(nome, EU.nome) ? ' (você)' : ''}</span></div>`;
  }).join('');
  return `<div class="circ" style="width:${W}px;height:${W}px"><div class="seta">↺<small>a vez passa<br>pra esquerda</small></div>${itens}</div>`;
}
function mestreTxt() { return est.fase === 'espera' || est.fase === 'resultado' ? est.mestre : est.mestreRodada; }

function tela() {
  ult = chaveJ(); cab(est.nome, `grupo ${CODE}${est.rodada ? ' · rodada ' + est.rodada : ''}`);
  const ta = $('def'); if (ta) rascunho = ta.value;
  const f = est.fase, eu = EU;
  let h = `<div class="card"><div class="row" style="flex-wrap:nowrap"><div style="flex:none">${av(eu.nome)}</div><div style="flex:1"><b>${esc(eu.nome)}</b><br><button class="lnk" id="trocar" style="min-height:28px;font-size:14px">trocar nome ou foto</button></div><button class="lnk" id="volta" style="font-size:14px">início</button></div></div>`;
  // resultado da rodada que acabou
  if (f === 'resultado') {
    if (igual(eu.nome, est.mestreRodada)) h += `<div class="card">${verdade()}${Object.values((est.resultado || {}).quem || {}).length && !Object.values(est.resultado.quem).includes('R') ? '<p style="text-align:center;margin:0 0 8px"><b>Ninguém achou a verdadeira: você ganhou +3!</b></p>' : ''}${desmasc()}</div><div class="card">${pontosLista()}</div><div class="card"><h3>Quem votou em quem</h3>${resumo()}</div>`;
    else {
      const r = est.resultado || {}, quem = r.quem || {}, pts = pontosRodada(), k = Object.keys(pts).find(n => igual(n, eu.nome)), meus = k ? pts[k] : 0;
      const vk = Object.keys(quem).find(n => igual(n, eu.nome)), caiu = est.meu ? Object.keys(quem).filter(v => quem[v] === est.meu.id).length : 0;
      h += `<div class="card">${verdade()}</div><div class="card pts"><p style="margin:0">Nesta rodada você fez</p><div class="grande pula">+${meus}</div><p style="margin:0">${vk && quem[vk] === 'R' ? 'Acertou a verdadeira (+2)' : vk ? 'Não acertou a verdadeira' : 'Não votou'}${est.meu ? ` · ${caiu} ${caiu === 1 ? 'pessoa caiu' : 'pessoas caíram'} na sua (+${caiu})` : ''}</p></div>
      <div class="card">${desmasc()}<details style="margin-top:12px"><summary>ver todas as definições</summary>${resumo()}</details></div><div class="card">${pontosLista()}</div>`;
    }
  }
  // escolher a palavra (quem comanda a próxima)
  if (escolhoAgora()) h += escolha();
  else if (f === 'espera' || f === 'resultado') h += `<div class="card" style="text-align:center"><p class="tit" style="margin:4px 0 0">Rodada ${est.rodada + 1}</p><div class="bola">${olhoG(100, '#FFD23F', true)}</div><p style="font:600 19px JotaCurva,Unbounded,sans-serif;margin:22px 0 6px">${esc(est.mestre)} está escolhendo a palavra…</p><p class="note" style="margin:0 0 6px">não espia. o olho está fechado.</p></div>`;
  // rodada andando: quem comanda
  if (comandoRodada() && f === 'escrita') h += `<div class="card"><div style="text-align:center">${olhoG(54, '#4FE0B6')}</div><p class="note" style="margin:2px 0 0;text-align:center">você comanda esta rodada. a palavra secreta é</p><div class="word">${esc(est.palavra)}</div><p style="text-align:center;margin:0"><b id="cont">${contTxt()}</b></p>
    <details style="margin-top:10px"><summary>ver as que chegaram</summary>${(est.defs || []).map(d => `<div class="pl"><div style="flex:1"><b style="font-size:15px;margin:0">${esc(d.nome)}</b><br><span style="font-size:15px">${esc(d.txt)}</span></div><button data-tirar="${d.id}" style="min-height:36px;font-size:13px">tirar</button></div>`).join('') || '<p class="note">Nenhuma ainda.</p>'}</details>
    <details><summary>alguém sem celular? escreve aqui</summary><input id="an" placeholder="nome" style="margin-top:8px"><textarea id="at" placeholder="definição inventada" style="margin-top:8px;min-height:80px"></textarea><button id="aok" style="margin-top:8px">Adicionar</button></details>
    <button class="pri" id="fvot" style="width:100%;margin-top:12px" ${(est.defs || []).length ? '' : 'disabled'}>Fechar e abrir a votação</button></div>`;
  if (comandoRodada() && f === 'votacao') { const r = est.resultado || { votos: {}, autores: {} }; h += `<div class="card"><div style="text-align:center">${olhoG(54, '#4FE0B6')}</div><p class="note" style="margin:2px 0 0;text-align:center">você comanda esta rodada. a palavra secreta é</p><div class="word">${esc(est.palavra)}</div><p style="text-align:center;margin:0"><b id="cont">${contTxt()}</b></p>${est.opcoes.map((o, i) => { const n = r.votos[o.id] || 0; return `<div class="op ${o.id === 'R' ? 'real' : ''}" style="cursor:default"><b>${String.fromCharCode(65 + i)}</b>${esc(o.txt)}<br><small class="note">${o.id === 'R' ? '✅ a verdadeira (só você vê)' : esc(r.autores[o.id] || '')} · ${n} voto${n === 1 ? '' : 's'}</small></div>`; }).join('')}<button class="pri" id="fres" style="width:100%;margin-top:8px">Mostrar resultado</button><button class="lnk" id="fvolt">‹ voltar pra escrita</button></div>`; }
  // rodada andando: quem joga
  if (!comandoRodada() && (f === 'escrita' || f === 'votacao')) {
    h += `<div class="card"><div style="text-align:center">${olhoG(54, '#4FE0B6')}</div><p class="note" style="margin:2px 0 0;text-align:center">a palavra secreta é</p><div class="word">${esc(est.palavra)}</div><p class="note" style="text-align:center;margin:0">♛ ${esc(est.mestreRodada)} comanda</p>`;
    if (f === 'escrita') h += `<label for="def" style="color:var(--sol)">Invente uma mentira convincente</label><textarea id="def" maxlength="400" placeholder="Ex.: Substantivo masculino. Utensílio usado para…">${esc(rascunho || (est.meu ? est.meu.txt : ''))}</textarea><p class="note" style="margin:6px 0 0">dica: comece com "s. m." e ninguém desconfia.</p><button id="enviar" style="width:100%;margin-top:10px;background:var(--sol);color:var(--bg)">${est.meu ? 'Enviar de novo' : 'Enviar em segredo'}</button>${est.meu ? '<p class="note">✓ Sua definição está guardada em segredo. Dá pra mudar até a votação abrir.</p>' : ''}`;
    else { const meuId = est.meu && est.meu.id, anima = C.virou !== est.rodada; C.virou = est.rodada; let n = 0; h += `<p style="margin:12px 0 0;text-align:center;font:600 18px JotaCurva,Unbounded,sans-serif">Qual é a verdadeira?</p><p class="note" style="text-align:center;margin:2px 0 6px">uma delas não é mentira. toque pra votar${est.meuVoto ? ' (dá pra trocar)' : ''}.</p>` + est.opcoes.map((o, i) => o.id === meuId ? '' : `<button class="op ${est.meuVoto === o.id ? 'on' : ''} ${anima ? 'vira' : ''}" style="${anima ? `animation-delay:${(n++) * .35}s` : ''}" data-id="${o.id}"><b>${String.fromCharCode(65 + i)}</b>${esc(o.txt)}</button>`).join('') + (est.meuVoto ? '<p class="note">✓ Voto registrado.</p>' : ''); }
    h += `</div>`;
  }
  // a roda, o convite e o placar
  const dono = souDono();
  h += `<div class="card"><h3>A roda</h3><p class="note" style="margin:2px 0 0">${C.arrumar ? 'Toque em duas pessoas pra trocar de lugar. Deixe igual a como vocês estão sentados.' : `♛ ${esc(mestreTxt())} comanda. A vez passa no sentido anti-horário.`}</p><div id="roda">${roda()}</div>
  ${dono ? (C.arrumar ? `<div class="row"><button class="pri" id="rok" style="flex:1">Pronto</button><button id="rcan">Cancelar</button></div>` : `<div class="row"><button id="rarr" style="flex:1">Arrumar a roda</button>${f === 'espera' || f === 'resultado' ? '<button id="rpul">Pular a vez</button>' : ''}</div>`) : ''}</div>
  <div class="card"><div class="row" style="flex-wrap:nowrap">${gfoto()}<div><b>${esc(est.nome)}</b><br><span class="note">código ${CODE}</span></div></div>
  <div class="row" style="margin-top:12px"><a class="nwa" style="flex:1" target="_blank" href="https://wa.me/?text=${encodeURIComponent(`Bora jogar Dicionário no grupo "${est.nome}"! Entra aqui: ${link(CODE)}`)}">Chamar no WhatsApp</a><button id="cop">Copiar link</button></div></div>
  <div class="card" id="plac">${placar()}</div>${dono && f === 'resultado' && Object.keys(est.placar || {}).length ? '<button class="lnk" id="zerar">zerar placar</button>' : ''}`;
  m.innerHTML = h; bind();
}
function escolha() {
  const W = C.cand;
  let h = `<div class="card"><b>${est.rodada ? 'Sua vez! Escolha a palavra da próxima rodada' : 'Você comanda a primeira rodada. Escolha a palavra'}</b>
  <div class="row" style="margin-top:8px;flex-wrap:nowrap"><button class="pri" id="dliv" style="flex:1">Ver dicionário</button><button class="pri" id="drol" style="flex:1">5 palavras aleatórias</button></div>
  <div class="row" style="margin-top:8px;flex-wrap:nowrap"><input id="dq" placeholder="ou vá direto pra uma palavra" value="${esc(C.q)}"><button id="dir">Ir</button></div><p class="note" id="dmsg" style="margin:6px 0 0">${esc(C.titulo)}</p>`;
  if (C.modo === 'livro' && C.livro) h += `<div class="dletras">${'ABCDEFGHIJLMNOPQRSTUVXZ'.split('').map(l => `<button data-letra="${l}">${l}</button>`).join('')}</div><button class="lnk" id="dant">‹ palavras antes</button><div style="border-top:1px solid var(--line)">${C.livro.itens.map(w => `<div class="dent ${W && W.palavra === w.palavra ? 'on' : ''}"><div><b>${esc(w.palavra)}</b>${w.classe ? ` <i>${esc(w.classe)}</i>` : ''}<br><span>${esc(w.def)}</span></div><button data-usarl="${w.id}">${W && W.palavra === w.palavra ? '✓' : 'Usar'}</button></div>`).join('')}</div><button id="dmais" style="width:100%;margin-top:8px">mais palavras ›</button>`;
  if (C.modo === 'roleta') h += C.lista.map((w, i) => `<div class="card" style="background:var(--bg);margin:10px 0 0"><div class="word" style="font-size:28px;text-align:left">${esc(w.palavra)}</div>${olho((w.classe ? `<i>${esc(w.classe)}</i> ` : '') + esc(w.def))}<button data-usar="${i}" style="margin-top:8px">${W && W.palavra === w.palavra ? '✓ escolhida' : 'Usar esta'}</button></div>`).join('');
  h += `</div>`;
  if (W) h += `<div class="card esc"><span class="note">Escolhida</span><div class="word" style="font-size:30px;text-align:left;margin:2px 0">${esc(W.palavra)}</div>${olho(esc(W.def))}<button class="pri" id="comecar" style="width:100%;margin-top:10px">Começar a rodada ${est.rodada + 1}</button></div>`;
  return h;
}
function bind() {
  const on = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
  const cmd = async (tool, inp, b) => { if (b) b.disabled = true; try { est = await api(tool, Object.assign(cred(), inp || {})); tela(); } catch (e) { if (b) b.disabled = false; alert(e.message); } };
  on('trocar', () => cadastro(CODE)); on('volta', () => ir(''));
  on('cop', async () => { try { await navigator.clipboard.writeText(link(CODE)); $('cop').textContent = 'Copiado ✓'; } catch (e) { prompt('Copie o link:', link(CODE)); } });
  // escrever e votar
  on('enviar', async e => { const t = $('def').value.trim(); if (!t) return; e.target.disabled = true; e.target.textContent = 'Enviando…'; try { est = await api('dic_enviar', { s: CODE, nome: EU.nome, txt: t }); rascunho = ''; tela(); } catch (x) { e.target.disabled = false; e.target.textContent = 'Enviar'; alert(x.message); } });
  m.querySelectorAll('.op[data-id]').forEach(b => b.onclick = async () => { b.disabled = true; try { est = await api('dic_votar', { s: CODE, nome: EU.nome, id: b.dataset.id }); tela(); } catch (e) { b.disabled = false; alert(e.message); } });
  // comandar a rodada
  on('fvot', e => cmd('dic_fase', { fase: 'votacao' }, e.target));
  on('fres', e => cmd('dic_fase', { fase: 'resultado' }, e.target));
  on('fvolt', e => cmd('dic_fase', { fase: 'escrita' }, e.target));
  on('zerar', e => { if (confirm('Zerar o placar do grupo?')) cmd('dic_zerar', {}, e.target); });
  on('aok', e => { const n = $('an').value.trim(), t = $('at').value.trim(); if (n && t) cmd('dic_add', { quem: n, txt: t }, e.target); });
  m.querySelectorAll('[data-tirar]').forEach(b => b.onclick = () => cmd('dic_tirar', { id: b.dataset.tirar }, b));
  // a roda
  on('rarr', () => { C.arrumar = (est.roda || []).slice(); C.sel = null; tela(); });
  on('rcan', () => { C.arrumar = null; tela(); });
  on('rok', e => { const o = C.arrumar; C.arrumar = null; cmd('dic_roda', { ordem: o }, e.target); });
  on('rpul', e => { if (confirm(`Pular a vez de ${est.mestre}?`)) cmd('dic_pular', {}, e.target); });
  m.querySelectorAll('[data-rp]').forEach(d => d.onclick = () => { if (!C.arrumar) return; const i = +d.dataset.rp; if (C.sel == null) C.sel = i; else { const a = C.arrumar;[a[C.sel], a[i]] = [a[i], a[C.sel]]; C.sel = null; } $('roda').innerHTML = roda(); bind(); });
  // escolher a palavra
  const msg = t => { const e = $('dmsg'); if (e) e.textContent = t; };
  const redes = () => { const y = window.scrollY; tela(); window.scrollTo(0, y); };
  const livro = async (inp, modo) => {
    msg('Abrindo o livro…');
    try { const r = await api('dic_livro', inp); if (modo === 'mais') { C.livro.itens = C.livro.itens.concat(r.itens); C.livro.fim = r.fim; } else if (modo === 'antes') { C.livro.itens = r.itens.concat(C.livro.itens); C.livro.ini = r.ini; } else C.livro = r; C.modo = 'livro'; const it = C.livro.itens; C.titulo = it.length ? `Do "${it[0].palavra}" ao "${it[it.length - 1].palavra}"` : 'Não achei palavras aí.'; }
    catch (e) { C.titulo = 'Erro: ' + e.message; }
    modo ? redes() : tela();
  };
  on('dliv', () => { const L = 'abcdefghijlmnoprstuv'; livro({ de: L[Math.floor(Math.random() * L.length)] }); });
  on('dir', () => { C.q = $('dq').value.trim(); if (C.q) livro({ de: C.q.toLowerCase() }); });
  on('dmais', () => livro({ id: C.livro.fim }, 'mais'));
  on('dant', () => livro({ id: C.livro.ini, dir: -1 }, 'antes'));
  on('drol', async () => { msg('Sorteando…'); try { C.lista = await api('dic_rand', { n: 5 }); C.modo = 'roleta'; C.titulo = '5 palavras aleatórias'; } catch (e) { C.titulo = 'Erro: ' + e.message; } tela(); });
  m.querySelectorAll('[data-letra]').forEach(b => b.onclick = () => livro({ de: b.dataset.letra.toLowerCase() }));
  m.querySelectorAll('[data-usarl]').forEach(b => b.onclick = () => { C.cand = C.livro.itens.find(w => String(w.id) === b.dataset.usarl); redes(); });
  m.querySelectorAll('[data-usar]').forEach(b => b.onclick = () => { C.cand = C.lista[+b.dataset.usar]; redes(); });
  on('comecar', async e => { const w = C.cand; e.target.disabled = true; try { est = await api('dic_nova', Object.assign(cred(), { palavra: w.palavra, def: w.def })); Object.assign(C, { cand: null, modo: '', livro: null, lista: [], titulo: '' }); tela(); window.scrollTo(0, 0); } catch (x) { e.target.disabled = false; alert(x.message); } });
}

// ============ navegação ============
function ir(h) { location.hash = h; }
function rota() {
  const h = location.hash.slice(1);
  if (h === 'criar') criar(); else if (h === 'participar') participar(); else if (h === 'historico') historico();
  else if (/^[gj]=[A-Z]{4}$/.test(h)) jogar(h.slice(2));
  else inicio();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', rota);
if (DEMO) $('demo').hidden = false;
const S0 = (Q.get('s') || '').toUpperCase().replace(/[^A-Z]/g, '');
if (S0 && !location.hash) { history.replaceState(null, '', location.pathname + (DEMO ? '?demo' : '') + '#j=' + S0); }
rota();

// ============ demonstração (sem servidor) ============
function mock(tool, i) {
  const PAL = [['abantesma', 's. m.', 'Fantasma, assombração.'], ['alcaçuz', 's. m.', 'Planta cuja raiz adocicada é usada em doces e remédios.'], ['alfarrábio', 's. m.', 'Livro antigo, muito usado ou de pouco valor.'], ['algaravia', 's. f.', 'Linguagem confusa, difícil de entender; falatório.'], ['almocreve', 's. m.', 'Quem conduz animais de carga; tropeiro.'], ['azáfama', 's. f.', 'Grande pressa; correria, lufa-lufa.'], ['bafafá', 's. m.', 'Confusão, tumulto, briga.'], ['balbúrdia', 's. f.', 'Desordem barulhenta; confusão.'], ['barafunda', 's. f.', 'Mistura desordenada de pessoas ou coisas.'], ['bruaca', 's. f.', 'Saco ou mala de couro para levar carga no lombo de animais.'], ['cafundó', 's. m.', 'Lugar muito afastado e de difícil acesso.'], ['calhamaço', 's. m.', 'Livro grande e volumoso.'], ['candonga', 's. f.', 'Contrabando; comércio ilegal.'], ['chinfrim', 'adj.', 'De pouco valor; reles, ordinário.'], ['ciciar', 'v.', 'Falar baixinho; sussurrar.'], ['coruscante', 'adj.', 'Que brilha intensamente; reluzente.'], ['dédalo', 's. m.', 'Labirinto; lugar de caminhos confusos.'], ['defenestrar', 'v.', 'Atirar alguém ou algo pela janela.'], ['empáfia', 's. f.', 'Orgulho vazio; arrogância.'], ['estapafúrdio', 'adj.', 'Extravagante, esquisito, disparatado.'], ['estrídulo', 'adj.', 'Que produz som agudo e penetrante.'], ['fanfarrão', 's. m.', 'Quem conta vantagens; valentão de palavras.'], ['filáucia', 's. f.', 'Presunção; amor-próprio exagerado.'], ['gambiarra', 's. f.', 'Improviso; extensão elétrica puxada de modo irregular.'], ['garrancho', 's. m.', 'Letra mal feita, difícil de ler.'], ['gáudio', 's. m.', 'Alegria, júbilo.'], ['idiossincrasia', 's. f.', 'Característica própria de cada pessoa.'], ['impávido', 'adj.', 'Que não tem medo; destemido.'], ['inefável', 'adj.', 'Que não se pode exprimir com palavras.'], ['jaez', 's. m.', 'Enfeite dos arreios do cavalo; tipo, qualidade.'], ['jeremiada', 's. f.', 'Lamentação exagerada e insistente.'], ['lhaneza', 's. f.', 'Franqueza, sinceridade, amabilidade no trato.'], ['lufa-lufa', 's. f.', 'Pressa, correria.'], ['mequetrefe', 's. m.', 'Pessoa intrometida; sujeito sem importância.'], ['mofino', 'adj.', 'Infeliz, desgraçado; mesquinho.'], ['muxoxo', 's. m.', 'Estalo com a língua em sinal de desdém ou enfado.'], ['nefelibata', 'adj.', 'Que vive nas nuvens; sonhador.'], ['obnubilar', 'v.', 'Escurecer; turvar o entendimento.'], ['opróbrio', 's. m.', 'Desonra, vergonha pública.'], ['pachorra', 's. f.', 'Falta de pressa; paciência, lentidão.'], ['pândega', 's. f.', 'Farra, festa animada.'], ['patuscada', 's. f.', 'Festança com comida e bebida.'], ['pechisbeque', 's. m.', 'Liga metálica que imita ouro; coisa falsa.'], ['peremptório', 'adj.', 'Decisivo, que não admite contestação.'], ['quiproquó', 's. m.', 'Confusão de uma coisa por outra; mal-entendido.'], ['rabugento', 'adj.', 'Mal-humorado, resmungão.'], ['rocambolesco', 'adj.', 'Cheio de peripécias complicadas.'], ['sapiência', 's. f.', 'Sabedoria.'], ['soçobrar', 'v.', 'Afundar, naufragar; fracassar.'], ['supimpa', 'adj.', 'Ótimo, excelente.'], ['tartamudo', 'adj.', 'Gago.'], ['tergiversar', 'v.', 'Fugir do assunto; usar evasivas.'], ['trapizonga', 's. f.', 'Coisa complicada; geringonça.'], ['ubíquo', 'adj.', 'Que está em toda parte.'], ['vicissitude', 's. f.', 'Mudança; revés, contratempo.'], ['xaropada', 's. f.', 'Coisa enfadonha, chata.'], ['zanzar', 'v.', 'Andar à toa, vagar.'], ['zarolho', 'adj.', 'Vesgo; que enxerga de um olho só.'], ['zunzunzum', 's. m.', 'Boato, falatório.']].map((p, k) => ({ id: k + 1, palavra: p[0], classe: p[1], def: p[2] }));
  const BOT = [['Bia', '#2f5fb3', ['Pequeno vaso de barro usado para guardar sementes.', 'Dança de roda típica do interior.', 'Tipo de pássaro que canta ao entardecer.']], ['Téo', '#25633c', ['Ferramenta antiga de marceneiro.', 'Pessoa que acorda muito cedo.', 'Doce feito com casca de laranja.']], ['Lu', '#c0407a', ['Vento frio que sopra nas serras.', 'Peça de roupa usada em festas religiosas.', 'Nome popular de um peixe de rio.']]];
  const sem = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (tool === 'dic_rand') return PAL.slice().sort(() => Math.random() - .5).slice(0, i.n || 5);
  if (tool === 'dic_livro') { let ini; if (i.id) ini = i.dir === -1 ? Math.max(1, i.id - 20) : i.id; else { const k = PAL.findIndex(w => sem(w.palavra) >= sem(i.de || 'a')); ini = k < 0 ? PAL.length : k + 1; } const it = PAL.slice(ini - 1, ini - 1 + 20); return { itens: i.dir === -1 ? PAL.slice(ini - 1, i.id - 1) : it, ini, fim: ini + 20 }; }
  const db = ls.get('dicdemo_db', {}), salva = () => ls.set('dicdemo_db', db);
  const ig = (x, y) => String(x || '').toLowerCase() === String(y || '').toLowerCase();
  const prox = s => { const k = s.roda.findIndex(n => ig(n, s.mestre)); return s.roda[(k + 1) % s.roda.length]; };
  const pontua = s => { s.defs.forEach(d => { if (!(d.nome in s.placar)) s.placar[d.nome] = 0; }); Object.entries(s.votos).forEach(([n, id]) => { if (!(n in s.placar)) s.placar[n] = 0; if (id === 'R') s.placar[n] += 2; else { const d = s.defs.find(x => x.id === id); if (d && d.nome !== n) s.placar[d.nome] = (s.placar[d.nome] || 0) + 1; } }); const vs = Object.values(s.votos); if (vs.length && !vs.includes('R') && s.mestreRodada) s.placar[s.mestreRodada] = (s.placar[s.mestreRodada] || 0) + 3; };
  const nova = (s, w) => { s.t = Date.now(); s.mestreRodada = s.mestre; s.rodada++; s.fase = 'escrita'; s.palavra = w.palavra; s.real = w.def; s.defs = []; s.votos = {}; s.ordem = []; s.palavras.push(w.palavra); };
  if (tool === 'dic_criar') { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c = ''; for (let k = 0; k < 4; k++) c += L[Math.floor(Math.random() * L.length)]; db[c] = { code: c, nome: i.nome, chave: 'demo' + c, criado: Date.now(), atualizado: Date.now(), foto: i.foto, roda: [], mestre: '', mestreRodada: '', toks: {}, rodada: 0, fase: 'espera', palavra: '', real: '', defs: [], votos: {}, placar: {}, ordem: [], prox: 1, jogadores: {}, avv: 1, palavras: [], fotos: {}, t: Date.now() }; salva(); return Object.assign(visao(db[c], null, true), { chave: 'demo' + c }); }
  if (tool === 'dic_hist') return (i.codes || []).filter(c => db[c]).map(c => { const s = db[c]; return { code: c, nome: s.nome, foto: s.foto, atualizado: s.atualizado, rodada: s.rodada, placar: s.placar, palavras: s.palavras }; });
  const s = db[String(i.s || '').toUpperCase()]; if (!s) throw new Error('Grupo não encontrado. Confira o código ou o link.');
  // os jogadores de mentira entram na roda, escrevem, votam e comandam sozinhos com o passar do tempo
  const dt = (Date.now() - s.t) / 1000, bots = BOT.map(b => b[0]);
  if (s.roda.length) BOT.forEach(([n, cor, defs], k) => {
    if (dt > 2 + k * 2 && !s.jogadores[n.toLowerCase()]) { s.jogadores[n.toLowerCase()] = { nome: n, cor, f: false }; s.roda.push(n); }
    if (!s.jogadores[n.toLowerCase()] || ig(n, s.mestreRodada)) return;
    if (s.fase === 'escrita' && dt > 5 + k * 4 && !s.defs.some(d => d.nome === n)) s.defs.push({ id: 'd' + (s.prox++), nome: n, txt: defs[(s.rodada + k) % defs.length] });
    if (s.fase === 'votacao' && dt > 3 + k * 3 && !s.votos[n]) { const op = s.ordem.filter(id => (s.defs.find(d => d.id === id) || {}).nome !== n); s.votos[n] = op[Math.floor(Math.random() * op.length)]; }
  });
  if (bots.includes(s.mestre) && (s.fase === 'espera' || s.fase === 'resultado') && dt > 8) nova(s, PAL[Math.floor(Math.random() * PAL.length)]);
  else if (bots.includes(s.mestreRodada) && s.fase === 'escrita' && (s.defs.length >= s.roda.length - 1 || dt > 45) && s.defs.length) { s.t = Date.now(); s.ordem = s.defs.map(d => d.id).concat(['R']).sort(() => Math.random() - .5); s.votos = {}; s.fase = 'votacao'; }
  else if (bots.includes(s.mestreRodada) && s.fase === 'votacao' && (Object.keys(s.votos).length >= s.roda.length - 1 || dt > 45)) { s.t = Date.now(); pontua(s); s.fase = 'resultado'; s.mestre = prox(s); }
  const fim = r => { s.atualizado = Date.now(); salva(); return r; };
  const nome = String(i.nome || '').trim(), tokOk = nome && s.toks[nome.toLowerCase()] === i.tok;
  if (tool === 'dic_ver') return fim(visao(s, nome, tokOk && (ig(nome, s.mestreRodada) || ig(nome, s.mestre))));
  if (tool === 'dic_fotos') { const o = Object.assign({}, s.fotos); if (s.foto) o.__grupo = s.foto; return o; }
  if (/^dic_(add|tirar|fase|nova|zerar|roda|pular)$/.test(tool)) {
    const dono = i.chave === s.chave, daRodada = tokOk && ig(nome, s.mestreRodada), proximo = tokOk && ig(nome, s.mestre);
    if (tool === 'dic_nova' ? !(proximo || dono) : /^dic_(roda|zerar)$/.test(tool) ? !dono : tool === 'dic_pular' ? !(dono || proximo) : !(daRodada || dono)) throw new Error('Agora quem comanda é outra pessoa.');
    if (tool === 'dic_add') { const q = String(i.quem || '').trim(); if (!s.jogadores[q.toLowerCase()]) s.jogadores[q.toLowerCase()] = { nome: q, cor: '#7a6250', f: false }; s.defs.push({ id: 'd' + (s.prox++), nome: q, txt: i.txt }); }
    if (tool === 'dic_tirar') s.defs = s.defs.filter(d => d.id !== i.id);
    if (tool === 'dic_fase') { s.t = Date.now(); if (i.fase === 'votacao') { s.ordem = s.defs.map(d => d.id).concat(['R']).sort(() => Math.random() - .5); s.votos = {}; s.fase = 'votacao'; } else if (i.fase === 'resultado') { pontua(s); s.fase = 'resultado'; s.mestre = prox(s); } else { s.fase = 'escrita'; s.votos = {}; } }
    if (tool === 'dic_nova') nova(s, i);
    if (tool === 'dic_zerar') s.placar = {};
    if (tool === 'dic_roda') s.roda = i.ordem;
    if (tool === 'dic_pular') { s.mestre = prox(s); s.t = Date.now(); }
    return fim(visao(s, nome, true));
  }
  if (!nome) throw new Error('Escreve seu nome.');
  if (tool === 'dic_entrar') { const k = nome.toLowerCase(); if (s.toks[k] && s.toks[k] !== i.tok) throw new Error('Já tem alguém com esse nome no grupo. Escolha outro.'); const tok = s.toks[k] || ('t' + Math.random()).slice(2, 12); s.toks[k] = tok; if (i.antigo && !ig(i.antigo, nome)) { s.roda = s.roda.map(n => ig(n, i.antigo) ? nome : n); if (ig(s.mestre, i.antigo)) s.mestre = nome; } s.jogadores[k] = { nome, cor: i.cor, f: !!i.foto }; if (i.foto) { s.fotos[nome] = i.foto; s.avv++; } if (!s.roda.some(n => ig(n, nome))) s.roda.push(nome); if (!s.mestre) { s.mestre = nome; s.t = Date.now(); } return fim(Object.assign(visao(s, nome, false), { tok })); }
  if (tool === 'dic_enviar') { if (s.fase !== 'escrita') throw new Error('As definições já foram fechadas.'); const d = s.defs.find(x => x.nome.toLowerCase() === nome.toLowerCase()); if (d) d.txt = i.txt; else s.defs.push({ id: 'd' + (s.prox++), nome, txt: i.txt }); }
  if (tool === 'dic_votar') { if (s.fase !== 'votacao') throw new Error('A votação não está aberta.'); s.votos[nome] = i.id; }
  return fim(visao(s, nome, false));
  function visao(s, nome, tudo) {
    const v = { code: s.code, nome: s.nome, roda: s.roda, mestre: s.mestre, mestreRodada: s.mestreRodada, rodada: s.rodada, fase: s.fase, palavra: s.palavra, placar: s.placar, enviaram: s.defs.map(d => d.nome), votaram: Object.keys(s.votos), jogadores: Object.values(s.jogadores), avv: s.avv };
    if (nome) { const mm = s.defs.find(d => d.nome.toLowerCase() === nome.toLowerCase()); v.meu = mm ? { id: mm.id, txt: mm.txt } : null; v.meuVoto = s.votos[nome] || null; }
    if (s.fase === 'votacao' || s.fase === 'resultado') v.opcoes = s.ordem.map(id => ({ id, txt: id === 'R' ? s.real : (s.defs.find(d => d.id === id) || {}).txt }));
    if (s.fase === 'resultado' || tudo) { const cont = {}; Object.values(s.votos).forEach(id => cont[id] = (cont[id] || 0) + 1); v.resultado = { real: s.real, votos: cont, autores: Object.fromEntries(s.defs.map(d => [d.id, d.nome])), quem: s.votos }; }
    if (tudo) v.defs = s.defs;
    return JSON.parse(JSON.stringify(v));
  }
}
