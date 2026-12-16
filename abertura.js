// Abertura do Celeste: a ilustração aparece sem a cobra; ela entra pelo canto e se enrola no vaso até chegar na pose do desenho.
(function () {
  if (/[?&]ervas/.test(location.search)) return;
  const FUNDO = 'rgb(59,36,24)';
  const ov = document.createElement('div');
  ov.id = 'abertura';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:' + FUNDO + ';transition:opacity .7s ease;touch-action:none';
  const cv = document.createElement('canvas');
  cv.style.cssText = 'width:100%;height:100%;display:block';
  ov.appendChild(cv);
  document.documentElement.appendChild(ov);
  const ctx = cv.getContext('2d');
  let fim = false;
  const fechar = toque => {
    if (fim) return; fim = true;
    if (toque) { ov.remove(); return; }            // um toque: some na hora
    ov.style.opacity = '0';
    setTimeout(() => ov.remove(), 750);
  };
  ov.addEventListener('pointerdown', () => fechar(true));
  setTimeout(() => fechar(true), 16000);
  const img = src => new Promise((ok, er) => { const i = new Image(); i.onload = () => ok(i); i.onerror = er; i.src = src; });

  Promise.all([img('cena.jpg'), img('ilustracao.jpg'), img('cabeca-ilu.png'), img('grao.png'), fetch('cobra-ilu.json').then(r => r.json())]).then(([cena, orig, cab, grao, C]) => {
    if (fim) return;
    const IW = 792, IH = 1112, QUADRO = [63, 57, 730, 1048], RECORTE = [21, 13, 772, 1094]; // RECORTE: a ilustração sem a margem branca da foto  // área de dentro da moldura
    const cor = a => 'rgb(' + a.join(',') + ')';
    const LAR = cor(C.cor.laranja), BRA = cor(C.cor.branco), PRE = cor(C.cor.preto);
    const N = C.x.length, LP = N - 1, XL = C.x[LP], YL = C.y[LP], SEND = C.send, R = C.r;
    let dx = C.x[0] - C.x[8], dy = C.y[0] - C.y[8]; const dn = Math.hypot(dx, dy); dx /= dn; dy /= dn;
    const pt = u => {
      if (u < 0) return [C.x[0] - u * dx, C.y[0] - u * dy, 1];
      if (u >= LP) return [XL, YL - (u - LP), 1];
      const i = Math.floor(u), t = u - i, j = Math.min(i + 1, LP);
      return [C.x[i] + (C.x[j] - C.x[i]) * t, C.y[i] + (C.y[j] - C.y[i]) * t, C.f.charCodeAt(i) === 49 ? 1 : 0];
    };
    const VASO = new Path2D(); for (let i = 0; i < C.vaso.length; i += 2) i ? VASO.lineTo(C.vaso[i], C.vaso[i + 1]) : VASO.moveTo(C.vaso[i], C.vaso[i + 1]); VASO.closePath();
    const LW = 46, CAUDA = 150;
    const larg = s => s < CAUDA ? Math.max(2, LW * Math.pow(s / CAUDA, 0.7)) : LW;
    let vw, vh, esc, ox, oy, dpr;
    const off = document.createElement('canvas'), oc = off.getContext('2d');
    let padrao;
    const medir = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      vw = innerWidth; vh = innerHeight;
      cv.width = off.width = Math.round(vw * dpr); cv.height = off.height = Math.round(vh * dpr);
      const rw = RECORTE[2] - RECORTE[0], rh = RECORTE[3] - RECORTE[1];
      esc = Math.min(vw / rw, vh / rh); ox = (vw - rw * esc) / 2 - RECORTE[0] * esc; oy = (vh - rh * esc) / 2 - RECORTE[1] * esc;
      padrao = oc.createPattern(grao, 'repeat');
    };
    medir(); addEventListener('resize', medir);
    const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tracar = (c, d, camada, s0, s1, w, passo) => {
      c.beginPath(); let ab = false, n = 0;
      for (let s = s0; s <= s1 + 0.01; s += passo) {
        const p = pt(d + Math.min(s, s1));
        if (p[2] === camada) { ab ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); ab = true; n++; } else ab = false;
      }
      if (n) { c.lineWidth = w; c.stroke(); }
    };
    const cobra = (d, camada) => {
      const c = oc;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, off.width, off.height);
      c.setTransform(esc * dpr, 0, 0, esc * dpr, ox * dpr, oy * dpr);
      c.beginPath(); c.rect(QUADRO[0], QUADRO[1], QUADRO[2] - QUADRO[0], QUADRO[3] - QUADRO[1]); c.clip();
      c.lineJoin = 'round';
      // contorno preto e miolo laranja, com a cauda afinando
      for (const [cl, menos] of [[PRE, 0], [LAR, 7]]) {
        c.strokeStyle = cl; c.lineCap = 'round';
        for (let s = 0; s < CAUDA; s += 3) {
          const a = pt(d + s), b = pt(d + s + 3);
          if (a[2] !== camada) continue;
          c.lineWidth = Math.max(0.5, larg(s + 1.5) - menos * Math.min(1, s / 40));
          c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        }
        tracar(c, d, camada, CAUDA - 3, SEND, LW - menos, 3);
      }
      // faixas pretas e brancas
      c.lineCap = 'butt';
      for (const [a, b, k] of R) {
        const w = larg((a + b) / 2);
        c.strokeStyle = k === 2 ? BRA : PRE;
        tracar(c, d, camada, a, b, k === 2 ? Math.max(0, w - 9) : w, 1.5);
      }
      // cabeça
      const u = d + SEND, p = pt(u);
      if (p[2] === camada) {
        const a = pt(u - 4), b = pt(u + 4);
        c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2);
        c.drawImage(cab, -42, -124); c.restore();
      }
      // textura de lápis por cima
      c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.5;
      c.fillStyle = padrao; c.fillRect(0, 0, IW, IH);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      c.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(off, 0, 0);
    };

    const t0 = performance.now(), PARADO = 1200, ANDA = 9000, FUNDE = 700, FICA = 1200;
    const quadro = agora => {
      if (fim) return;
      const t = agora - t0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.setTransform(esc * dpr, 0, 0, esc * dpr, ox * dpr, oy * dpr);
      ctx.save(); ctx.beginPath(); ctx.rect(RECORTE[0], RECORTE[1], RECORTE[2] - RECORTE[0], RECORTE[3] - RECORTE[1]); ctx.clip();
      ctx.drawImage(cena, 0, 0, IW, IH); ctx.restore();
      // a cabeça começa escondida atrás da moldura, no caminho por onde a cobra chega
      const fora = Math.min((QUADRO[2] - C.x[0]) / Math.max(dx, 1e-3), (QUADRO[3] - C.y[0]) / Math.max(dy, 1e-3));
      const D0 = SEND + Math.max(0, fora) + 130;
      let k = reduz ? 1 : Math.min(1, Math.max(0, (t - PARADO) / ANDA));
      k = 0.45 * k + 0.55 * (1 - Math.pow(1 - k, 2.4)); // ritmo calmo, desacelera até encaixar
      const d = -D0 * (1 - k);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      oc.save(); cobra(d, 0); oc.restore();
      ctx.setTransform(esc * dpr, 0, 0, esc * dpr, ox * dpr, oy * dpr);
      // o vaso volta por cima das partes que passam por trás
      // (a cena já tem o vaso; desenhamos de novo só a região do vaso)
      ctx.save(); ctx.clip(VASO); ctx.drawImage(cena, 0, 0, IW, IH); ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      oc.save(); cobra(d, 1); oc.restore();
      const fimAnda = PARADO + ANDA;
      if (t > fimAnda) {
        const a = Math.min(1, (t - fimAnda) / FUNDE);
        ctx.setTransform(esc * dpr, 0, 0, esc * dpr, ox * dpr, oy * dpr);
        ctx.save(); ctx.beginPath(); ctx.rect(RECORTE[0], RECORTE[1], RECORTE[2] - RECORTE[0], RECORTE[3] - RECORTE[1]); ctx.clip();
        ctx.globalAlpha = a; ctx.drawImage(orig, 0, 0, IW, IH); ctx.globalAlpha = 1; ctx.restore();
      }
      if (t > (reduz ? 2000 : fimAnda + FUNDE + FICA)) { fechar(false); return; }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  }).catch(() => fechar(true));
})();
