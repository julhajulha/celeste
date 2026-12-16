// Abertura do Celeste: o vaso aparece com a lua e o olho, e a cobra entra na tela e se enrola nele até virar o logo.
(function () {
  if (/[?&]ervas/.test(location.search)) return;
  const CREME = 'rgb(243,230,207)', MARROM = 'rgb(90,58,40)', FUNDO = 'rgb(59,36,24)';
  // cores da cobra coral enquanto ela anda
  const LARANJA = 'rgb(214,96,40)', PRETO = 'rgb(20,14,12)', BRANCO = 'rgb(246,240,228)';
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
    setTimeout(() => ov.remove(), 800);
  };
  ov.addEventListener('pointerdown', () => fechar(true));
  setTimeout(() => fechar(true), 15000);

  Promise.all([fetch('vetor.json').then(r => r.json()), fetch('cobra.json').then(r => r.json())]).then(([V, C]) => {
    if (fim) return;
    const P = o => ({ m: new Path2D(o.marrom), c: new Path2D(o.creme) });
    const VASO = P(V.vaso), CAB = P(V.cabeca);
    const N = C.x.length, LP = N - 1, XL = C.x[LP], YL = C.y[LP], SEND = C.send, W = C.w;
    // antes do rabo, a trilha continua reta pra fora da tela (por onde a cobra chega)
    let dx = C.x[0] - C.x[6], dy = C.y[0] - C.y[6]; const dn = Math.hypot(dx, dy); dx /= dn; dy /= dn;
    const pt = u => {
      if (u < 0) return [C.x[0] - u * dx, C.y[0] - u * dy, 1];
      if (u >= LP) return [XL, YL - (u - LP), 1];
      const i = Math.floor(u), t = u - i, j = Math.min(i + 1, LP);
      return [C.x[i] + (C.x[j] - C.x[i]) * t, C.y[i] + (C.y[j] - C.y[i]) * t, C.f.charCodeAt(i) === 49 ? 1 : 0];
    };
    const larg = s => s < 95 ? Math.max(1.2, 25 * (s / 95) * (s / 95) * (3 - 2 * s / 95)) : 25;
    let vw, vh, esc, ox, oy, dpr;
    const medir = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      vw = innerWidth; vh = innerHeight;
      cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
      const tam = Math.min(vw * 0.86, vh * 0.62);
      esc = tam / 512; ox = (vw - tam) / 2; oy = (vh - tam) / 2;
    };
    medir(); addEventListener('resize', medir);
    const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const corpo = (d, camada, coral) => {
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (coral) {
        // contorno preto por baixo
        ctx.strokeStyle = PRETO;
        for (let s = 0; s < 95; s += 2) {
          const a = pt(d + s), b = pt(d + s + 2);
          if (a[2] !== camada) continue;
          ctx.lineWidth = larg(s + 1) + 3;
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
        ctx.lineWidth = 28; let ab = false; ctx.beginPath();
        for (let s = 94; s <= SEND; s += 2) {
          const p = pt(d + Math.min(s, SEND));
          if (p[2] === camada) { ab ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); ab = true; } else ab = false;
        }
        ctx.stroke();
      }
      ctx.strokeStyle = coral ? LARANJA : CREME;
      for (let s = 0; s < 95; s += 2) {
        const a = pt(d + s), b = pt(d + s + 2);
        if (a[2] !== camada) continue;
        ctx.lineWidth = larg(s + 1);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      ctx.lineWidth = 25;
      let aberto = false;
      ctx.beginPath();
      for (let s = 94; s <= SEND; s += 2) {
        const p = pt(d + Math.min(s, SEND));
        if (p[2] === camada) { aberto ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); aberto = true; }
        else aberto = false;
      }
      ctx.stroke();
      ctx.lineCap = 'butt';
      const faixa = (a, b, cor, w) => {
        ctx.strokeStyle = cor; ctx.beginPath(); let ab = false, n = 0;
        for (let s = a; s <= b + 0.01; s += 1.5) {
          const p = pt(d + Math.min(s, b));
          if (p[2] === camada) { ab ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); ab = true; n++; }
          else ab = false;
        }
        if (n && w > 0.5) { ctx.lineWidth = w; ctx.stroke(); }
      };
      for (const [a, b] of W) {
        const wm = larg((a + b) / 2);
        if (!coral) { faixa(a, b, MARROM, wm - 11); continue; }
        // anel da coral: preto, branco, preto
        const L = b - a, e = Math.max(3, L * 0.3);
        faixa(a, b, PRETO, wm);
        faixa(a + e, b - e, BRANCO, wm - 2);
      }
    };
    const cabeca = (d, camada, coral) => {
      const u = d + SEND, p = pt(u);
      if (p[2] !== camada) return;
      const a = pt(u - 3), b = pt(u + 3);
      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2);
      ctx.translate(-23, -74);
      ctx.fillStyle = coral ? PRETO : MARROM; ctx.fill(CAB.m, 'evenodd');
      ctx.fillStyle = coral ? LARANJA : CREME; ctx.fill(CAB.c, 'evenodd');
      ctx.restore();
    };

    const t0 = performance.now(), PARADO = 600, ANDA = 4800, VIRA = 700, FICA = 800;
    const quadro = agora => {
      if (fim) return;
      const t = agora - t0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.setTransform(esc * dpr, 0, 0, esc * dpr, ox * dpr, oy * dpr);
      // de onde a cobra sai: a cabeça começa fora da tela, na direção da trilha
      const dir = Math.max((vw - ox) / esc - C.x[0], (vh - oy) / esc - C.y[0]) + 60;
      const D0 = SEND + dir / Math.max(dx, dy, 0.3);
      let k = reduz ? 1 : Math.min(1, Math.max(0, (t - PARADO) / ANDA));
      k = 0.5 * k + 0.5 * (1 - Math.pow(1 - k, 2.4)); // entra num ritmo calmo e desacelera até encaixar
      const d = -D0 * (1 - k);
      // quando chega na pose do logo, a coral vira a cobra do logo
      const vira = reduz ? 1 : Math.min(1, Math.max(0, (t - PARADO - ANDA) / VIRA));
      corpo(d, 0, true); cabeca(d, 0, true);
      ctx.fillStyle = MARROM; ctx.fill(VASO.m, 'evenodd');
      ctx.fillStyle = CREME; ctx.fill(VASO.c, 'evenodd');
      if (vira < 1) { corpo(d, 1, true); cabeca(d, 1, true); }
      if (vira > 0) { ctx.globalAlpha = vira; corpo(d, 1, false); cabeca(d, 1, false); ctx.globalAlpha = 1; }
      if (t > (reduz ? 1500 : PARADO + ANDA + VIRA + FICA)) { fechar(false); return; }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  }).catch(() => fechar(true));
})();
