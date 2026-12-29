// Dünung als Linienraster. Der Zeiger ist das Boot: Er zieht Kielwasser durch ein kleines Wellenfeld.
function welle(canvas) {
  const ctx = canvas.getContext('2d');
  const flaeche = canvas.parentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const HIMMEL = '#EDF5FA', LINIE = '#CFEAF6', GISCHT = '#FFFFFF';
  // Wasserfarbe vom Horizont bis zum vorderen Rand.
  const TIEFEN = [[190, 220, 234], [104, 172, 205], [27, 116, 163], [8, 62, 102]];
  const Z = 58, HORIZONT = 0.4, TIEFE = 1.75;
  let W, H, S, feld, alt, raf, boot = null, letzteEingabe = -1e9, letzterSchritt = 0;

  function wasser(p) {
    const i = Math.min(TIEFEN.length - 2, Math.floor(p * (TIEFEN.length - 1))), f = p * (TIEFEN.length - 1) - i;
    return `rgb(${TIEFEN[i].map((v, k) => Math.round(v + (TIEFEN[i + 1][k] - v) * f))})`;
  }

  function groesse() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.max(60, Math.min(220, Math.round(W / 8)));
    feld = new Float32Array(S * Z); alt = new Float32Array(S * Z);
    boot = null;
    zeichnen(performance.now());
  }

  // Position in Rasterkoordinaten; der Weg seit dem letzten Punkt wird lückenlos eingedrückt.
  function fahren(s, z, kraft) {
    const von = boot || { s, z };
    const weg = Math.hypot(s - von.s, z - von.z), n = Math.min(80, Math.ceil(weg));
    for (let i = 1; i <= n; i++) {
      const cs = von.s + (s - von.s) * i / n, cz = von.z + (z - von.z) * i / n;
      for (let dz = -2; dz <= 2; dz++) for (let ds = -3; ds <= 3; ds++) {
        const x = Math.round(cs) + ds, y = Math.round(cz) + dz;
        if (x > 0 && x < S - 1 && y > 0 && y < Z - 1) {
          const k = y * S + x;
          feld[k] = Math.max(-1.2, feld[k] - kraft * Math.exp(-(ds * ds / 4 + dz * dz / 2)));
        }
      }
    }
    boot = { s, z };
  }

  function zeiger(e) {
    if (still.matches || !W) return;
    const r = canvas.getBoundingClientRect();
    const y = ((e.clientY - r.top) / r.height - HORIZONT) / (1 - HORIZONT);
    if (performance.now() - letzteEingabe > 400 || e.type === 'pointerdown') boot = null;
    letzteEingabe = performance.now();
    if (y < 0) { boot = null; return; }
    const s = (e.clientX - r.left) / r.width * S, z = Math.pow(y, 1 / TIEFE) * Z;
    if (e.type === 'pointerdown') { boot = { s: s - 1, z }; fahren(s, z, 0.9); }
    else fahren(s, z, 0.2);
  }

  function schritt(t) {
    // Ohne Eingabe kreuzt das Boot langsam allein.
    if (t - letzteEingabe > 2500) {
      const u = t / 1000;
      fahren(S * (0.5 + 0.42 * Math.sin(u * 0.33)), Z * (0.58 + 0.26 * Math.sin(u * 0.47 + 1)), 0.13);
    }
    for (let z = 1; z < Z - 1; z++) for (let s = 1; s < S - 1; s++) {
      const k = z * S + s;
      alt[k] = ((feld[k - 1] + feld[k + 1] + feld[k - S] + feld[k + S]) / 2 - alt[k]) * 0.972;
    }
    [feld, alt] = [alt, feld];
  }

  function zeichnen(t) {
    const u = t / 1000, dx = W / (S - 1), oben = H * HORIZONT;
    ctx.fillStyle = HIMMEL; ctx.fillRect(0, 0, W, H);
    ctx.lineJoin = 'round';
    const y = new Float32Array(S);
    for (let z = 0; z < Z; z++) {
      const p = z / (Z - 1), basis = oben + (H - oben) * 1.04 * Math.pow(p, TIEFE);
      const hub = H * (0.003 + 0.042 * p), massstab = 420 * (0.35 + p);
      for (let s = 0; s < S; s++) {
        const x = (s * dx - W / 2) / massstab;
        y[s] = basis + hub * (
          Math.sin(x * 1.3 + p * 7 - u * 0.55) * 0.6 +
          Math.sin(x * 0.7 - p * 11 + u * 0.4) * 0.45 +
          Math.sin(x * 2.9 + p * 17 - u * 0.8) * 0.14 +
          feld[z * S + s] * 1.5);
      }
      ctx.beginPath(); ctx.moveTo(0, y[0]);
      for (let s = 1; s < S; s++) ctx.lineTo(s * dx, y[s]);
      // Vordere Kämme verdecken, was hinter ihnen liegt.
      const flaechig = new Path2D();
      flaechig.moveTo(0, y[0]);
      for (let s = 1; s < S; s++) flaechig.lineTo(s * dx, y[s]);
      flaechig.lineTo(W, basis + hub * 4); flaechig.lineTo(0, basis + hub * 4);
      ctx.globalAlpha = 1; ctx.fillStyle = wasser(p); ctx.fill(flaechig);
      ctx.globalAlpha = 0.75 - 0.15 * p; ctx.lineWidth = 0.6 + 0.6 * p; ctx.strokeStyle = LINIE;
      ctx.stroke();
      ctx.strokeStyle = GISCHT; ctx.lineWidth = 1 + 1.3 * p;
      for (const [ab, bis, a] of [[0.08, 0.11, 0.35], [0.11, 0.2, 0.7], [0.2, 9, 1]]) {
        ctx.beginPath(); ctx.globalAlpha = a;
        for (let s = 1; s < S; s++) {
          const h = Math.abs(feld[z * S + s]);
          if (h >= ab && h < bis) { ctx.moveTo((s - 1) * dx, y[s - 1]); ctx.lineTo(s * dx, y[s]); }
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function lauf(t) {
    raf = requestAnimationFrame(lauf);
    if (!W) return;
    if (t - letzterSchritt > 200) letzterSchritt = t - 16;
    // Feste Schrittweite, damit 120-Hz-Displays nicht doppelt so schnell laufen.
    while (t - letzterSchritt >= 16) { schritt(t); letzterSchritt += 16; }
    zeichnen(t);
  }

  function anAus() {
    cancelAnimationFrame(raf);
    if (still.matches) groesse(); else raf = requestAnimationFrame(lauf);
  }

  const beobachter = new ResizeObserver(groesse);
  beobachter.observe(canvas);
  flaeche.addEventListener('pointermove', zeiger);
  flaeche.addEventListener('pointerdown', zeiger);
  still.addEventListener('change', anAus);
  groesse(); anAus();
  return () => {
    cancelAnimationFrame(raf); beobachter.disconnect();
    flaeche.removeEventListener('pointermove', zeiger);
    flaeche.removeEventListener('pointerdown', zeiger);
    still.removeEventListener('change', anAus);
  };
}
