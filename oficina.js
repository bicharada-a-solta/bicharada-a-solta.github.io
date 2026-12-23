/* Oficina: fotografia -> traço limpo -> pintar -> água. */
const Oficina = (() => {
  const dlg = $('oficina'), CORES = ['#ffcf3f', '#ff9a3c', '#f4513b', '#ff7fa8', '#c86bd6', '#7a63d8', '#3f7de0', '#4cc3e8', '#35c2a0', '#7ccb4b', '#b9744a', '#ffffff', '#2b3444'];
  let foto = null, rot = 0, corte = [.02, .02, .96, .96], img = null, esc = null, papel = null, limpa = null, t = null, f = null, passado = [], cor = CORES[2];
  const passo = (n, titulo) => { for (const s of ['foto', 'limpar', 'pintar']) $('p-' + s).hidden = s !== n; $('oTitulo').textContent = titulo; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
  // Coordenadas do ponteiro no espaço do canvas, contando com object-fit: contain
  const onde = (c, e) => { const r = c.getBoundingClientRect(), k = Math.min(r.width / c.width, r.height / c.height); return [(e.clientX - r.left - (r.width - c.width * k) / 2) / k, (e.clientY - r.top - (r.height - c.height * k) / 2) / k, k]; };

  /* 1. fotografia */
  function novo() { f = null; foto = null; $('largar').hidden = false; $('corte').hidden = true; $('ficheiro').value = ''; passo('foto', 'Novo ' + Mar.palavras().ser); }
  async function le(file) {
    if (!file) return; const u = URL.createObjectURL(file), i = new Image; i.src = u;
    try { await i.decode(); } catch { $('largar').querySelector('span').textContent = 'Não consegui abrir este ficheiro. Experimenta uma fotografia JPEG ou PNG.'; return; }
    const k = Math.min(1, 2400 / Math.max(i.naturalWidth, i.naturalHeight)); foto = Peixe.tela(i.naturalWidth * k, i.naturalHeight * k); const g = foto.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, foto.width, foto.height); URL.revokeObjectURL(u);
    rot = 0; corte = [.02, .02, .96, .96]; $('largar').hidden = true; $('corte').hidden = false; verFoto();
  }
  const rodada = lado => { const q = rot % 2, w = q ? foto.height : foto.width, h = q ? foto.width : foto.height, k = Math.min(1, lado / Math.max(w, h)), c = Peixe.tela(w * k, h * k), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.translate(c.width / 2, c.height / 2); g.rotate(rot * Math.PI / 2); g.scale(k, k); g.drawImage(foto, -foto.width / 2, -foto.height / 2); return c; };
  let previa = null;
  function verFoto(manter) {
    if (!manter) previa = rodada(1000); const c = $('cFoto'), g = c.getContext('2d'), W = c.width = previa.width, H = c.height = previa.height, [x, y, w, h] = [corte[0] * W, corte[1] * H, corte[2] * W, corte[3] * H];
    g.drawImage(previa, 0, 0); g.fillStyle = 'rgba(10,30,50,.55)'; g.beginPath(); g.rect(0, 0, W, H); g.rect(x, y, w, h); g.fill('evenodd');
    const cr = c.getBoundingClientRect(), raio = 13 / (Math.min(cr.width / W, cr.height / H) || .6);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(x, y, w, h); g.fillStyle = '#e8432f'; for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { g.beginPath(); g.arc(a, b, raio, 0, 7); g.fill(); g.stroke(); }
  }
  const roda = d => { rot = (rot + d + 4) % 4; const [x, y, w, h] = corte; corte = d > 0 ? [1 - y - h, x, h, w] : [y, 1 - x - w, h, w]; verFoto(); };
  let pega = null;
  $('cFoto').onpointerdown = e => {
    const c = $('cFoto'), [px, py, k] = onde(c, e), x = px / c.width, y = py / c.height; c.setPointerCapture(e.pointerId); let m = null, d = 40 / k;
    for (const a of [0, 1]) for (const b of [0, 1]) { const q = Math.hypot((corte[0] + a * corte[2]) * c.width - px, (corte[1] + b * corte[3]) * c.height - py); if (q < d) { d = q; m = [a, b]; } }
    pega = { m, x, y, c: corte.slice() };
  };
  $('cFoto').onpointermove = e => {
    if (!pega) return; const c = $('cFoto'), [px, py] = onde(c, e), dx = px / c.width - pega.x, dy = py / c.height - pega.y, li = v => Math.max(0, Math.min(1, v)); let [x, y, w, h] = pega.c;
    if (pega.m) { let X = x + w, Y = y + h; pega.m[0] ? X = Math.max(x + .08, li(X + dx)) : x = Math.min(X - .08, li(x + dx)); pega.m[1] ? Y = Math.max(y + .08, li(Y + dy)) : y = Math.min(Y - .08, li(y + dy)); corte = [x, y, X - x, Y - y]; }
    else corte = [Math.max(0, Math.min(1 - w, x + dx)), Math.max(0, Math.min(1 - h, y + dy)), w, h]; verFoto(true);
  };
  $('cFoto').onpointerup = $('cFoto').onpointercancel = () => pega = null;
  $('ficheiro').onchange = e => le(e.target.files[0]); $('largar').ondragover = e => e.preventDefault(); $('largar').ondrop = e => { e.preventDefault(); le(e.dataTransfer.files[0]); };
  $('rodaE').onclick = () => roda(-1); $('rodaD').onclick = () => roda(1); $('outra').onclick = novo;

  /* 2. limpar */
  function prepara() {
    const c = rodada(1e4), x = corte[0] * c.width, y = corte[1] * c.height, w = corte[2] * c.width, h = corte[3] * c.height, k = 1100 / Math.max(w, h);
    papel = Peixe.tela(w * k, h * k); const g = papel.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(c, x, y, w, h, 0, 0, papel.width, papel.height);
    img = g.getImageData(0, 0, papel.width, papel.height); esc = Tracar.escuridao(img); limpa = { sens: .5, apaga: [], fecha: [], passos: [] }; $('sens').value = .5; $('verFoto').checked = false; passo('limpar', 'Limpar o desenho'); calcula();
  }
  function calcula() {
    t = Tracar.tracar(img, limpa, esc); const c = $('cLimpa'); c.width = papel.width; c.height = papel.height; mostra();
    const cheio = t && t.zonas[0].area > .25 && t.caixa[2] * t.caixa[3] > c.width * c.height * .08; $('irPintar').disabled = !t;
    $('dica').textContent = !t ? 'Não encontrei traço nenhum. Puxa o lápis clarinho para a direita ou volta atrás e ajusta a moldura.' : cheio ? 'O que está a amarelo é o corpo. Apaga o que não fizer parte do desenho.' : 'O contorno parece aberto. Escolhe "Tapar buraco" e risca por cima da falha: a linha não aparece no desenho, só segura a cor.';
  }
  function mostra(vivo) {
    const g = $('cLimpa').getContext('2d'); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, papel.width, papel.height); if ($('verFoto').checked) g.drawImage(papel, 0, 0);
    if (t) { if (!$('verFoto').checked) { g.fillStyle = '#ffe08a'; g.fill(Peixe.p2(t.silhueta)); } g.fillStyle = $('verFoto').checked ? 'rgba(232,67,47,.75)' : Peixe.TINTA; g.fill(Peixe.p2(t.tinta), 'evenodd'); for (const s of t.soltas) g.fill(Peixe.p2(s.d), 'evenodd'); }
    g.strokeStyle = '#1f8fd0'; g.lineWidth = 4; g.setLineDash([10, 8]); const w = papel.width; for (const [a, b, c, d] of vivo ? [...limpa.fecha, vivo] : limpa.fecha) { g.beginPath(); g.moveTo(a * w, b * w); g.lineTo(c * w, d * w); g.stroke(); } g.setLineDash([]);
  }
  let gesto = null;
  $('cLimpa').onpointerdown = e => { const c = $('cLimpa'), [x, y, k] = onde(c, e), w = c.width; c.setPointerCapture(e.pointerId); gesto = { fecha: $('fl-fechar').checked, x: x / w, y: y / w, r: 14 / k / w, n: 0 }; $('cLimpa').onpointermove(e); };
  $('cLimpa').onpointermove = e => {
    if (!gesto) return; const c = $('cLimpa'), w = c.width, [px, py] = onde(c, e), x = px / w, y = py / w;
    if (gesto.fecha) { gesto.f = [gesto.x, gesto.y, x, y]; return mostra(gesto.f); }
    const L = Math.max(1, Math.ceil(Math.hypot(x - gesto.x, y - gesto.y) / (gesto.r * .6))), g = c.getContext('2d'); g.fillStyle = 'rgba(232,67,47,.35)';
    for (let i = 1; i <= L; i++) { const a = { x: gesto.x + (x - gesto.x) * i / L, y: gesto.y + (y - gesto.y) * i / L, r: gesto.r }; limpa.apaga.push(a); gesto.n++; g.beginPath(); g.arc(a.x * w, a.y * w, a.r * w, 0, 7); g.fill(); } gesto.x = x; gesto.y = y;
  };
  $('cLimpa').onpointerup = $('cLimpa').onpointercancel = () => { if (!gesto) return; if (gesto.fecha) { limpa.fecha.push(gesto.f); limpa.passos.push(0); } else limpa.passos.push(gesto.n); gesto = null; calcula(); };
  $('desfazL').onclick = () => { if (!limpa.passos.length) return; const n = limpa.passos.pop(); n ? limpa.apaga.splice(-n) : limpa.fecha.pop(); calcula(); };
  $('sens').onchange = e => { limpa.sens = +e.target.value; calcula(); }; $('verFoto').onchange = () => mostra();
  $('irLimpar').onclick = prepara; $('voltarFoto').onclick = () => passo('foto', 'Novo ' + Mar.palavras().ser);
  $('irPintar').onclick = () => {
    const a = Math.random() * 11 | 0, b = (a + 3 + (Math.random() * 4 | 0)) % 11;
    abre({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ordem: Date.now(), nome: '', nado: 'calmo', soltas: 'sempre', tam: 1, ...(Mar.mundo() === 'selva' ? { mundo: 'selva', onde: 'chao' } : {}), riscos: [], t, cores: t.zonas.map(z => z.tipo === 'corpo' ? CORES[a] : z.tipo === 'olho' ? '#ffffff' : CORES[b]) }, true);
  };

  /* 3. pintar */
  let eNovo = false, vista = null;
  function abre(p, novoPeixe) {
    f = JSON.parse(JSON.stringify(p)); eNovo = !!novoPeixe; passado = []; for (const e of document.querySelectorAll('[name=dir]')) e.checked = e.value === f.dir; for (const c of ['nome', 'nado', 'soltas', 'tam']) $(c).value = f[c] ?? ''; $('onde').value = f.onde || 'chao'; $('papel').value = f.papel || '';
    const P = Mar.palavras(); $('papel').options[0].textContent = P.ser === 'peixe' ? 'Um peixe' : 'Um animal'; $('papel').options[1].textContent = P.aCana; $('lNado').textContent = P.como; [...$('nado').options].forEach((o, i) => o.textContent = P.nado[i]); $('tirar').textContent = P.tirar; $('cxPapel').hidden = !eNovo;
    marcaFogo = false; laco = null; dizCospe(''); botoesCospe(); papeis(); $('tirar').hidden = eNovo || f.oculto || !!f.papel; $('apagar').hidden = eNovo || !(f.oculto || f.papel) || Mar.original(f.id); $('apagar').textContent = 'Apagar de vez'; $('erro').hidden = $('erroDir').hidden = true;
    passo('pintar', eNovo ? 'Pintar o desenho' : 'Pintar ' + (f.papel ? P.aCana.replace('A ', 'a ') : f.nome || 'o ' + P.ser)); pinta();
  }
  // Um desenho pode ser um bicho ou a arma de quem os quer apanhar; a arma não tem nome nem anda
  function papeis() { const a = !!f.papel; $('cxNome').hidden = $('cxDir').hidden = $('cxNado').hidden = $('cxTam').hidden = $('cxCospe').hidden = a; $('cxOnde').hidden = a || f.mundo !== 'selva'; $('cxSoltas').hidden = a || !f.t.soltas.length; $('guardar').textContent = !a && (eNovo || f.oculto) ? Mar.palavras().por : 'Guardar'; }
  $('papel').oninput = e => { if (e.target.value) f.papel = e.target.value; else delete f.papel; papeis(); }; $('onde').oninput = e => f.onde = e.target.value;
  function pinta() { const cx = Peixe.caixa(f, true), k = 1100 / cx[2], im = Peixe.pinta(f, k, cx, true), c = $('cPinta'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); vista = { cx, k }; $('desfazP').disabled = !passado.length; verLaco(laco || (marcaFogo ? null : f.cospe?.corte)); }
  /* o que sai da boca: uma linha à volta do fogo separa-o do corpo */
  let marcaFogo = false, laco = null;
  const dizCospe = s => { $('cospeDica').textContent = s; $('cospeDica').hidden = !s; };
  function botoesCospe() { $('cospe').setAttribute('aria-pressed', marcaFogo); $('cospe').textContent = marcaFogo ? 'Cancelar' : f.cospe ? 'Marcar outra vez' : 'Cospe fogo!'; $('naoCospe').hidden = !f.cospe || marcaFogo; }
  $('cospe').onclick = () => { marcaFogo = !marcaFogo; laco = null; botoesCospe(); dizCospe(marcaFogo ? 'Faz uma linha no desenho, com o dedo, à volta do fogo todo. Passa rente à boca, sem apanhar a cabeça.' : ''); pinta(); };
  $('naoCospe').onclick = () => { delete f.cospe; dizCospe(''); botoesCospe(); pinta(); };
  function separa(p) {
    const t = f.t, k = 400 / Math.max(t.w, t.h), W = Math.ceil(t.w * k), H = Math.ceil(t.h * k), pol = new Path2D(); pol.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) pol.lineTo(p[i], p[i + 1]); pol.closePath();
    const mapa = faz => { const g = Peixe.tela(W, H).getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, k, 0, 0); faz(g); return g.getImageData(0, 0, W, H).data; };
    const corpo = mapa(g => { g.fill(Peixe.p2(t.silhueta)); g.fill(Peixe.p2(t.tinta), 'evenodd'); }), dentro = mapa(g => g.fill(pol)), gp = Peixe.tela(1, 1).getContext('2d');
    const soltas = t.soltas.map((s, i) => gp.isPointInPath(pol, s.x + s.w / 2, s.y + s.h / 2) ? i : -1).filter(i => i >= 0), cx = () => [1e9, 1e9, -1e9, -1e9], A = cx(), B = cx(), junta = (c, x, y) => { c[0] = Math.min(c[0], x); c[1] = Math.min(c[1], y); c[2] = Math.max(c[2], x); c[3] = Math.max(c[3], y); };
    let na = 0, nb = 0, sx = 0, sy = 0, n = 0; const e = (x, y) => corpo[(y * W + x) * 4 + 3] > 127, d = (x, y) => dentro[(y * W + x) * 4 + 3] > 127;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (e(x, y)) { if (d(x, y)) { na++; junta(A, x, y); if ((e(x + 1, y) && !d(x + 1, y)) || (e(x - 1, y) && !d(x - 1, y)) || (e(x, y + 1) && !d(x, y + 1)) || (e(x, y - 1) && !d(x, y - 1))) { sx += x; sy += y; n++; } } else { nb++; junta(B, x, y); } }
    for (const i of soltas) { const s = t.soltas[i]; junta(A, s.x * k, s.y * k); junta(A, (s.x + s.w) * k, (s.y + s.h) * k); na += s.w * s.h * k * k * .5; }
    if (na < (na + nb) * .004) return 'Não apanhei nada lá dentro. Tenta outra vez, à volta do fogo todo.'; if (nb < (na + nb) * .15) return 'Apanhaste o bicho quase todo. Contorna só o fogo.';
    if (!n) { // fogo solto: a boca é o ponto do corpo mais perto dele
      const mx = (A[0] + A[2]) / 2, my = (A[1] + A[3]) / 2; let m = 1e9; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (e(x, y) && !d(x, y)) { const q = Math.hypot(x - Math.max(A[0], Math.min(A[2], x)), y - Math.max(A[1], Math.min(A[3], y))) + Math.hypot(x - mx, y - my) * .01; if (q < m) { m = q; sx = x; sy = y; } } n = 1;
    }
    const r = c => [c[0], c[1], c[2] - c[0], c[3] - c[1]].map(v => Math.round(v / k)); f.cospe = { corte: p, corpo: r(B), chama: r(A), boca: [Math.round(sx / n / k), Math.round(sy / n / k)], ...(soltas.length ? { soltas } : {}) }; return '';
  }
  function verLaco(p) { if (!p) return; const g = $('cPinta').getContext('2d'), { cx, k } = vista; g.save(); g.setTransform(k, 0, 0, k, -cx[0] * k, -cx[1] * k); g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); if (!laco) { g.closePath(); g.fillStyle = 'rgba(232,67,47,.18)'; g.fill(); } g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#fffdf6'; g.lineWidth = 11; g.stroke(); g.setLineDash([16, 14]); g.strokeStyle = '#e8432f'; g.lineWidth = 6; g.stroke(); g.restore(); }
  const lembra = () => { passado.push(JSON.stringify([f.cores, f.riscos])); if (passado.length > 60) passado.shift(); };
  let risca = null, pend = 0; const noPeixe = e => { const [x, y] = onde($('cPinta'), e); return [Math.round(x / vista.k + vista.cx[0]), Math.round(y / vista.k + vista.cx[1])]; };
  $('cPinta').onpointerdown = e => {
    const [x, y] = noPeixe(e); e.preventDefault(); if (marcaFogo) { $('cPinta').setPointerCapture(e.pointerId); laco = [x, y]; return; }
    if ($('fp-balde').checked) {
      const g = Peixe.tela(1, 1).getContext('2d'); let m = -1; f.t.zonas.forEach((z, i) => { if (g.isPointInPath(Peixe.p2(z.d), x, y)) m = i; }); if (m < 0) return;
      lembra(); f.cores[m] = cor; return pinta();
    }
    $('cPinta').setPointerCapture(e.pointerId); lembra(); risca = { c: cor, e: +$('grosso').value, p: [x, y] }; (f.riscos ||= []).push(risca); pinta();
  };
  $('cPinta').onpointermove = e => { if (!risca && !laco) return; const [x, y] = noPeixe(e), p = laco || risca.p, n = p.length; if (Math.hypot(x - p[n - 2], y - p[n - 1]) < 5) return; p.push(x, y); if (!pend) pend = requestAnimationFrame(() => { pend = 0; if (f) pinta(); }); };
  $('cPinta').onpointerup = $('cPinta').onpointercancel = () => {
    risca = null; if (!laco) return; const p = laco; laco = null; const erro = p.length < 12 ? 'A linha ficou muito curta. Tenta outra vez, à volta do fogo todo.' : separa(p);
    if (!erro) { marcaFogo = false; botoesCospe(); } dizCospe(erro || 'Já está! Guarda e toca-lhe para o ver cuspir.'); pinta();
  };
  $('desfazP').onclick = () => { if (passado.length) { [f.cores, f.riscos] = JSON.parse(passado.pop()); pinta(); } };
  const NOMES = ['Amarelo', 'Laranja', 'Vermelho', 'Rosa', 'Lilás', 'Roxo', 'Azul', 'Azul claro', 'Verde-água', 'Verde', 'Castanho', 'Branco', 'Preto'];
  const marca = b => { for (const x of $('cores').children) x.setAttribute('aria-pressed', x === b); };
  CORES.forEach((c, i) => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', NOMES[i]); b.title = NOMES[i]; b.onclick = () => { cor = c; marca(b); }; $('cores').append(b); });
  { const i = document.createElement('input'); i.type = 'color'; i.id = 'corLivre'; i.value = '#00a6a6'; i.title = 'Outra cor'; i.setAttribute('aria-label', 'Outra cor'); i.oninput = i.onclick = () => { cor = i.value; marca(i); }; $('cores').append(i); marca($('cores').children[2]); }
  for (const e of document.querySelectorAll('[name=dir]')) e.onchange = () => { f.dir = e.value; $('erroDir').hidden = true; };
  for (const c of ['nome', 'nado', 'soltas']) $(c).oninput = e => f[c] = e.target.value; $('tam').oninput = e => f.tam = +e.target.value;
  async function grava(b, faz) { b.disabled = true; $('erro').hidden = true; try { await faz(); dlg.close(); } catch (e) { if (e.message === 'dir') { $('erroDir').hidden = false; $('cxDir').scrollIntoView(); b.disabled = false; return; } $('erro').textContent = e.message === 'grande' ? 'O desenho tem riscos a mais para caber na memória. Desfaz alguns riscos de lápis de cor e tenta outra vez.' : 'Não consegui guardar. O desenho continua aqui, tenta outra vez daqui a pouco.'; $('erro').hidden = false; } b.disabled = false; }
  $('guardar').onclick = e => grava(e.target, () => { f.nome = f.nome.trim(); if (!f.papel && !f.dir) throw Error('dir'); if (!f.papel) f.oculto = false; return Mar.guarda(f); });
  $('tirar').onclick = e => grava(e.target, () => { f.oculto = true; return Mar.guarda(f); });
  $('apagar').onclick = e => { if (e.target.textContent !== 'Apagar mesmo?') { e.target.textContent = 'Apagar mesmo?'; return; } grava(e.target, () => Mar.apaga(f.id)); };
  $('novo').onclick = novo; $('fechar').onclick = () => dlg.close(); dlg.onclose = () => { f = null; risca = null; };

  // Se a página for atualizada a meio de uma pintura, volta ao mesmo sítio
  const hot = window.claude?.hot; hot?.snapshot?.(() => f && dlg.open ? { f, eNovo } : {}); const volta = d => { if (d?.f) { $('inicio').close(); abre(d.f, d.eNovo); } }; hot?.ready ? hot.ready(volta) : volta(hot?.data);
  return { abre, novo };
})();
