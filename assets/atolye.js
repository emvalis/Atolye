/* Emvalis Atölye ortak script: tema, harita çizgileri, giriş animasyonu, koordinat, kart ışığı */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s) => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* Tema: ana siteyle aynı "emv" anahtarı */
  const tog = $('#tog'), knob = $('#knob'), meta = $('#themeColorMeta');
  const COLORS = { dark: '#110E0B', light: '#F5EFE4' };
  function paint(t) {
    root.setAttribute('data-theme', t);
    if (meta) meta.content = COLORS[t];
    if (knob) knob.textContent = t === 'dark' ? '🌙' : '☀️';
    if (tog) tog.setAttribute('aria-checked', String(t === 'dark'));
  }
  paint(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  function flip() {
    const t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    const apply = () => {
      paint(t);
      try { localStorage.setItem('emv', t); } catch (e) {}
      if (knob && !reduce) { knob.classList.remove('spin'); void knob.offsetWidth; knob.classList.add('spin'); }
    };
    if (document.startViewTransition && !reduce) {
      const b = tog.getBoundingClientRect();
      const x = b.left + b.width / 2, y = b.top + b.height / 2;
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add('theme-vt');
      const vt = document.startViewTransition(apply);
      vt.ready.then(() => root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(.65,0,.25,1)', pseudoElement: '::view-transition-new(root)' }
      )).catch(() => {});
      vt.finished.finally(() => root.classList.remove('theme-vt'));
    } else apply();
  }
  if (tog) {
    tog.addEventListener('click', flip);
    tog.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
    });
  }

  /* Harita eş yükselti çizgileri */
  const svg = $('#contours');
  function drawContours() {
    if (!svg) return;
    const w = innerWidth + 60, h = innerHeight + 60;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const centers = [[.2, .3, 1], [.8, .25, .8], [.55, .8, 1.1], [.1, .85, .7]];
    let d = '';
    centers.forEach(([cx, cy, k], ci) => {
      for (let r = 1; r <= 9; r++) {
        const R = r * 38 * k, pts = [], N = 48;
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2;
          const wob = 1 + .11 * Math.sin(a * 3 + ci * 1.7 + r * .35) + .06 * Math.sin(a * 5 - ci + r * .2);
          pts.push([cx * w + Math.cos(a) * R * wob * 1.25, cy * h + Math.sin(a) * R * wob]);
        }
        d += 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
      }
    });
    svg.innerHTML = `<path d="${d}"/>`;
  }
  drawContours();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawContours, 200); });

  /* Giriş animasyonu */
  const rv = [...document.querySelectorAll('.rv')];
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .08 });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add('in'));

  /* Koordinat yazısı, arka plan kayması ve kart ışığı (fare/dokunma) */
  const coord = $('#coord');
  const fmt = (n, l) => String(n.toFixed(2)).padStart(l, '0');
  let raf = 0;
  addEventListener('pointermove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (coord) coord.textContent = `E ${fmt(480000 + e.clientX * 3.7, 9)} · N ${fmt(4320000 + e.clientY * 3.7, 10)}`;
      if (svg && !reduce) {
        const dx = (e.clientX / innerWidth - .5) * -18, dy = (e.clientY / innerHeight - .5) * -18;
        svg.style.transform = `translate3d(${dx}px,${dy}px,0)`;
      }
    });
  }, { passive: true });
  document.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.card');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* Atölye amblemi: birbirine tam oturan üç çark (yol JS ile üretilir) */
  (() => {
    const host = document.querySelector('[data-emblem="gears"]');
    if (!host) return;
    const f = (n) => n.toFixed(2), D = Math.PI / 180;
    const P = (cx, cy, r, t) => f(cx + r * Math.cos(t)) + ' ' + f(cy + r * Math.sin(t));
    function gear(cx, cy, N, m, rot, hole, win) {
      const rp = m * N / 2, ro = rp + m * .95, rr = rp - 1.25 * m, pit = 2 * Math.PI / N, bh = pit * .30, th = pit * .15;
      let d = '';
      for (let i = 0; i < N; i++) {
        const a = rot + i * pit;
        d += (i ? 'A' + f(rr) + ' ' + f(rr) + ' 0 0 1 ' + P(cx, cy, rr, a - bh) : 'M' + P(cx, cy, rr, a - bh));
        d += 'L' + P(cx, cy, ro, a - th) + 'A' + f(ro) + ' ' + f(ro) + ' 0 0 1 ' + P(cx, cy, ro, a + th) + 'L' + P(cx, cy, rr, a + bh);
      }
      d += 'A' + f(rr) + ' ' + f(rr) + ' 0 0 1 ' + P(cx, cy, rr, rot - bh) + 'Z';
      const circ = (x, y, r) => `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
      d += circ(cx, cy, hole);
      if (win) for (let k = 0; k < win.n; k++) {
        const t = rot + (k + .5) * 2 * Math.PI / win.n;
        d += circ(cx + win.at * Math.cos(t), cy + win.at * Math.sin(t), win.r);
      }
      return { d, rp };
    }
    const m = 3.2, A = [48.5, 70.5], p1 = -50 * D, p2 = 10 * D;
    const gA = gear(A[0], A[1], 18, m, p1, 4.5, { n: 5, at: 16.5, r: 5.4 });
    const dB = gA.rp + m * 10 / 2, dC = gA.rp + m * 8 / 2;
    const B = [A[0] + dB * Math.cos(p1), A[1] + dB * Math.sin(p1)];
    const C = [A[0] + dC * Math.cos(p2), A[1] + dC * Math.sin(p2)];
    const gB = gear(B[0], B[1], 10, m, p1 + Math.PI - Math.PI / 10, 2.6, { n: 4, at: 7.6, r: 2.6 });
    const gC = gear(C[0], C[1], 8, m, p2 + Math.PI - Math.PI / 8, 2.6, null);
    const pin = (p, r) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" fill="#cfd9ff"/>`;
    host.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs>
      <linearGradient id="emA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7aa2ff"/><stop offset="1" stop-color="#a67bff"/></linearGradient>
      <linearGradient id="emB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#b9c8ff"/></linearGradient>
      <linearGradient id="emC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ee7ff"/><stop offset="1" stop-color="#5b8bff"/></linearGradient></defs>
      <g class="gA"><path d="${gA.d}" fill="url(#emA)" fill-rule="evenodd"/></g>
      <g class="gB"><path d="${gB.d}" fill="url(#emB)" fill-rule="evenodd"/></g>
      <g class="gC"><path d="${gC.d}" fill="url(#emC)" fill-rule="evenodd"/></g>
      ${pin(A, 1.9)}${pin(B, 1.3)}${pin(C, 1.3)}</svg>`;
  })();
})();
