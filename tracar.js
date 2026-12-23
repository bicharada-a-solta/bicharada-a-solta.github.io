/* Transforma a fotografia de um desenho a lápis em traço vetorial.
   O traço é sempre o do papel: mede-se, separa-se do fundo e contorna-se. Nada é redesenhado.
   tracar(imageData, opcoes) -> { w, h, tinta, silhueta, zonas:[{d,tipo,area}], soltas:[{d,x,y,w,h}] } */
const Tracar = (() => {
  // Máximo ou mínimo numa janela quadrada, separável
  function extremo(src, w, h, r, sinal) {
    const passa = (inp, n, m, idx) => {
      const out = new Float32Array(inp.length), fila = new Int32Array(n);
      for (let j = 0; j < m; j++) {
        let a = 0, b = 0;
        for (let i = 0; i < n + r; i++) {
          if (i < n) {
            const v = inp[idx(i, j)] * sinal;
            while (b > a && inp[idx(fila[b - 1], j)] * sinal <= v) b--;
            fila[b++] = i;
          }
          const c = i - r;
          if (c >= 0) {
            while (fila[a] < c - r) a++;
            out[idx(c, j)] = inp[idx(fila[a], j)];
          }
        }
      }
      return out;
    };
    const t = passa(src, w, h, (i, j) => j * w + i);
    return passa(t, h, w, (i, j) => i * w + j);
  }
  function media(src, w, h, r) {
    const passa = (inp, n, m, idx) => {
      const out = new Float32Array(inp.length);
      for (let j = 0; j < m; j++) {
        let s = 0, c = 0;
        for (let i = 0; i < Math.min(r, n); i++) { s += inp[idx(i, j)]; c++; }
        for (let i = 0; i < n; i++) {
          if (i + r < n) { s += inp[idx(i + r, j)]; c++; }
          if (i - r - 1 >= 0) { s -= inp[idx(i - r - 1, j)]; c--; }
          out[idx(i, j)] = s / c;
        }
      }
      return out;
    };
    const t = passa(src, w, h, (i, j) => j * w + i);
    return passa(t, h, w, (i, j) => i * w + j);
  }
  const dilata = (m, w, h, r) => r < 1 ? Float32Array.from(m) : extremo(m, w, h, r, 1);

  // Escuridão relativa do lápis: 0 = papel, 1 = preto. Remove sombras e luz desigual.
  function escuridao(img) {
    const { width: w, height: h, data } = img, g = new Float32Array(w * h);
    for (let i = 0; i < g.length; i++) g[i] = .3 * data[i * 4] + .59 * data[i * 4 + 1] + .11 * data[i * 4 + 2];
    const k = 4, W = Math.ceil(w / k), H = Math.ceil(h / k), p = new Float32Array(W * H), n = new Float32Array(W * H);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y / k | 0) * W + (x / k | 0); p[q] += g[y * w + x]; n[q]++; }
    for (let i = 0; i < p.length; i++) p[i] /= n[i];
    const r = Math.max(6, Math.round(Math.max(W, H) * .085));
    let f = extremo(extremo(p, W, H, r, 1), W, H, r, -1);
    f = media(media(f, W, H, 4), W, H, 4);
    const liso = media(g, w, h, 1), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const fy = Math.max(0, Math.min(H - 1.001, (y + .5) / k - .5)), y0 = fy | 0, ty = fy - y0, y1 = Math.min(H - 1, y0 + 1);
      for (let x = 0; x < w; x++) {
        const fx = Math.max(0, Math.min(W - 1.001, (x + .5) / k - .5)), x0 = fx | 0, tx = fx - x0, x1 = Math.min(W - 1, x0 + 1);
        const b = (f[y0 * W + x0] * (1 - tx) + f[y0 * W + x1] * tx) * (1 - ty) + (f[y1 * W + x0] * (1 - tx) + f[y1 * W + x1] * tx) * ty;
        out[y * w + x] = Math.max(0, 1 - liso[y * w + x] / Math.max(b, 1));
      }
    }
    return out;
  }

  function componentes(m, w, h, oito) {
    const rot = new Int32Array(w * h), lista = [], pilha = new Int32Array(w * h);
    for (let s = 0; s < m.length; s++) {
      if (!m[s] || rot[s]) continue;
      const id = lista.length + 1, c = { id, area: 0, x0: w, y0: h, x1: 0, y1: 0 };
      let t = 0; pilha[t++] = s; rot[s] = id;
      while (t) {
        const p = pilha[--t], x = p % w, y = p / w | 0;
        c.area++; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if ((!dx && !dy) || (!oito && dx && dy)) continue;
          const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const q = Y * w + X; if (m[q] && !rot[q]) { rot[q] = id; pilha[t++] = q; }
        }
      }
      lista.push(c);
    }
    return { rot, lista };
  }

  // Marching squares com interpolação: contornos suaves, com precisão abaixo do pixel
  function contornos(f, w, h, lim) {
    const v = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : f[y * w + x];
    const seg = new Map(), W = w + 2, chave = (x, y, vert) => ((y + 1) * W + x + 1) * 2 + vert;
    const ponto = k => {
      const vert = k & 1, n = k >> 1, x = n % W - 1, y = (n / W | 0) - 1, a = v(x, y), b = vert ? v(x, y + 1) : v(x + 1, y), t = (lim - a) / (b - a);
      return vert ? [x, y + t] : [x + t, y];
    };
    const T = { 1: [[3, 2]], 2: [[2, 1]], 3: [[3, 1]], 4: [[1, 0]], 5: [[3, 0], [1, 2]], 6: [[2, 0]], 7: [[3, 0]], 8: [[0, 3]], 9: [[0, 2]], 10: [[0, 1], [2, 3]], 11: [[0, 1]], 12: [[1, 3]], 13: [[1, 2]], 14: [[2, 3]] };
    for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
      const c = (v(x, y) >= lim) * 8 + (v(x + 1, y) >= lim) * 4 + (v(x + 1, y + 1) >= lim) * 2 + (v(x, y + 1) >= lim) * 1;
      if (!c || c === 15) continue;
      const e = [chave(x, y, 0), chave(x + 1, y, 1), chave(x, y + 1, 0), chave(x, y, 1)];
      for (const [a, b] of T[c]) seg.set(e[a], e[b]);
    }
    const out = [];
    while (seg.size) {
      const ini = seg.keys().next().value, pts = []; let k = ini;
      while (seg.has(k)) { pts.push(ponto(k)); const n = seg.get(k); seg.delete(k); k = n; }
      if (pts.length > 5) out.push(pts);
    }
    return out;
  }
  function simplifica(p, eps) {
    const n = p.length, fica = new Uint8Array(n); let meio = 0, md = -1;
    for (let i = 1; i < n; i++) { const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2; if (d > md) { md = d; meio = i; } }
    const q = p.concat([p[0]]), pilha = [[0, meio], [meio, n]]; fica[0] = fica[meio] = 1;
    while (pilha.length) {
      const [a, b] = pilha.pop(), [ax, ay] = q[a], [bx, by] = q[b], L = Math.hypot(bx - ax, by - ay) || 1e-6; let m = -1, d0 = eps;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - q[i][1]) - (ax - q[i][0]) * (by - ay)) / L; if (d > d0) { d0 = d; m = i; } }
      if (m > 0) { fica[m] = 1; pilha.push([a, m], [m, b]); }
    }
    return p.filter((_, i) => fica[i]);
  }
  const caminho = (cs, eps) => cs.map(c => {
    const p = simplifica(c, eps); if (p.length < 3) return '';
    const r = v => Math.round(v * 10) / 10, m = i => { const a = p[i % p.length], b = p[(i + 1) % p.length]; return r((a[0] + b[0]) / 2) + ' ' + r((a[1] + b[1]) / 2); };
    let s = 'M' + m(0); for (let i = 1; i <= p.length; i++) { const a = p[i % p.length]; s += 'Q' + r(a[0]) + ' ' + r(a[1]) + ' ' + m(i); } return s + 'Z';
  }).join('');

  /* o.sens: 0..1, quanto lápis claro se aproveita.  o.apaga: [{x,y,r}] em fração da largura.
     o.fecha: [[x1,y1,x2,y2]] linhas invisíveis que só servem para separar zonas de cor. */
  function tracar(img, o = {}, dark) {
    const w = img.width, h = img.height, n = w * h, d = (dark || escuridao(img)).slice();
    const T = .27 - .2 * (o.sens ?? .5), forte = T + .1;
    // o.avivar: [x0,y0,x1,y1,fator] reforça lápis muito claro só numa parte da folha
    for (const [a, b, c, e, k] of o.avivar || []) for (let y = Math.max(0, b * w | 0); y < Math.min(h, e * w); y++) for (let x = Math.max(0, a * w | 0); x < Math.min(w, c * w); x++) d[y * w + x] *= k;
    for (const a of o.apaga || []) {
      const X = a.x * w, Y = a.y * w, R = a.r * w;
      for (let y = Math.max(0, Y - R | 0); y < Math.min(h, Y + R + 1); y++) for (let x = Math.max(0, X - R | 0); x < Math.min(w, X + R + 1); x++) if ((x - X) ** 2 + (y - Y) ** 2 < R * R) d[y * w + x] = 0;
    }
    let B = new Uint8Array(n); for (let i = 0; i < n; i++) B[i] = d[i] >= T ? 1 : 0;
    const cc = componentes(B, w, h, true), ok = new Uint32Array(cc.lista.length + 1);
    for (let i = 0; i < n; i++) if (B[i] && d[i] >= forte) ok[cc.rot[i]]++;
    const minimo = n * .00006;
    for (const c of cc.lista) {
      const lado = Math.max(c.x1 - c.x0, c.y1 - c.y0), margem = c.x0 <= 1 || c.y0 <= 1 || c.x1 >= w - 2 || c.y1 >= h - 2;
      ok[c.id] = ok[c.id] > minimo * .3 && c.area > minimo && lado > w * .012 && !(margem && lado < w * .45) ? 1 : 0;
    }
    for (let i = 0; i < n; i++) if (B[i] && !ok[cc.rot[i]]) { B[i] = 0; d[i] = 0; }
    // Fecha falhas pequenas só para saber onde está o "dentro"; a tinta não muda
    const C = Float32Array.from(B);
    for (const [a, b, c, e] of o.fecha || []) {
      const L = Math.ceil(Math.hypot(c - a, e - b) * w * 2) || 1;
      for (let i = 0; i <= L; i++) for (let k = 0; k < 9; k++) {
        const x = Math.round((a + (c - a) * i / L) * w) + k % 3 - 1, y = Math.round((b + (e - b) * i / L) * w) + (k / 3 | 0) - 1;
        if (x >= 0 && y >= 0 && x < w && y < h) C[y * w + x] = 1;
      }
    }
    const g = Math.max(2, Math.round(w * (o.folga ?? .0045))), D = dilata(C, w, h, g);
    const livre = new Uint8Array(n); for (let i = 0; i < n; i++) livre[i] = D[i] ? 0 : 1;
    const zl = componentes(livre, w, h, false), fora = new Float32Array(n), eFora = new Uint8Array(zl.lista.length + 1);
    for (const c of zl.lista) if (c.x0 === 0 || c.y0 === 0 || c.x1 === w - 1 || c.y1 === h - 1) eFora[c.id] = 1;
    for (let i = 0; i < n; i++) if (livre[i] && eFora[zl.rot[i]]) fora[i] = 1;
    const F = dilata(fora, w, h, g), S = new Uint8Array(n); for (let i = 0; i < n; i++) S[i] = F[i] ? 0 : 1;
    for (let i = 0; i < n; i++) if (B[i]) S[i] = 1;
    const cs = componentes(S, w, h, true); if (!cs.lista.length) return null;
    const corpo = cs.lista.reduce((a, b) => b.area > a.area ? b : a), dentro = new Uint8Array(n);
    for (let i = 0; i < n; i++) dentro[i] = cs.rot[i] === corpo.id ? 1 : 0;
    // Zonas de cor: cada espaço fechado do corpo, estendido até meio da linha que o limita
    const zonas = [], mapa = new Int32Array(zl.lista.length + 1), areas = zl.lista.map(() => 0);
    for (let i = 0; i < n; i++) if (livre[i] && !eFora[zl.rot[i]] && dentro[i]) areas[zl.rot[i] - 1]++;
    zl.lista.forEach(c => { if (areas[c.id - 1] > corpo.area * .0013) { zonas.push({ area: areas[c.id - 1] / corpo.area, id: c.id }); mapa[c.id] = zonas.length; } });
    const dono = new Int32Array(n), fila = new Int32Array(n); let a = 0, b = 0;
    for (let i = 0; i < n; i++) { const z = livre[i] && dentro[i] && mapa[zl.rot[i]]; if (z) { dono[i] = z; fila[b++] = i; } }
    if (!zonas.length) { zonas.push({ area: 1 }); for (let i = 0; i < n; i++) if (dentro[i]) dono[i] = 1; }
    while (a < b) { const p = fila[a++], x = p % w; for (const q of [x && p - 1, x < w - 1 && p + 1, p - w, p + w]) if (q > 0 && q < n && dentro[q] && !dono[q]) { dono[q] = dono[p]; fila[b++] = q; } }
    // Toca no exterior? Barbatana ou cauda. Não toca? Olho ou boca.
    const toca = new Uint32Array(zonas.length + 1);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (dono[i] && (!dentro[i - 1] || !dentro[i + 1] || !dentro[i - w] || !dentro[i + w])) toca[dono[i]]++; }
    const maior = zonas.reduce((m, z, i) => z.area > zonas[m].area ? i : m, 0), tmp = new Float32Array(n);
    const zs = zonas.map((z, k) => {
      for (let i = 0; i < n; i++) tmp[i] = dono[i] === k + 1 ? 1 : 0;
      return { d: caminho(contornos(media(tmp, w, h, 1), w, h, .5), .7), area: +z.area.toFixed(4), tipo: k === maior ? 'corpo' : toca[k + 1] > w * .02 ? 'barbatana' : 'olho' };
    }).sort((p, q) => q.area - p.area);
    for (let i = 0; i < n; i++) tmp[i] = dentro[i];
    const silhueta = caminho(contornos(media(tmp, w, h, 1), w, h, .5), .7);
    // Tinta: contorno do próprio lápis
    const campo = new Float32Array(n), perto = dilata(Float32Array.from(B), w, h, 1);
    const tintaDe = teste => { for (let i = 0; i < n; i++) campo[i] = perto[i] && teste(i) ? d[i] : 0; return caminho(contornos(campo, w, h, T), .45); };
    const perto1 = new Int32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (perto[i]) for (const q of [i, i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) if (cs.rot[q]) { perto1[i] = cs.rot[q]; break; } }
    const tinta = tintaDe(i => perto1[i] === corpo.id);
    const soltas = cs.lista.filter(c => c !== corpo).map(c => ({ d: tintaDe(i => perto1[i] === c.id), x: c.x0, y: c.y0, w: c.x1 - c.x0, h: c.y1 - c.y0 })).filter(s => s.d);
    return { w, h, caixa: [corpo.x0, corpo.y0, corpo.x1 - corpo.x0, corpo.y1 - corpo.y0], tinta, silhueta, zonas: zs, soltas };
  }
  return { tracar, escuridao };
})();
