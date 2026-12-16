// Abertura do Celeste: a cobra sobe pelo vaso e sai pelo alto da tela.
(function () {
  if (/[?&]ervas/.test(location.search)) return;
  const CREME = 'rgb(243,230,207)', MARROM = 'rgb(90,58,40)', FUNDO = 'rgb(59,36,24)';
  const ov = document.createElement('div');
  ov.id = 'abertura';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:' + FUNDO + ';transition:opacity .6s ease;touch-action:none';
  const cv = document.createElement('canvas');
  cv.style.cssText = 'width:100%;height:100%;display:block';
  ov.appendChild(cv);
  document.documentElement.appendChild(ov);
  const ctx = cv.getContext('2d');
  const img = src => new Promise((ok, er) => { const i = new Image(); i.onload = () => ok(i); i.onerror = er; i.src = src; });
  let fim = false;
  const fechar = rapido => {
    if (fim) return; fim = true;
    ov.style.transition = 'opacity ' + (rapido ? '.25s' : '.7s') + ' ease';
    ov.style.opacity = '0';
    setTimeout(() => ov.remove(), rapido ? 300 : 800);
  };
  ov.addEventListener('click', () => fechar(true));
  setTimeout(() => fechar(true), 15000);

  Promise.all([img('abertura-inicio.png'), img('vaso-anim.png'), img('cabeca.png'), fetch('cobra.json').then(r => r.json())]).then(([ico, vaso, cab, C]) => {
    if (fim) return;
    const N = C.x.length, LP = N - 1, XL = C.x[LP], YL = C.y[LP], SEND = C.send, W = C.w;
    const pt = u => {
      if (u >= LP) return [XL, YL - (u - LP), 1];
      const i = Math.max(0, Math.floor(u)), t = u - i, j = Math.min(i + 1, LP);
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

    // desenha um trecho do corpo [s1,s2] (coordenadas do corpo) só na camada pedida (0 = atrás do vaso, 1 = na frente)
    const corpo = (d, camada) => {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = CREME;
      // cauda afinando: pedacinhos com largura própria
      ctx.lineCap = 'round';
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
        const p = pt(d + s);
        if (p[2] === camada) { aberto ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); aberto = true; }
        else aberto = false;
      }
      ctx.stroke();
      // janelinhas marrons
      ctx.strokeStyle = MARROM; ctx.lineCap = 'butt';
      for (const [a, b] of W) {
        ctx.beginPath(); let ab = false, wmed = 0, n = 0;
        for (let s = a; s <= b; s += 1.5) {
          const p = pt(d + Math.min(s, b));
          if (p[2] === camada) { ab ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); ab = true; wmed += larg(s); n++; }
          else ab = false;
        }
        if (n) { ctx.lineWidth = Math.max(0, wmed / n - 11); if (ctx.lineWidth > 0.5) ctx.stroke(); }
      }
    };

    const t0 = performance.now(), PARADO = 800, FUNDE = 300, ANDA = 7000;
    const quadro = agora => {
      if (fim) return;
      const t = agora - t0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.setTransform(esc * dpr, 0, 0, esc * dpr, ox * dpr, oy * dpr);
      const topo = -oy / esc;                       // alto da tela, nas coordenadas do desenho
      const DMAX = LP + (YL - topo) + 40 + 80;      // até a ponta da cauda sumir lá em cima
      let k = reduz ? 0 : Math.min(1, Math.max(0, (t - PARADO - FUNDE) / ANDA));
      const A = 0.25; // arranca devagar e depois sobe num ritmo constante
      k = k < A ? (k * k / (2 * A)) / (1 - A / 2) : (k - A / 2) / (1 - A / 2);
      const d = DMAX * k;
      corpo(d, 0);
      ctx.drawImage(vaso, 0, 0, 512, 512);
      corpo(d, 1);
      const h = pt(d + SEND);
      ctx.drawImage(cab, h[0] - 23, h[1] - 74, 48, 76);
      const mistura = 1 - Math.min(1, Math.max(0, (t - PARADO) / FUNDE));
      if (mistura > 0) { ctx.globalAlpha = mistura; ctx.drawImage(ico, 0, 0, 512, 512); ctx.globalAlpha = 1; }
      if (reduz ? t > 1200 : t > PARADO + FUNDE + ANDA + 600) { fechar(false); return; }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  }).catch(e => { fechar(true); });
})();
