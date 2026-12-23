/* Desenha um peixe guardado: recorte de papel branco, cor, sombra e, por cima, o traço original. */
const Peixe = (() => {
  const TINTA = '#1b2a3b', cache = new Map();
  const p2 = d => { let p = cache.get(d); if (!p) { if (cache.size > 900) cache.clear(); cache.set(d, p = new Path2D(d)); } return p; };
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // Grão de lápis de cera, igual para todos
  const grao = (() => {
    const c = tela(220, 220), g = c.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 620; i++) { const x = r() * 220, y = r() * 220, l = 10 + r() * 34; g.strokeStyle = r() > .45 ? `rgba(255,255,255,${.05 + r() * .13})` : `rgba(20,30,60,${.02 + r() * .05})`; g.lineWidth = .8 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .7); g.stroke(); }
    return c;
  })();
  // Partes soltas que não são o que sai da boca (f.cospe.soltas = índices das que são)
  const resto = f => f.cospe?.soltas?.length ? f.t.soltas.filter((_, i) => !f.cospe.soltas.includes(i)) : f.t.soltas;
  const comSoltas = f => resto(f).length && f.soltas === 'sempre';
  /* f.cospe = { corte:[x,y,...], corpo:[x,y,w,h], chama:[x,y,w,h], boca:[x,y] }
     Parte do desenho, presa à boca, que só sai quando tocam no peixe. */
  function caixa(f, tudo) {
    let [x, y, w, h] = f.cospe && !tudo ? f.cospe.corpo : f.t.caixa, X = x + w, Y = y + h;
    if (tudo || comSoltas(f)) for (const s of tudo ? f.t.soltas : resto(f)) { x = Math.min(x, s.x); y = Math.min(y, s.y); X = Math.max(X, s.x + s.w); Y = Math.max(Y, s.y + s.h); }
    const m = 14; return [x - m, y - m, X - x + 2 * m, Y - y + 2 * m];
  }
  function risco(g, r) {
    g.strokeStyle = g.fillStyle = r.c; g.lineWidth = r.e; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(r.p[0], r.p[1]);
    if (r.p.length < 4) g.lineTo(r.p[0] + .1, r.p[1]); for (let i = 2; i < r.p.length; i += 2) g.lineTo(r.p[i], r.p[i + 1]); g.stroke();
  }
  // Pinta f em escala k, com a origem em (cx[0], cx[1])
  function pinta(f, k, cx, tudo, chama) {
    const W = cx[2] * k, H = cx[3] * k, out = tela(W, H), g = out.getContext('2d'), cor = tela(W, H), q = cor.getContext('2d'), t = f.t;
    for (const c of [g, q]) c.setTransform(k, 0, 0, k, -cx[0] * k, -cx[1] * k);
    const sil = p2(t.silhueta), partes = tudo ? t.soltas : chama ? t.soltas.filter((_, i) => f.cospe.soltas?.includes(i)) : comSoltas(f) ? resto(f) : [];
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = g.fillStyle = '#fffdf6';
    if (f.cospe && !tudo) {
      const c = f.cospe.corte, corte = new Path2D(), m = tela(W, H), q2 = m.getContext('2d'); if (!chama) corte.rect(-9999, -9999, 29999, 29999);
      corte.moveTo(c[0], c[1]); for (let i = 2; i < c.length; i += 2) corte.lineTo(c[i], c[i + 1]); corte.closePath();
      q2.setTransform(k, 0, 0, k, -cx[0] * k, -cx[1] * k); q2.clip(corte, 'evenodd'); q2.fillStyle = '#fffdf6'; q2.fill(sil); q2.fill(p2(t.tinta), 'evenodd');
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 24; i++) g.drawImage(m, Math.cos(i * Math.PI / 12) * 9 * k, Math.sin(i * Math.PI / 12) * 9 * k); g.restore();
      q.clip(corte, 'evenodd'); g.clip(corte, 'evenodd');
    } else { g.lineWidth = 18; g.stroke(sil); g.fill(sil); }
    g.lineWidth = 14; for (const s of partes) { g.stroke(p2(s.d)); if (chama) { g.save(); g.fillStyle = '#ff9a3c'; g.fill(p2(s.d.slice(0, s.d.indexOf('Z') + 1))); g.restore(); } }
    q.save(); q.clip(sil); q.lineWidth = 2.5;
    t.zonas.forEach((z, i) => { q.fillStyle = q.strokeStyle = f.cores[i] || '#fff'; q.fill(p2(z.d)); q.stroke(p2(z.d)); });
    for (const r of f.riscos || []) risco(q, r);
    const [, y, , h] = t.caixa, luz = q.createLinearGradient(0, y, 0, y + h);
    luz.addColorStop(0, 'rgba(255,255,255,.28)'); luz.addColorStop(.42, 'rgba(255,255,255,0)'); luz.addColorStop(.62, 'rgba(30,20,90,0)'); luz.addColorStop(1, 'rgba(30,20,90,.24)');
    q.fillStyle = luz; q.fillRect(cx[0], cx[1], cx[2], cx[3]); q.fillStyle = q.createPattern(grao, 'repeat'); q.fillRect(cx[0], cx[1], cx[2], cx[3]); q.restore();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cor, 0, 0); g.restore();
    g.fillStyle = TINTA; g.fill(p2(t.tinta), 'evenodd'); for (const s of partes) g.fill(p2(s.d), 'evenodd');
    return out;
  }
  // Uma parte solta (grito, bolha) sozinha
  function solta(ss, k, bolha) {
    const x = Math.min(...ss.map(s => s.x)) - 10, y = Math.min(...ss.map(s => s.y)) - 10, X = Math.max(...ss.map(s => s.x + s.w)) + 10, Y = Math.max(...ss.map(s => s.y + s.h)) + 10;
    const c = tela((X - x) * k, (Y - y) * k), g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -x * k, -y * k); g.lineJoin = 'round';
    for (const s of ss) {
      const p = p2(s.d);
      if (bolha) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(p2(s.d.slice(0, s.d.indexOf('Z') + 1))); g.fillStyle = '#fff'; g.fill(p, 'evenodd'); }
      else { g.strokeStyle = '#fffdf6'; g.lineWidth = 16; g.stroke(p); g.fillStyle = '#d8301c'; g.fill(p, 'evenodd'); }
    }
    return { c, x, y, w: X - x, h: Y - y };
  }
  return { pinta, resto, solta, caixa, p2, tela, TINTA };
})();
