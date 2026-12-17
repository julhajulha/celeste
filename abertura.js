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
  const tela = cv.getContext('2d');
  let ctx = tela;
  const cv2 = document.createElement('canvas'), camada2 = cv2.getContext('2d');
  let fim = false;
  const fechar = toque => {
    if (fim) return; fim = true;
    if (toque) {                                   // um toque: some na hora, sem o toque "vazar" pro menu
      const engole = e => { e.stopPropagation(); e.preventDefault(); };
      ['click', 'pointerup', 'mouseup', 'touchend'].forEach(t => document.addEventListener(t, engole, true));
      ov.style.opacity = '0'; ov.style.transition = 'none';
      setTimeout(() => { ov.remove(); ['click', 'pointerup', 'mouseup', 'touchend'].forEach(t => document.removeEventListener(t, engole, true)); }, 450);
      return;
    }
    ov.style.opacity = '0';
    setTimeout(() => ov.remove(), 800);
  };
  ov.addEventListener('pointerdown', () => fechar(true));
  setTimeout(() => fechar(true), 15000);

  Promise.all([fetch('vetor.json').then(r => r.json()), fetch('cobra.json').then(r => r.json())]).then(([V, C]) => {
    if (fim) return;
    const P = o => ({ m: new Path2D(o.marrom), c: new Path2D(o.creme) });
    const CAB = P(V.cabeca);
    const VC = new Path2D(V.vaso.corpo), LENTE = new Path2D(V.vaso.lente), AM = new Path2D(V.vaso.alca_m), AC = new Path2D(V.vaso.alca_c);
    const [bx, by, brx, bry] = V.vaso.boca;
    const BOCA = new Path2D(); BOCA.ellipse(bx, by, brx, bry, 0, 0, Math.PI * 2);
    const vaso = g => {
      g.lineJoin = 'round'; g.lineWidth = 3.6; g.strokeStyle = CREME;
      g.fillStyle = MARROM; g.fill(AM, 'evenodd'); g.fillStyle = CREME; g.fill(AC, 'evenodd');
      g.fillStyle = MARROM; g.fill(VC); g.stroke(VC);
      g.fillStyle = MARROM; g.fill(BOCA); g.stroke(BOCA);
      g.fillStyle = CREME; g.fill(LENTE);
    };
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
      cv.width = cv2.width = Math.round(vw * dpr); cv.height = cv2.height = Math.round(vh * dpr);
      const tam = Math.min(vw * 0.86, vh * 0.62);
      esc = tam / 512; ox = (vw - tam) / 2; oy = (vh - tam) / 2;
    };
    medir(); addEventListener('resize', medir);
    const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // desenha o corpo entre s0 e s1 (posições no corpo); coral = cores da coral, senão as do logo
    const corpo = (d, camada, coral, s0 = 0, s1 = SEND) => {
      if (s1 <= s0) return;
      ctx.lineJoin = 'round';
      const linha = (cor, wf) => {
        ctx.strokeStyle = cor; ctx.lineCap = 'round';
        // cauda afinando
        for (let s = Math.max(0, Math.floor(s0 / 2) * 2); s < Math.min(95, s1); s += 2) {
          const a = pt(d + s), b = pt(d + Math.min(s + 2, s1));
          if (a[2] !== camada) continue;
          ctx.lineWidth = wf(larg(s + 1));
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
        if (s1 <= 94) return;
        ctx.lineCap = s1 < SEND || s0 > 94 ? 'butt' : 'round';
        ctx.lineWidth = wf(25); let ab = false; ctx.beginPath();
        for (let s = Math.max(94, s0); s <= s1 + 0.01; s += 2) {
          const p = pt(d + Math.min(s, s1));
          if (p[2] === camada) { ab ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); ab = true; } else ab = false;
        }
        ctx.stroke();
      };
      if (coral) { linha(PRETO, w => w + 3); linha(LARANJA, w => w); }
      else linha(CREME, w => w);
      ctx.lineCap = 'butt';
      const faixa = (a, b, cor, w) => {
        a = Math.max(a, s0); b = Math.min(b, s1); if (b <= a) return;
        ctx.strokeStyle = cor; ctx.beginPath(); let ab = false, n = 0;
        for (let s = a; s <= b + 0.01; s += 1.5) {
          const p = pt(d + Math.min(s, b));
          if (p[2] === camada) { ab ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); ab = true; n++; }
          else ab = false;
        }
        if (n && w > 0.5) { ctx.lineWidth = w; ctx.stroke(); }
      };
      if (!coral) { for (const [a, b] of W) faixa(a, b, MARROM, larg((a + b) / 2) - 11); }
      // faixas da coral, nas mesmas proporções do desenho da Julia
      else for (const [a, b, k] of C.coral) {
        const wm = larg((a + b) / 2);
        if (k === 2) faixa(a, b, BRANCO, wm - 3); else faixa(a, b, PRETO, wm + 3);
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

    const t0 = performance.now(), PARADO = 600, ANDA = 4800, VIRA = 600, FICA = 800;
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
      // quando chega na pose do logo, a coral vira a cobra do logo de uma vez, num fade
      const vira = reduz ? 1 : Math.min(1, Math.max(0, (t - PARADO - ANDA) / VIRA));
      const camadaCobra = c => {
        if (vira < 1) { corpo(d, c, true); cabeca(d, c, true); }
        if (vira > 0) {
          // a cobra do logo é desenhada numa folha separada e entra por cima com transparência
          ctx = camada2;
          ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv2.width, cv2.height);
          ctx.setTransform(esc * dpr, 0, 0, esc * dpr, ox * dpr, oy * dpr);
          corpo(d, c, false); cabeca(d, c, false);
          ctx = tela;
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = vira; ctx.drawImage(cv2, 0, 0); ctx.restore();
        }
      };
      camadaCobra(0);
      vaso(ctx);
      camadaCobra(1);
      if (t > (reduz ? 1500 : PARADO + ANDA + VIRA + FICA)) { fechar(false); return; }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  }).catch(() => fechar(true));
})();
