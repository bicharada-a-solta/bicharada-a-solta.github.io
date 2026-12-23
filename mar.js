/* O aquário: cenário, natação, comida e lista de peixes. */
const $ = id => document.getElementById(id);
const Mar = (() => {
  const cv = $('mar'), g = cv.getContext('2d'), parado = matchMedia('(prefers-reduced-motion: reduce)'), noite = matchMedia('(prefers-color-scheme: dark)');
  let W = 0, H = 0, dpr = 1, fundo = null, t = 0, ant = 0, base = {}, extra = {}, escolhido = null, placaT = 0;
  const vivos = new Map(), comida = [], bolhas = [], al = (a, b) => a + Math.random() * (b - a);
  let mundo = 'mar'; try { if (localStorage.getItem('aquario-mundo') === 'selva') mundo = 'selva'; } catch {}
  const M = () => MUNDOS[mundo], selva = () => mundo === 'selva', doMundo = f => f?.mundo === 'selva' ? 'selva' : 'mar', noChao = v => selva() && v.f.onde !== 'voa';
  const escuro = () => { const d = document.documentElement.dataset.theme; return d ? d === 'dark' : noite.matches; };

  /* cenário em recortes de papel */
  function onda(c, y, amp, comp, fase, cor) { c.fillStyle = cor; c.beginPath(); c.moveTo(0, H); c.lineTo(0, y); for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, y + Math.sin(x / comp + fase) * amp + Math.sin(x / comp * 2.3 + fase) * amp * .35); c.lineTo(W, H); c.fill(); }
  function cenario() {
    const n = escuro(), a = n ? ['#1f5a8f', '#1a4c80', '#163f70', '#123361', '#0e2852'] : ['#8be3d6', '#5dd0cd', '#38bcc4', '#1fa3b4', '#13869f'];
    fundo = Peixe.tela(W * dpr, H * dpr); const c = fundo.getContext('2d'); c.scale(dpr, dpr); if (selva()) return Selva.cenario(c, W, H, n);
    c.fillStyle = a[0]; c.fillRect(0, 0, W, H);
    c.fillStyle = n ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.2)';
    for (const [x, l] of [[.18, .1], [.42, .06], [.63, .13]]) { c.beginPath(); c.moveTo(W * x, 0); c.lineTo(W * (x + l), 0); c.lineTo(W * (x + l * 2.6 - .14), H); c.lineTo(W * (x - .2), H); c.fill(); }
    [.2, .4, .6, .79].forEach((y, i) => { onda(c, H * y + 4, 11, 95 + i * 34, i * 1.9, 'rgba(4,40,70,.10)'); onda(c, H * y, 11, 95 + i * 34, i * 1.9, a[i + 1]); });
    // rochas com um lado em sombra
    const rocha = (x, w, h, cor, som) => { const y = H; c.fillStyle = cor; c.beginPath(); c.moveTo(x - w, y); c.bezierCurveTo(x - w, y - h * .9, x - w * .35, y - h * 1.1, x, y - h); c.bezierCurveTo(x + w * .5, y - h * .85, x + w * .8, y - h * .5, x + w, y); c.fill(); c.fillStyle = som; c.beginPath(); c.moveTo(x, y - h); c.bezierCurveTo(x + w * .5, y - h * .85, x + w * .8, y - h * .5, x + w, y); c.lineTo(x + w * .2, y); c.quadraticCurveTo(x + w * .35, y - h * .5, x, y - h); c.fill(); };
    const u = Math.min(W, 1100) / 10;
    rocha(W * .84, u * 1.9, H * .3, n ? '#4a3f82' : '#7a5ea8', n ? '#3a3170' : '#65498f'); rocha(W * .97, u * 1.3, H * .2, n ? '#6b4a8c' : '#a472b8', n ? '#563a78' : '#8a5aa0'); rocha(W * .08, u * 1.2, H * .17, n ? '#4a3f82' : '#7a5ea8', n ? '#3a3170' : '#65498f');
    onda(c, H - 34, 8, 140, .6, 'rgba(4,40,70,.16)'); onda(c, H - 28, 8, 140, .6, n ? '#3b3a6b' : '#ffd27a');
  }
  const algas = [[.04, .3, 0], [.1, .42, 1], [.15, .24, 2], [.7, .26, 1], [.75, .38, 0], [.93, .34, 2], [.36, .15, 2], [.4, .2, 0]];
  function alga([fx, fh, k], i) {
    const n = escuro(), cor = (n ? ['#2f8f6b', '#c2456b', '#d9824a'] : ['#2f9e5b', '#ff5d73', '#ff8f4a'])[k], x = W * fx, h = H * fh, v = Math.sin(t * .9 + i * 1.7), l = Math.min(26, W * .03);
    g.fillStyle = cor; g.beginPath(); g.moveTo(x - l * .5, H); const N = 6;
    const px = s => x + Math.sin(s * 3 + t * .9 + i) * 9 * s + v * 14 * s * s;
    for (let j = 1; j <= N; j++) { const s = j / N, s0 = (j - .5) / N; g.quadraticCurveTo(px(s0) - l * 1.3 * (1.1 - s0), H - h * s0, px(s) - l * .25 * (1 - s), H - h * s); }
    for (let j = N; j >= 1; j--) { const s = (j - 1) / N, s0 = (j - .5) / N; g.quadraticCurveTo(px(s0) + l * 1.3 * (1.1 - s0), H - h * s0, px(s) + l * .25 * (1 - s), H - h * s); }
    g.fill();
  }

  /* peixes */
  // Um desenho com papel 'cana' não é peixe: é a cana de pesca (gancho = ponto do desenho onde o peixe morde)
  // Cada mundo tem a sua; vale a mais recente. Sem ganchos marcados, pendura-se pelo meio do topo.
  let cana = null; const canas = {};
  const todos = () => {
    const m = {}, c = {}; for (const id of new Set([...Object.keys(base), ...Object.keys(extra)])) { const f = { ...base[id], ...extra[id], id }; if (!f.t) continue; if (f.papel === 'cana') { const w = doMundo(f); if (!c[w] || (f.ordem || 0) > (c[w].ordem || 0)) c[w] = f; } else m[id] = f; }
    for (const w of ['mar', 'selva']) { const f = c[w]; if (!f) { canas[w] = null; continue; } const [x, y, l, h] = f.t.caixa, ch = JSON.stringify([f.id, f.t.tinta.length, f.cores, f.riscos]); if (canas[w]?.ch !== ch) canas[w] = { ch, f: { ...f, solto: !f.gancho, gancho: f.gancho || [x + l / 2, y + h], ponta: f.ponta || [x + l / 2, y] } }; }
    cana = canas[mundo]; return m;
  };
  const daqui = () => Object.fromEntries(Object.entries(todos()).filter(([, f]) => doMundo(f) === mundo));
  // Com muitos peixes, encolhem um pouco para caberem todos
  const cheio = () => Math.min(1, Math.sqrt((W < 700 ? 9 : 14) / Math.max(1, vivos.size)));
  function medidas(v) {
    const f = v.f, cx = Peixe.caixa(f), b = Math.max(54, Math.min(165, Math.sqrt(W * H) * .15 * cheio()));
    v.k = Math.min(b / Math.sqrt(cx[2] * cx[3]) * (f.tam || 1), W * .5 / cx[2]) * v.z; v.w = cx[2] * v.k; v.h = cx[3] * v.k;
    v.img = Peixe.pinta(f, v.k * dpr, cx); v.cx = cx; v.fogo = null; v.grito = null; v.bol = null;
    if (f.cospe) { const [x, y, w, h] = f.cospe.chama, c = [x - 14, y - 14, w + 28, h + 28]; v.fogo = { c, img: Peixe.pinta(f, v.k * dpr * 1.4, c, false, true) }; }
    const so = Peixe.resto(f); if (so.length && f.soltas === 'toque') v.grito = Peixe.solta(so, v.k * dpr * 1.5);
    if (so.length && f.soltas === 'bolhas') v.bol = so.slice().sort((a, b) => a.w * a.h - b.w * b.h).map(s => Peixe.solta([s], v.k * dpr, true));
  }
  function sincroniza() {
    const m = daqui(), ativos = Object.values(m).filter(f => !f.oculto), cols = Math.max(2, Math.round(Math.sqrt(ativos.length * W / H))), lin = Math.ceil(ativos.length / cols);
    for (const id of [...vivos.keys()]) if (!m[id] || m[id].oculto) vivos.delete(id);
    ativos.forEach((f, i) => {
      const chave = JSON.stringify([f.cores, f.riscos, f.dir, f.nado, f.soltas, f.tam, f.nome, f.cospe, f.onde, f.t.tinta.length]); let v = vivos.get(f.id);
      if (!v) { const l = i / cols | 0; vivos.set(f.id, v = { x: W * ((i % cols) + .5 + (l % 2 ? .12 : -.12)) / cols, y: H * (.24 + .6 * (l + .5) / lin), vx: i % 2 ? 1 : -1, vy: 0, z: .88 + (i * 37 % 10) / 36, fase: i * 1.3, vira: i % 2 ? 1 : -1, ramo: i % 2, pulo: 0, agito: 0, gole: 0, prox: 2 + i, bi: 0 }); alvo(v); }
      if (v.chave !== chave) { v.chave = chave; v.f = f; medidas(v); if (noChao(v)) v.y = casa(v); }
    });
    enche();
    if (cheio() !== lotacao) { lotacao = cheio(); for (const v of vivos.values()) medidas(v); }
    lista(m); if ($('inicio').open) cartoes(); $('vazio').hidden = !selva() || ativos.length > 0;
  }
  let lotacao = 1;
  function lista(m) {
    const el = $('lista'), fs = Object.values(m).sort((a, b) => !!a.oculto - !!b.oculto || (a.ordem || 0) - (b.ordem || 0));
    el.replaceChildren(...fs.map(f => {
      const b = document.createElement('button'), cx = Peixe.caixa(f, !!f.cospe), n = document.createElement('span'); n.textContent = f.nome || 'Sem nome';
      b.append(Peixe.pinta(f, 180 / Math.max(cx[2], cx[3] * 1.4), cx, !!f.cospe), n); if (f.oculto) { b.className = 'fora'; b.title = M().fora; }
      else if (vivos.get(f.id)?.balde) { b.className = 'preso'; n.textContent = selva() ? 'Na jaula' : 'No balde'; b.setAttribute('aria-label', (f.nome || 'Sem nome') + ', ' + M().naPrisao); b.insertAdjacentHTML('beforeend', selva() ? '<svg viewBox="0 0 52 36" aria-hidden="true"><path d="M4 4h44v29H4zM13 4v29M22 4v29M31 4v29M40 4v29" fill="none" stroke="#fffdf6" stroke-width="7" stroke-linejoin="round"/><path d="M4 4h44v29H4zM13 4v29M22 4v29M31 4v29M40 4v29" fill="none" stroke="#1b2a3b" stroke-width="3" stroke-linejoin="round"/></svg>' : '<svg viewBox="0 0 52 36" aria-hidden="true"><path d="M4 4h44l-6 29H10z" fill="#3f7de0" stroke="#1b2a3b" stroke-width="3" stroke-linejoin="round"/><path d="M7 12h38" stroke="#fffdf6" stroke-width="3"/></svg>'); }
      b.onclick = () => { if (f.oculto) return Oficina.abre(f); toca(vivos.get(f.id)); }; return b;
    }));
  }
  function alvo(v) { v.ax = al(.08, .92) * W; v.ay = (selva() ? al(.2, .6) : al(.2, .86)) * H; v.at = t + al(5, 11); }
  function toca(v) {
    if (!v) return;
    if (v.balde) return missao();
    if (anz?.preso === v) return puxao();
    if (anz?.alvo === v) { anz.alvo = null; anz.pausa = t + Math.max(.4, 1.7 - .12 * forca()); v.medo = t + Math.max(3, 7.4 - .4 * forca()); }
    if (anz && anz.fase !== 'sobe' && anz.fase !== 'cortado') { if (v.fogo) return cuspir(v); if (v.grito) return gritar(v); }
    escolhido = v; v.agito = 2.2; v.prox = 0; if (v.f.dir !== 'frente') alvo(v); if (anz) { v.ax = anz.x < W / 2 ? W * .9 : W * .1; v.at = t + 3; }
    if (v.fogo) { // vira-se primeiro se a chama fosse sair do ecrã
      const l = Math.sign(v.vira) || 1, fim = v.x + l * (v.w * .5 + v.fogo.c[2] * v.k * 1.3), falta = fim < 0 || fim > W; v.agito = falta ? 3.1 : 2.6; v.quer = falta ? (v.x < W / 2 ? 1 : -1) : l;
      if (falta && parado.matches) v.vira = v.quer; v.ax = v.x + v.quer * W * .4; v.ay = v.y; v.at = t + 3.2;
    }
    if (!v.bol && !v.grito && !v.fogo) for (let i = 0; i < 5; i++) bolhas.push({ x: v.x + v.vira * v.w * .45, y: v.y, r: al(3, 8), s: al(-.1, .5), n: al(0, 6) });
    $('placaNome').textContent = v.f.nome || 'Sem nome'; $('placaVirar').hidden = v.f.dir === 'frente'; $('placa').hidden = false; clearTimeout(placaT); placaT = setTimeout(() => { if (!$('placa').contains(document.activeElement)) $('placa').hidden = true; }, 7000);
  }
  /* pesca: o anzol desce, atrai um peixe e puxa-o. O Gritão avisa, o Boca de Fogo queima o fio.
     Nenhum desenho é apagado: um peixe novo esvazia o balde.
     jogo.v = vitórias (nunca descem), jogo.f = força do pescador (desce com um peixe novo), jogo.r = vitórias desde o último peixe novo. */
  let modo = 'atrevido'; try { const x = localStorage.getItem('aquario-modo'); if (['manso', 'atrevido', 'feroz'].includes(x)) modo = x; } catch {}
  let anz = null, pesca = true, proxAnz = 10, jogo = { balde: [], v: 0, f: 0, r: 0, quando: 0 }; const ecos = [];
  try { pesca = localStorage.getItem('aquario-pesca') !== 'nao'; const g = JSON.parse(localStorage.getItem('aquario-jogo') || 'null');
    // versão antiga: as vitórias voltavam a zero com um peixe novo; o recorde guarda as que se perderam
    if (g) jogo = 'f' in g ? { ...jogo, ...g } : { balde: g.balde || [], v: g.v < g.rec ? g.v + g.rec : g.v || 0, f: g.v || 0, r: g.v || 0, quando: 1 }; } catch {}
  const nomeDe = v => v.f.nome || `O ${M().ser} sem nome`, ativa = () => pesca && !parado.matches, livres = () => [...vivos.values()].filter(v => !v.balde), presos = () => vivos.size - livres().length;
  const mare = () => 1 + Math.floor(jogo.v / 3), forca = () => modo === 'manso' ? 1 + Math.floor(jogo.f / 4) : modo === 'feroz' ? 3 + Math.floor(jogo.f / 3) : 1 + Math.floor(jogo.f / 3), puxoes = () => modo === 'manso' ? Math.min(10, 2 + forca()) : Math.min(12, 4 + forca()), chamas = () => modo === 'manso' ? Math.min(5, 2 + Math.floor(forca() / 4)) : Math.min(6, 3 + Math.floor(forca() / 4)), cabe = () => Math.min(4, Math.max(vivos.size > 2 ? 2 : 1, vivos.size - 2)), faltam = () => selva() ? Math.max(0, 3 - vivos.size) : 0, acabou = () => presos() >= cabe();
  const gravaJogo = () => { jogo.quando = Math.max(Date.now(), jogo.quando + 1); guardaLocal(); envia(); };
  const guardaLocal = () => { try { localStorage.setItem('aquario-jogo', JSON.stringify(jogo)); } catch {} };
  function placar() { const b = $('placar'); b.hidden = !ativa(); b.textContent = acabou() ? `${M().cheia}! Ver missão` : faltam() ? `Desenha mais ${faltam()} ${faltam() === 1 ? 'animal' : 'animais'}` : `${M().nivel} ${mare()} · ${jogo.v} ${jogo.v === 1 ? 'vitória' : 'vitórias'} · ${M().prisao} ${presos()}/${cabe()}`; b.classList.toggle('forte', acabou()); }
  function enche() { for (const v of vivos.values()) v.balde = ativa() && jogo.balde.includes(v.f.id); placar(); }
  const festeja = () => { const b = $('placar'); b.classList.remove('salta'); void b.offsetWidth; b.classList.add('salta'); };
  function vence(n, texto) {
    const m = mare(); jogo.v += n; jogo.f += n; jogo.r += n; gravaJogo(); placar(); festeja();
    for (let i = 0; i < 14; i++) bolhas.push({ x: anz.x + al(-60, 60), y: Math.min(H - 30, anz.y + al(-40, 40)), r: al(3, 10), s: al(-.2, .5), n: al(0, 6) });
    avisa(mare() > m ? `${texto} ${M().nivel} ${mare()}: o ${M().quem} vem mais depressa!` : texto, 4500);
  }
  const lanca = () => { const x = al(W > 700 ? .42 : .25, .8) * W; anz = { x, tx: x, y: -30, fundo: al(.45, .68) * H, fase: 'desce', toques: 0, pausa: 0, salto: 0, fogo: 0, yq: 0, lado: 0, aviso: t + .7 }; };
  const recolhe = () => { anz.fase = 'sobe'; anz.alvo = anz.preso = null; proxAnz = t + Math.max(5, al(14, 22) - 2 * forca()) + (modo === 'manso' ? 3 : 0); };
  function foge(v, seg) { v.medo = t + seg; v.agito = Math.max(v.agito, 1.4); v.ax = anz.x < W / 2 ? W * al(.75, .95) : W * al(.05, .25); v.ay = al(.3, .85) * H; v.at = t + 3; }
  function puxao(n = 1) {
    const v = anz.preso; anz.y = Math.min(H * .8, anz.y + 14); anz.salto = 1; for (let i = 0; i < 3; i++) bolhas.push({ x: anz.x + al(-14, 14), y: anz.y, r: al(3, 7), s: 0, n: al(0, 6) });
    anz.toques += n; if (anz.toques < puxoes()) return; vence(1, `${nomeDe(v)} escapou!`); recolhe(); v.medo = t + 12; v.agito = 1.6; v.vy = 60; v.ax = v.x < W / 2 ? W * .85 : W * .15; v.ay = H * .7; v.at = t + 3;
  }
  function gritar(v) {
    if (v.voz > t) { v.agito = .5; return avisa(`${nomeDe(v)} ficou sem voz. Espera ${Math.ceil(v.voz - t)} segundos.`, 2000); }
    v.voz = t + 12; v.agito = 2.2; for (let i = 0; i < 4; i++) ecos.push({ x: v.x, y: v.y, s: -i * .22 });
    if (anz.preso) return puxao(2); anz.alvo = null; anz.pausa = t + 2.4; for (const o of livres()) if (o !== v && !o.fogo) foge(o, 4);
  }
  const labareda = v => v.fogo.c[2] * v.k * 1.2;
  function cuspir(v) { if (v.arde > t) return; v.arde = t + 1.6; v.agito = 2.6; v.queima = t + .35; }
  function queima(v) {
    v.queima = 0; const l = Math.sign(v.vira), bx = v.x + l * v.w * .48, by = v.y + (v.f.cospe.boca[1] - v.cx[1]) * v.k - v.h / 2, d = (anz.x - bx) * l; if (d < -14 || d > labareda(v) || by > anz.y - 22 || anz.fase === 'sobe') return;
    anz.yq ||= by; anz.fogo++; for (let i = 0; i < 6; i++) bolhas.push({ x: anz.x, y: anz.yq, r: al(2, 5), s: 0, n: al(0, 6) });
    if (anz.fogo < chamas()) return; const p = anz.preso; vence(2, p ? `${nomeDe(v)} queimou a ${M().cana} e salvou ${p.f.nome || 'um ' + M().ser}!` : `${nomeDe(v)} queimou a ${M().cana}!`); recolhe(); anz.fase = 'cortado'; anz.corte = 0; anz.yc = anz.y; if (p) foge(p, 12);
  }
  function solta(v) { v.balde = false; v.x = al(.2, .8) * W; v.y = 0; v.vy = 90; v.agito = 1; v.medo = t + 20; alvo(v); v.ay = H * .6; for (let i = 0; i < 8; i++) bolhas.push({ x: v.x + al(-30, 30), y: v.h + al(0, 40), r: al(3, 9), s: 0, n: al(0, 6) }); }
  function estreou(f) {
    const p = [...vivos.values()].filter(v => v.balde), fim = acabou(), m = mare();
    jogo.v += 3; jogo.f = fim ? Math.floor(jogo.f * .4) : Math.max(0, jogo.f - 3);
    regista({ id: f.id, quando: Date.now(), peixe: f.id, nome: f.nome || '', mundo, salvos: p.length, cheio: fim, r: jogo.r, v: jogo.v, mare: mare() });
    jogo.r = 0; jogo.balde = jogo.balde.filter(id => !vivos.has(id)); gravaJogo(); p.forEach(solta); const v = vivos.get(f.id); if (v) v.medo = t + 60; proxAnz = Math.max(proxAnz, t + 12); lista(daqui()); placar(); festeja();
    if (ativa()) avisa(`${f.nome || `O ${M().ser} novo`} ${p.length ? `chegou, ${M().abriu} e salvou todos!` : M().chegou + '!'} Mais 3 vitórias${mare() > m ? `: já vão ${M().noNivel} ${mare()}` : ''}. ${faltam() ? '' : `O ${M().quem} ${selva() && vivos.size === 3 ? 'já anda por aí!' : 'ficou cansado.'}`}`, 8000);
  }
  function pescar(dt) {
    for (let i = ecos.length; i--;) if ((ecos[i].s += dt) > 1) ecos.splice(i, 1);
    if (!anz) { if (ativa() && t > proxAnz && !acabou() && !faltam() && livres().length > 1) lanca(); return; }
    for (const k of ['alvo', 'preso']) if (anz[k] && vivos.get(anz[k].f.id) !== anz[k]) { anz[k] = null; if (k === 'preso') recolhe(); }
    if (anz.fase !== 'cortado') for (const v of livres()) if (v.fogo && v.queima && t > v.queima) queima(v);
    anz.salto = Math.max(0, anz.salto - dt * 4); if (anz.fase !== 'puxa') anz.x += (anz.tx - anz.x) * Math.min(1, dt * 6);
    if (anz.aviso && t > anz.aviso) { anz.aviso = 0; const v = livres().find(v => v.grito && !(v.voz > t)); if (v) { gritar(v); avisa(`${nomeDe(v)} viu um ${M().arma}!`, 3500); } else avisa(`Vem aí um ${M().arma}!`, 3500); }
    const m = forca();
    if (anz.fase === 'desce') { anz.y += Math.min(420, 90 + 22 * m) * dt; if (anz.y >= anz.fundo) { anz.fase = 'espera'; anz.ate = t + 18; } }
    else if (anz.fase === 'espera') {
      if (t > anz.ate) { vence(1, `O ${M().quem} cansou-se de esperar!`); return recolhe(); }
      const longe = v => Math.hypot(v.x - anz.x, v.y - anz.y) + (v.fogo ? 220 : 0);
      if (!anz.alvo && t > anz.pausa) anz.alvo = livres().filter(v => !(v.medo > t) && v.agito <= 0 && !(v.fogo && m < 2)).sort((a, b) => longe(a) - longe(b))[0] || null;
      const v = anz.alvo; if (!v || v.aComer) return; const fr = v.f.dir === 'frente' || selva(); if (selva()) anz.y += (v.y - v.h * .15 - anz.y) * Math.min(1, dt * 2.2);
      if (Math.hypot(v.x + (fr ? 0 : v.vira * v.w * .45) - anz.x, v.y - anz.y) < 24 || Math.hypot(v.x - anz.x, v.y - anz.y) < v.h * .3) { anz.preso = v; anz.alvo = null; anz.fase = 'puxa'; anz.toques = 0; v.agito = 0; v.queima = 0; v.lado = Math.sign(v.vira) || 1; avisa(`O ${M().arma} apanhou ${v.f.nome || 'um ' + M().ser}! Toca-lhe ${puxoes()} vezes, depressa!`, 4500); }
    } else if (anz.fase === 'puxa') {
      const v = anz.preso, fr = v.f.dir === 'frente' || selva(); anz.y -= Math.max(38, H * .075) * (modo === 'manso' ? .75 : 1) * Math.min(4, 1 + .15 * (m - 1)) * dt; v.vira = v.lado; v.fase += dt * 14; v.vx = v.vy = 0;
      v.x = anz.x - (fr ? 0 : v.lado * v.w * .45 * Math.cos(1.15)); v.pulo = 0; v.y = anz.y + (selva() ? v.h * .34 : fr ? v.h * .1 : v.w * .45 * Math.sin(1.15));
      if (anz.y < -v.h * .3) {
        v.balde = true; jogo.balde = [...new Set([...jogo.balde, v.f.id])]; gravaJogo(); recolhe(); lista(daqui()); placar();
        if (acabou()) { avisa(`${M().estaCheia}! Só um desenho novo os salva.`, 6000); setTimeout(() => { if (acabou() && !document.querySelector('dialog[open]')) missao(); }, 1500); }
        else avisa(`Levaram ${v.f.nome || 'um ' + M().ser} para ${M().aPrisao}! Um desenho novo salva todos.`, 6000);
      }
    } else if (anz.fase === 'cortado') { anz.y += 210 * dt; anz.corte = (anz.corte || 0) + dt; if (anz.y > H + 50) anz = null; }
    else { anz.y -= 260 * dt; if (anz.y < -60) anz = null; }
  }

  /* missão: uma forma para um copiar e o outro acabar */
  const FORMAS = ['M60 8C92 8 108 50 100 74S70 102 48 96 10 70 18 44 38 8 60 8Z', 'M22 30C44 0 98 10 102 46S74 100 58 84 76 62 56 58 4 58 22 30Z', 'M20 18L98 26 90 92 28 84Z', 'M78 8C30 14 30 92 78 100 42 112 6 86 8 52S44 2 78 8Z', 'M28 82C2 80 6 46 30 48 30 18 66 14 72 36 98 28 112 54 96 66 108 84 86 92 72 82 60 96 38 94 28 82Z', 'M58 10L106 92 12 84Z', 'M60 6C66 34 100 56 92 82S34 108 26 80 54 34 60 6Z', 'M10 56C30 20 48 92 66 50S96 30 110 52C100 92 80 60 66 86S24 98 10 56Z'];
  let ultima = -1;
  function ideia() { let i; do i = Math.random() * FORMAS.length | 0; while (i === ultima); ultima = i; $('forma').setAttribute('d', FORMAS[i]); $('desafio').textContent = `Um copia esta forma para o papel, bem grande. O outro transforma-a num ${M().ser} que ${M().ideias[Math.random() * M().ideias.length | 0]}.`; }
  function missao() {
    const n = presos(), fim = acabou(); $('mTitulo').textContent = fim ? M().estaCheia + '!' : n ? (selva() ? 'Salva os animais da jaula' : 'Salva os peixes do balde') : 'Missão de desenho';
    $('mTexto').textContent = fim ? `Vão ${M().noNivel} ${mare()} com ${jogo.v} ${jogo.v === 1 ? 'vitória' : 'vitórias'}. As vitórias são vossas e não se perdem. Um ${M().ser} novo salva todos e dá mais 3.` : n ? `Há ${n} ${n === 1 ? M().ser : M().seres} à espera. Um ${M().ser} novo ${M().abre}, salva todos e dá mais 3 vitórias.` : faltam() ? `O caçador só aparece quando houver três animais. ${faltam() === 1 ? 'Falta 1' : `Faltam ${faltam()}`}, e cada um dá 3 vitórias.` : `${M().vazia}, mas cada ${M().ser} novo dá mais 3 vitórias e cansa o ${M().quem}.`;
    ideia(); $('missao').showModal();
  }
  $('outraIdeia').onclick = ideia; $('fechaMissao').onclick = () => $('missao').close(); $('jaDesenhei').onclick = () => { $('missao').close(); Oficina.novo(); }; $('placar').onclick = $('primeiro').onclick = missao;

  // Cana desenhada: cabo e anzol inteiros. Quando o fogo a corta, a parte de cima sobe e a de baixo cai.
  function canaDesenhada(x, y) {
    const f = cana.f, cx = Peixe.caixa(f, true), [gx, gy] = f.gancho, k = f.solto ? Math.min(.42, H * .3 / f.t.caixa[3], Math.min(220, W * .36) / f.t.caixa[2]) : Math.max(.24, Math.min(.42, H * .45 / f.t.caixa[3])); if (cana.k !== k * dpr) { cana.k = k * dpr; cana.img = Peixe.pinta(f, cana.k, cx, true); }
    const im = cana.img, w = cx[2] * k, h = cx[3] * k, X = x - (gx - cx[0]) * k, dy = (gy - cx[1]) * k - 8, corta = anz.fase === 'cortado', topo = W > 700 && !selva() ? 34 : 0;
    const parte = (a, b, Y) => { a = Math.max(0, a); b = Math.min(h, b); if (b > a) g.drawImage(im, 0, a * im.height / h, im.width, (b - a) * im.height / h, X, Y + a, w, b - a); };
    const Y0 = (corta ? anz.yc - anz.corte * 420 : y) - dy, meio = corta ? anz.yq - (anz.yc - dy) : h;
    const fim = corta && meio < 0 ? anz.yq - anz.corte * 420 : Y0 + 12; if (fim > topo) { g.strokeStyle = '#fffdf6'; g.lineWidth = 3; g.beginPath(); g.moveTo(anz.x, topo); g.lineTo(X + (f.ponta[0] - cx[0]) * k, fim); g.stroke(); }
    if (!corta) return parte(0, h, Y0); parte(0, meio, Y0); parte(meio, h, y - dy);
  }
  function anzol() {
    const x = anz.x + (anz.fase === 'puxa' ? Math.sin(t * 30) * (1 + anz.salto * 5) : Math.sin(t * 1.4) * 4), y = anz.y + anz.salto * 8; g.save(); g.lineCap = g.lineJoin = 'round';
    if (W > 700 && !selva()) { const b = Math.min(1, (anz.y + 60) / 120), d = -44 + 44 * Math.max(0, b); g.fillStyle = '#fffdf6'; g.beginPath(); g.moveTo(anz.x - 104, d - 20); g.quadraticCurveTo(anz.x - 78, d + 41, anz.x, d + 41); g.quadraticCurveTo(anz.x + 78, d + 41, anz.x + 104, d - 20); g.fill(); g.fillStyle = '#a4432e'; g.beginPath(); g.moveTo(anz.x - 98, d - 20); g.quadraticCurveTo(anz.x - 74, d + 36, anz.x, d + 36); g.quadraticCurveTo(anz.x + 74, d + 36, anz.x + 98, d - 20); g.fill(); g.fillStyle = '#7e2f20'; g.beginPath(); g.moveTo(anz.x, d - 20); g.lineTo(anz.x, d + 36); g.quadraticCurveTo(anz.x + 74, d + 36, anz.x + 98, d - 20); g.fill(); }
    if (cana) canaDesenhada(x, y);
    g.strokeStyle = selva() ? '#d99a4e' : '#fffdf6'; g.lineWidth = selva() ? 4 : 2; const topo = W > 700 && !selva() ? 34 : 0; g.beginPath();
    if (cana) {} else if (anz.fase === 'cortado') { const q = Math.max(topo, anz.yq - anz.corte * 420); g.moveTo(anz.x, topo); g.lineTo(anz.x + Math.sin(t * 20) * 8, q); g.moveTo(x, y - 30); g.quadraticCurveTo(x + 14, y - 60, x + Math.sin(t * 9) * 14, y - 84); } else { g.moveTo(anz.x, topo); g.lineTo(x, y - 30); } g.stroke();
    if (anz.fogo && anz.fase !== 'cortado' && anz.yq < y - 24) for (let i = 0; i < chamas(); i++) { const fx = anz.x + (i - (chamas() - 1) / 2) * 20, a = i < anz.fogo, e = a ? 1 + Math.sin(t * 18 + i) * .14 : .8; g.fillStyle = a ? '#f4513b' : 'rgba(255,253,246,.75)'; const go = k => { g.beginPath(); g.moveTo(fx, anz.yq - 17 * k); g.bezierCurveTo(fx + 11 * k, anz.yq - 4 * k, fx + 9 * k, anz.yq + 9 * k, fx, anz.yq + 9 * k); g.bezierCurveTo(fx - 9 * k, anz.yq + 9 * k, fx - 11 * k, anz.yq - 4 * k, fx, anz.yq - 17 * k); g.fill(); }; go(e); if (a) { g.fillStyle = '#ffcf3f'; go(e * .5); } }
    const gancho = () => { g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x, y); g.bezierCurveTo(x, y + 20, x - 26, y + 20, x - 24, y - 4); g.lineTo(x - 17, y + 3); g.stroke(); g.beginPath(); g.arc(x, y - 34, 4, 0, 7); g.stroke(); };
    if (selva()) { if (!cana) Selva.laco(g, x, y, anz.preso ? 1 : 0); if (!anz.preso && anz.fase !== 'sobe' && anz.fase !== 'cortado') Selva.banana(g, x + Math.sin(t * 3) * 2, y + (cana ? 12 : 4)); }
    else if (!cana) { g.strokeStyle = '#fffdf6'; g.lineWidth = 12; gancho(); g.strokeStyle = Peixe.TINTA; g.lineWidth = 5; gancho(); }
    if (!selva() && !anz.preso && anz.fase !== 'sobe' && anz.fase !== 'cortado') { if (cana) { g.translate(2 * x - 17, -10); g.scale(-1, 1); } const m = () => { g.beginPath(); g.moveTo(x - 26, y + 2); g.quadraticCurveTo(x - 38, y + 12, x - 24, y + 17); g.quadraticCurveTo(x - 10, y + 22, x - 18 + Math.sin(t * 6) * 6, y + 34); g.stroke(); }; g.strokeStyle = '#fffdf6'; g.lineWidth = 14; m(); g.strokeStyle = '#ff7fa8'; g.lineWidth = 8; m(); }
    if (anz.preso) { const n = puxoes(), x0 = Math.min(W - n * 16 - 8, anz.x + 32); for (let i = 0; i < n; i++) { g.fillStyle = i < anz.toques ? '#e8432f' : '#fffdf6'; g.beginPath(); g.arc(x0 + i * 16, anz.y - 26, 6, 0, 7); g.fill(); } }
    g.restore();
  }
  /* selva: no chão e nos ramos anda-se aos saltinhos, com o desenho inteiro, como um boneco de papel */
  function casa(v) { const r = Selva.ramos(W)[v.ramo]; if (v.f.onde === 'arvores' && v.x > r.a * W && v.x < r.b * W) return Selva.ramoY(r, v.x, W, H) - v.h / 2 + 5; return H - 14 - (1.1 - v.z) / .24 * H * .11 - v.h / 2; }
  function anda(v, dt) {
    const f = v.f, fr = f.dir === 'frente', vel = { calmo: 42, rapido: 95, ondas: 38 }[f.nado] || 42, mx = Math.min(v.w * .5, W * .4), rs = Selva.ramos(W);
    let c = null, dm = W * .45; for (const p of comida) { const d = Math.abs(p.x - v.x) + Math.abs(p.y - v.y) * .4; if (d < dm) { dm = d; c = p; } }
    v.aComer = !!c; const isco = anz?.alvo === v && !c;
    if (isco) v.ax = anz.x;
    else if (c) { v.ax = c.x; if (Math.abs(c.x - v.x) < Math.max(24, v.w * .4) && Math.abs(c.y - v.y) < v.h * .5 + 24) { comida.splice(comida.indexOf(c), 1); v.gole = 1; } }
    else if (t > v.at || (v.at - t > 4 && Math.abs(v.ax - v.x) < 10)) {
      if (Math.random() < .4 && !(v.agito > 0)) { v.ax = v.x; v.at = t + al(1.2, 3.6); }
      else { v.at = t + al(5, 11); if (f.onde === 'arvores') { if (Math.random() < .4) v.ramo = 1 - v.ramo; const r = rs[v.ramo]; v.ax = al(Math.max(.06, r.a + .02), Math.min(.94, r.b - .04)) * W; } else v.ax = al(.08, .92) * W; }
    }
    v.ax = Math.max(mx, Math.min(W - mx, v.ax)); const dx = v.ax - v.x, s = Math.abs(dx) < 6 ? 0 : vel * (fr ? .7 : 1) * (c ? 2.2 : isco ? Math.min(6, 1.6 + .22 * forca()) : 1) * (v.agito > 0 ? (v.fogo ? .5 : 2.6) : 1);
    v.vx += (Math.sign(dx) * Math.min(s, Math.abs(dx) * 4) - v.vx) * Math.min(1, dt * 4);
    for (const o of vivos.values()) if (o !== v && !o.balde && !isco && !c && noChao(o) && Math.abs(o.y - v.y) < v.h * .5) { const e = v.x - o.x, q = (v.w + o.w) * .36; if (Math.abs(e) < q) v.vx += (Math.sign(e) || 1) * (q - Math.abs(e)) * dt * 1.4; }
    v.x = Math.max(mx, Math.min(W - mx, v.x + v.vx * dt)); const dy = casa(v) - v.y, ar = Math.abs(dy) > 8; v.y += Math.max(-300, Math.min(360, dy * 6)) * dt; v.vy = 0;
    const q = Math.min(1, Math.abs(v.vx) / 24); if (Math.abs(v.vx) > 5) v.quer = Math.sign(v.vx); v.vira += ((v.quer || v.vira) - v.vira) * Math.min(1, dt * 7);
    v.fase += dt * (f.nado === 'ondas' ? 1 + q * 5 : Math.min(15, 1.4 + Math.abs(v.vx) / Math.max(7, v.h * .12))); v.ritmo = ar ? 0 : q; v.pulo = f.nado === 'ondas' || ar ? 0 : Math.abs(Math.sin(v.fase)) * v.h * .13 * q + (v.agito > 0 && !v.fogo && q < .5 ? Math.abs(Math.sin(t * 9)) * v.h * .2 : 0);
    resto(v, dt);
  }
  function resto(v, dt) {
    v.agito -= dt; v.gole = Math.max(0, v.gole - dt * 2.5);
    if (v.bol && t > v.prox && t !== v.prox) { const b = v.bol[v.bi % v.bol.length]; bolhas.push({ img: b, k: v.k, x: v.x + v.vira * v.w * .48, y: v.y, s: 0, n: v.bi }); v.bi++; v.prox = t + (v.bi % v.bol.length ? .55 : 6); }
  }
  function move(v, dt) {
    if (anz?.preso === v) return;
    const queimar = v.fogo && v.f.dir !== 'frente' && anz && !['sobe', 'cortado'].includes(anz.fase) && anz.alvo !== v; if (noChao(v) && !queimar) return anda(v, dt); v.pulo = 0; v.ritmo = 0;
    const f = v.f, fr = f.dir === 'frente', vel = { calmo: 34, rapido: 78, ondas: 44 }[f.nado] || 34;
    let c = null, dm = W * .45; for (const p of comida) { const d = Math.hypot(p.x - v.x, p.y - v.y); if (d < dm) { dm = d; c = p; } }
    const lume = queimar; let perto = false;
    if (lume) { // o Boca de Fogo põe-se ao lado do fio e tenta queimá-lo; sozinho só tenta uma vez
      c = null; const l0 = labareda(v), cabeE = anz.x > v.w + l0 * .6, cabeD = W - anz.x > v.w + l0 * .6; anz.lado ||= v.x < anz.x ? 1 : -1; if (anz.lado > 0 && !cabeE && cabeD) anz.lado = -1; if (anz.lado < 0 && !cabeD && cabeE) anz.lado = 1;
      v.ax = anz.x - anz.lado * (v.w * .5 + l0 * .55); v.ay = Math.max(v.h * .5 + (W < 700 ? 130 : 40), Math.min(H * .5, anz.y * .55)); v.at = t + 1; const e = Math.hypot(v.ax - v.x, v.ay - v.y); perto = e < 70; if (perto) v.quer = anz.lado;
      if (e < 30 && !anz.tentou && anz.fase !== 'desce' && Math.sign(v.vira) === anz.lado && Math.abs(v.vira) > .8) { anz.tentou = true; cuspir(v); avisa(`${nomeDe(v)} está a queimar a ${M().cana}. Toca-lhe para ajudar!`, 3500); }
    }
    v.aComer = !!c; const isco = anz?.alvo === v && !c; if (isco) { const l = Math.sign(anz.x - v.x) || 1; v.ax = anz.x - (fr || selva() ? 0 : l * v.w * .42); v.ay = anz.y; v.at = t + 2; if (Math.abs(anz.x - v.x) > 8) v.quer = l; }
    if (c) { v.ax = c.x; v.ay = c.y; v.at = t + 1; const bx = v.x + (fr ? 0 : v.vira * v.w * .4); if (Math.hypot(c.x - bx, c.y - v.y) < 26 || dm < v.h * .4) { comida.splice(comida.indexOf(c), 1); v.gole = 1; } }
    else if (isco || lume) {} else if (t > v.at || Math.hypot(v.ax - v.x, v.ay - v.y) < 40) alvo(v);
    const dx = v.ax - v.x, dy = v.ay - v.y, d = Math.hypot(dx, dy) || 1, s = lume ? Math.min(150, d * 2.2) : vel * (fr ? .5 : 1) * (c ? 2.2 : isco ? Math.min(6, 1.6 + .22 * forca()) : 1) * (v.agito > 0 && !fr ? (v.fogo ? .5 : 3) : 1);
    v.vx += (dx / d * s - v.vx) * Math.min(1, dt * 1.6); v.vy += (dy / d * s * .55 - v.vy) * Math.min(1, dt * 1.6);
    for (const o of vivos.values()) if (o !== v && !o.balde && !isco && !lume) { const ex = v.x - o.x, ey = v.y - o.y, e = Math.hypot(ex, ey) || 1, r = (v.w + o.w) * .42; if (e < r) { v.vx += ex / e * (r - e) * dt * 1.6; v.vy += ey / e * (r - e) * dt * 2.6; } }
    const mx = Math.min(v.w * .5, W * .4); v.x = Math.max(mx, Math.min(W - mx, v.x + v.vx * dt)); v.y = Math.max(v.h * .5 + 16, Math.min(H - v.h * .5 - 22, v.y + v.vy * dt));
    if (Math.abs(v.vx) > 7 && !isco && !perto && !(v.fogo && v.agito > 0)) v.quer = Math.sign(v.vx); v.vira += ((v.quer || v.vira) - v.vira) * Math.min(1, dt * 5);
    v.fase += dt * (f.nado === 'rapido' ? 9 : f.nado === 'ondas' ? 4 : 5) * (1 + Math.max(0, v.agito) * .5); resto(v, dt);
  }
  function desenha(v) {
    const f = v.f, fr = f.dir === 'frente', gr = v.agito > 0, tr = gr && v.grito && !parado.matches ? Math.sin(t * 60) * 3 : 0;
    const pe = noChao(v) && anz?.preso !== v; if (pe && Math.abs(casa(v) - v.y) < 8) { g.fillStyle = 'rgba(20,40,30,.2)'; g.beginPath(); g.ellipse(v.x, v.y + v.h * .5 - 4, v.w * .4 * (1 - v.pulo / v.h), Math.max(4, v.h * .06), 0, 0, 7); g.fill(); }
    g.save(); g.translate(v.x + tr, v.y - v.pulo); if (anz?.preso === v) g.rotate((fr || selva() ? 0 : -v.lado * 1.15) + Math.sin(t * 16) * (.08 + anz.salto * .2));
    const e = 1 + v.gole * .1 + (gr && fr ? .1 : 0);
    if (fr) { const r = Math.sin(v.fase * .5); g.rotate(r * .05); g.scale(e * (1 + r * .02), e * (1 - r * .02)); if (v.fogo && gr) chama(v, f.cospe.chama[0] + f.cospe.chama[2] / 2 > f.cospe.boca[0] ? 1 : -1); g.drawImage(v.img, -v.w / 2, -v.h / 2, v.w, v.h); }
    else {
      const natural = f.dir === 'dir' ? 1 : -1, sx = v.vira * natural; g.rotate(Math.max(-.3, Math.min(.3, v.vy / 130)) * Math.sign(v.vira || 1)); g.scale((Math.abs(sx) < .12 ? .12 * Math.sign(sx || 1) : sx) * e, e);
      if (v.fogo && gr) chama(v, natural);
      if (pe && f.nado !== 'ondas') { const q = v.ritmo || 0, b = Math.abs(Math.sin(v.fase)); g.translate(0, v.h / 2); g.rotate(Math.sin(v.fase) * .07 * q); g.scale(1 - (b - .5) * .05 * q, 1 + (q ? (b - .5) * .07 * q : Math.sin(v.fase) * .012)); g.drawImage(v.img, -v.w / 2, -v.h, v.w, v.h); g.restore(); return; }
      const N = Math.min(64, Math.max(24, v.w / 3 | 0)), iw = v.img.width / N, l = v.w / N, on = f.nado === 'ondas', A = v.h * (on ? .13 : .06);
      for (let i = 0; i < N; i++) { let u = (i + .5) / N; if (natural > 0) u = 1 - u; const oy = Math.sin(v.fase - u * (on ? 6 : 2.6)) * A * (on ? .35 + .65 * u : u * u * 1.6); g.drawImage(v.img, i * iw, 0, Math.min(iw + 1, v.img.width - i * iw), v.img.height, -v.w / 2 + i * l, -v.h / 2 + oy, l + .7, v.h); }
    }
    g.restore();
  }
  // A chama desenhada cresce a partir da boca, treme e recolhe
  function chama(v, natural) {
    const b = v.fogo, [bx, by] = v.f.cospe.boca, a = Math.min(2.6, v.agito), so = parado.matches, q = so ? 1 : Math.min(1, (2.6 - a) * 3.5) * Math.min(1, a * 3); if (q <= .01) return;
    const X = -v.w / 2 + (bx - v.cx[0]) * v.k, Y = -v.h / 2 + (by - v.cx[1]) * v.k, w = b.c[2] * v.k, h = b.c[3] * v.k, ox = (b.c[0] - bx) * v.k, oy = (b.c[1] - by) * v.k, N = 26, l = w / N, iw = b.img.width / N, r = so ? 0 : 1;
    g.save(); g.translate(X - natural * 3, Y); g.scale(q * (1.2 + r * Math.sin(t * 23) * .07), q * (1.15 + r * Math.sin(t * 31) * .06));
    for (let i = 0; i < N; i++) { const u = natural < 0 ? 1 - (i + .5) / N : (i + .5) / N; g.drawImage(b.img, i * iw, 0, Math.min(iw + 1, b.img.width - i * iw), b.img.height, ox + i * l, oy + r * Math.sin(t * 17 - u * 7) * h * .06 * u, l + .7, h); }
    g.restore();
  }
  function grito(v) {
    const b = v.grito, k = v.k * 1.5, w = b.w * k, h = b.h * k, q = Math.min(1, (2.2 - v.agito) * 6), s = Math.min(1, (W - 24) / w) * q; let x = v.x + (b.x - v.cx[0]) * v.k - v.w / 2 + w / 2, y = v.y + (b.y + b.h / 2 - v.cx[1]) * v.k - v.h / 2;
    if (x + w / 2 > W) x = v.x - v.w / 2 - w / 2 - 4; if (x - w / 2 < 0) { x = Math.max(w * s / 2 + 12, Math.min(W - w * s / 2 - 12, v.x)); y = Math.max(h, v.y - v.h / 2 - h * .7); }
    if (!parado.matches) { x += Math.sin(t * 47) * 2.5; y += Math.cos(t * 53) * 2.5; } g.drawImage(b.c, x - w * s / 2, y - h * s / 2, w * s, h * s);
  }
  function quadro(agora) {
    const dt = Math.min(.05, (agora - ant) / 1000 || 0); ant = agora; t += dt;
    if (W && fundo && !document.hidden) {
      const quieto = parado.matches; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(fundo, 0, 0, W, H); if (quieto) t -= dt;
      if (!selva()) algas.slice(0, 4).forEach(alga);
      for (const p of comida) { if (!quieto) { p.y = Math.min(H - 20 - (selva() ? p.n / 6 * H * .1 : 0), p.y + (selva() ? 190 : 26) * dt); if (!selva()) p.x += Math.sin(t * 2 + p.n) * 9 * dt; } p.v -= dt; g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x, p.y, 5, 3.4, p.n, 0, 7); g.fill(); }
      for (let i = comida.length; i--;) if (comida[i].v < 0) comida.splice(i, 1);
      if (!quieto && !document.querySelector('dialog[open]')) pescar(dt); const vs = livres().sort((a, b) => a.z - b.z); for (const v of vs) { if (quieto) v.agito -= dt; else move(v, dt); desenha(v); } for (const e of ecos) if (e.s > 0) { g.strokeStyle = `rgba(255,253,246,${.8 * (1 - e.s)})`; g.lineWidth = 6 * (1 - e.s) + 1; g.beginPath(); g.arc(e.x, e.y, 50 + e.s * Math.max(W, H) * .5, 0, 7); g.stroke(); } if (anz) anzol();
      if (selva()) { Selva.frente(g, W, H, t, escuro(), true); Selva.frente(g, W, H, t, escuro()); } else algas.slice(4).forEach((a, i) => alga(a, i + 4));
      for (let i = bolhas.length; i--;) {
        const b = bolhas[i]; b.s += dt; b.y -= (selva() && !b.img ? -46 : 30 + b.s * 16) * dt; b.x += Math.sin(b.s * 2.4 + b.n) * 14 * dt;
        if (b.y < -40 || quieto || (selva() && b.s > 3)) { bolhas.splice(i, 1); continue; }
        if (b.img) { const q = Math.min(1, b.s * 1.6 + .15) * b.k, w = b.img.w * q, h = b.img.h * q; g.drawImage(b.img.c, b.x - w / 2, b.y - h / 2, w, h); }
        else if (selva()) Selva.folha(g, b.x, b.y, b.r * 2.6, b.n + b.s, b.r > 6 ? '#48ab5c' : '#ffcf3f');
        else { g.strokeStyle = '#fff'; g.fillStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.stroke(); }
      }
      for (const v of vs) if (v.grito && v.agito > 0) grito(v);
    }
    parado.matches ? setTimeout(() => requestAnimationFrame(quadro), 200) : requestAnimationFrame(quadro);
  }
  cv.addEventListener('pointerdown', e => {
    const x = e.offsetX, y = e.offsetY; let m = null;
    if (anz && !['sobe', 'cortado'].includes(anz.fase) && Math.hypot(x - anz.x + 8, y - anz.y) < 44) { if (anz.fase === 'puxa') return puxao(); anz.salto = 1; if (++anz.toques >= Math.min(7, 2 + forca())) { vence(1, `Enxotaste o ${M().quem}!`); recolhe(); } else { const d = al(80, 140) * (anz.x > W * .7 ? -1 : anz.x < W * .35 ? 1 : Math.random() < .5 ? 1 : -1); anz.tx = Math.max(60, Math.min(W - 60, anz.x + d)); } return; }
    if (anz?.preso && Math.hypot(x - anz.preso.x, y - anz.preso.y) < Math.max(50, anz.preso.w * .5)) return puxao();
    for (const v of livres()) if (Math.abs(x - v.x) < Math.max(26, v.w * .48) && Math.abs(y - v.y) < Math.max(26, v.h * .48) && (!m || v.z > m.z)) m = v;
    if (m) return toca(m); $('placa').hidden = true;
    for (let i = 0; i < 6 && comida.length < 40; i++) comida.push({ x: x + al(-24, 24), y: y + al(-12, 12), n: al(0, 6), v: 14, c: (selva() ? ['#ff5d73', '#ffcf3f', '#c86bd6'] : ['#ff5d3a', '#ffe08a', '#b5532a'])[i % 3] });
  });
  // Desenho guardado com a cabeça para o lado errado: troca o lado e guarda
  $('placaVirar').onclick = async () => { const f = escolhido && todos()[escolhido.f.id]; if (!f) return; $('placaVirar').disabled = true; try { await guarda({ ...f, dir: f.dir === 'dir' ? 'esq' : 'dir' }); } catch { avisa('Não consegui virá-lo. Tenta outra vez.'); } $('placaVirar').disabled = false; };
  $('placaPintar').onclick = () => { $('placa').hidden = true; if (escolhido) Oficina.abre(todos()[escolhido.f.id]); };
  function mede() {
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; const a = W, b = H; W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; cenario();
    for (const v of vivos.values()) { v.x *= W / a; v.y *= H / b; alvo(v); medidas(v); }
  }
  new ResizeObserver(mede).observe(cv); const tema = () => W && cenario(); noite.addEventListener('change', tema); new MutationObserver(tema).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  mede(); requestAnimationFrame(quadro);

  const bPesca = $('pesca'), rotulo = () => { bPesca.textContent = M().Quem + ': ' + (pesca ? 'ligado' : 'desligado'); bPesca.setAttribute('aria-pressed', pesca); bPesca.hidden = parado.matches; };
  bPesca.onclick = () => { pesca = !pesca; try { localStorage.setItem('aquario-pesca', pesca ? 'sim' : 'nao'); } catch {} if (pesca) proxAnz = t + 2; else if (anz) recolhe(); enche(); lista(daqui()); rotulo(); };
  parado.addEventListener('change', () => { rotulo(); anz = null; enche(); lista(daqui()); }); rotulo(); placar();

  function textos() {
    const m = M(); document.documentElement.dataset.mundo = mundo; $('titulo').textContent = m.titulo; $('subtitulo').textContent = m.dica; $('novoTxt').textContent = 'Novo ' + m.ser; cv.setAttribute('aria-label', m.cena); $('prateleira').setAttribute('aria-label', 'Todos os ' + m.seres);
    for (const e of document.querySelectorAll('#regras [data-mundo]')) e.hidden = e.dataset.mundo !== mundo;
  }
  function entra(w) {
    if (w !== mundo) { mundo = w; try { localStorage.setItem('aquario-mundo', w); } catch {}
      anz = null; escolhido = null; comida.length = bolhas.length = ecos.length = 0; vivos.clear(); lotacao = 0; proxAnz = t + 10; $('placa').hidden = $('aviso').hidden = true; textos(); cenario(); sincroniza(); rotulo(); }
    $('inicio').close();
  }
  /* ecrã inicial: os cartões mostram cada mundo com os bichos que lá vivem */
  const DIZ = { manso: 'Mais tempo e menos toques. Bom para começar.', atrevido: 'Vai ficando mais rápido a cada 3 vitórias.', feroz: 'Já começa depressa e quase não descansa.' };
  function cartoes() {
    const m = Object.values(todos()), aqui = [W, H, dpr, fundo, mundo];
    for (const b of document.querySelectorAll('#inicio [data-ir]')) {
      const w = b.dataset.ir, c = b.querySelector('canvas'), q = c.getContext('2d'), fs = m.filter(f => doMundo(f) === w && !f.oculto), n = fs.length, pr = fs.filter(f => jogo.balde.includes(f.id)).length;
      [W, H, dpr, mundo] = [360, 260, 2, w]; cenario(); c.width = 720; c.height = 520; q.drawImage(fundo, 0, 0); q.scale(2, 2);
      const de = [...fs.filter(f => f.cospe || f.soltas === 'toque'), ...fs.filter(f => !f.cospe && f.soltas !== 'toque').reverse()].slice(0, 4), sitio = w === 'mar' ? [[95, 75], [262, 96], [100, 186], [262, 196]] : [[90, 208], [262, 206], [80, 74], [272, 112]];
      de.forEach((f, i) => { const cx = Peixe.caixa(f), k = Math.min(130 / cx[2], 88 / cx[3]); q.drawImage(Peixe.pinta(f, k * 2, cx), sitio[i][0] - cx[2] * k / 2, sitio[i][1] - cx[3] * k / 2, cx[2] * k, cx[3] * k); });
      const P = MUNDOS[w], falta = w === 'selva' ? 3 - n : 0; b.querySelector('small').textContent = !n ? 'Vazia, à espera de desenhos' : `${n} ${n === 1 ? P.ser : P.seres}${pr ? `, ${pr} ${pr === 1 ? 'preso' : 'presos'}` : ''}`; b.setAttribute('aria-current', w === aqui[4]);
    }
    [W, H, dpr, fundo, mundo] = aqui; for (const e of document.querySelectorAll('[name=modo]')) e.checked = e.value === modo; $('modoDiz').textContent = DIZ[modo];
  }
  for (const b of document.querySelectorAll('#inicio [data-ir]')) b.onclick = () => entra(b.dataset.ir);
  for (const e of document.querySelectorAll('[name=modo]')) e.onchange = () => { modo = e.value; try { localStorage.setItem('aquario-modo', modo); } catch {} $('modoDiz').textContent = DIZ[modo]; };
  $('viaja').onclick = () => { cartoes(); $('inicio').showModal(); };
  $('inicio').showModal();
  $('pintaCana').onclick = () => { $('regras').close(); Oficina.abre(cana.f); };
  textos();
  $('abreRegras').onclick = () => {
    const m = daqui(); $('pintaCana').hidden = !cana; $('pintaCana').textContent = 'Pintar ' + M().aCana.replace('A ', 'a '); for (const c of document.querySelectorAll(`#regras [data-mundo=${mundo}] canvas`)) { if (c.classList.contains('rCana')) { c.hidden = !cana; c.nextElementSibling.toggleAttribute('hidden', !!cana); if (cana) { const cx = Peixe.caixa(cana.f, true), i = Peixe.pinta(cana.f, 260 / cx[3], cx, true); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); } continue; } const f = c.dataset.peixe === 'fogo' ? Object.values(m).find(f => f.cospe) : c.dataset.peixe === 'grito' ? Object.values(m).find(f => f.soltas === 'toque' && f.t.soltas.length) : m[c.dataset.peixe] || (selva() ? Object.values(m)[+c.dataset.peixe] : null); if (!f) { c.hidden = true; if (['fogo', 'grito'].includes(c.dataset.peixe)) c.closest('li').hidden = !selva(); continue; } c.hidden = false; c.closest('li').hidden = false;
      const cx = Peixe.caixa(f, !!f.cospe), i = Peixe.pinta(f, 200 / Math.max(cx[2], cx[3]), cx, !!f.cospe), q = c.getContext('2d'); if (c.dataset.roda) { c.width = i.height + 90; c.height = i.width; q.translate(c.width / 2, c.height / 2); q.rotate(1.2); q.drawImage(i, -i.width / 2, -i.height / 2); } else { c.width = i.width; c.height = i.height; q.drawImage(i, 0, 0); } }
    $('regras').showModal(); $('regras').scrollTop = 0;
  };
  $('fechaRegras').onclick = () => $('regras').close(); $('regras').onclick = e => { if (e.target === $('regras')) $('regras').close(); };

  /* memória */
  let db = null, avT = 0;
  const avisa = (s, ms = 6000) => { $('aviso').textContent = s; $('aviso').hidden = false; clearTimeout(avT); avT = setTimeout(() => $('aviso').hidden = true, ms); };
  // O que não chega à memória online fica neste aparelho e é enviado quando houver ligação.
  const le = (k, x) => { try { return JSON.parse(localStorage.getItem(k)) ?? x; } catch { return x; } }, poe = (k, x) => { try { localStorage.setItem(k, JSON.stringify(x)); return true; } catch { return false; } };
  let espera = le('aquario-espera', {}), meu = le('aquario-diario', {}), online = {}, remoto = {}, estado = 'procura', motivo = '', falha = '', confirmados = null, aDespachar = null, tDespacha = 0, lido = false, aEnviar = false, tEnvia = 0;
  extra = { ...espera };
  const limpo = x => JSON.parse(JSON.stringify(x)), falhou = e => { falha = motivo = e?.code || e?.message || 'erro'; if (['invalid_argument', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed', 'transform_error', 'quota_exceeded'].includes(motivo)) estado = 'local'; };
  function envia(ms = 1200) { clearTimeout(tEnvia); tEnvia = setTimeout(enviaJa, ms); }
  async function enviaJa() {
    if (!db || !lido || aEnviar || estado === 'local') return; aEnviar = true; const q = jogo.quando;
    try { await db.doc('jogo/atual').set(limpo(jogo)); estado = 'online'; falha = ''; } catch (e) { falhou(e); if (estado !== 'local') envia(15000); }
    aEnviar = false; if (jogo.quando !== q) envia();
  }
  function recebe(s) { // as vitórias ficam sempre pelo valor maior; o resto, pelo mais recente
    if (s.metadata?.hasPendingWrites) return; const g = s.exists ? s.data() : null, cache = !!s.metadata?.fromCache; if (cache) return; lido = true; if (estado === 'procura') estado = 'online';
    if (!g) { if (jogo.quando) envia(); return; }
    const n = k => Math.max(0, Math.floor(Number(g[k]) || 0)), v = Math.max(jogo.v, n('v')), novo = n('quando') > jogo.quando;
    if (novo) { const antes = [...vivos.values()].filter(p => p.balde); jogo = { balde: Array.isArray(g.balde) ? g.balde.map(String) : [], v, f: n('f'), r: n('r'), quando: n('quando') }; enche(); antes.filter(p => !p.balde).forEach(solta); if (anz?.preso?.balde) recolhe(); lista(daqui()); }
    else jogo.v = v;
    guardaLocal(); placar(); if (v > n('v') || jogo.quando > n('quando')) envia();
  }
  async function regista(e) { meu = { ...meu, [e.id]: e }; poe('aquario-diario', meu); if (db && estado !== 'local') try { await db.doc('diario/' + e.id).set(limpo(e)); } catch (x) { falhou(x); } }
  const junta = () => { extra = { ...online, ...espera }; sincroniza(); };
  // Um desenho só sai da lista de espera depois de a memória online confirmar que o guardou; até lá, continua a tentar.
  function despacha() {
    if (!db || estado === 'local') return Promise.resolve(); clearTimeout(tDespacha);
    return aDespachar ??= (async () => {
      await null; // sem isto, uma lista vazia acabava antes de a variável ficar preenchida, e bloqueava os envios seguintes
      const visto = new Map();
      for (let par; estado !== 'local' && (par = Object.entries(espera).find(([id, d]) => visto.get(id) !== d));) {
        const [id, d] = par; visto.set(id, d);
        try { await db.doc('peixes/' + id).set(limpo(d)); falha = ''; if (espera[id] === d) { online = { ...online, [id]: d }; const e = { ...espera }; delete e[id]; espera = e; poe('aquario-espera', espera); } } catch (e) { falhou(e); }
      }
      aDespachar = null; if (Object.keys(espera).length && estado !== 'local') tDespacha = setTimeout(despacha, 15000); if ($('diario').open) folheia();
    })();
  }
  const pronto = (async () => { try { db = await window.claude?.use?.('db') ?? null; } catch { db = null; }
    if (!db) { estado = 'local'; motivo = 'semacesso'; return; }
    let foi = false; const caiu = e => { motivo = e?.code || 'caiu'; estado = 'local'; avisa('Perdi a ligação à memória online. O que fizerem fica neste aparelho. Recarrega a página para tentar outra vez.', 12000); };
    db.collection('peixes').onSnapshot(s => { const m = {}; for (const d of s.docs) m[d.id] = d.data(); online = m; if (!s.metadata?.fromCache && !s.metadata?.hasPendingWrites) confirmados = m; junta(); if ($('diario').open) folheia(); }, caiu);
    db.doc('jogo/atual').onSnapshot(recebe, caiu);
    db.collection('diario').onSnapshot(s => { const m = {}; for (const d of s.docs) m[d.id] = d.data(); remoto = m; if ($('diario').open) folheia(); if (!foi && !s.metadata?.fromCache) { foi = true; for (const e of Object.values(meu)) if (!m[e.id]) regista(e); } }, caiu);
    despacha(); })();
  async function guarda(f) {
    const { id, ...x } = f, estreia = !base[id] && !extra[id]; if (base[id]) delete x.t; const d = limpo(x);
    if (JSON.stringify(d).length > 245000) throw Error('grande');
    // Primeiro neste aparelho, só depois online: fechar a página a meio não perde o desenho
    espera = { ...espera, [id]: d }; const ca = poe('aquario-espera', espera);
    junta(); if (estreia && !f.oculto && !f.papel) estreou(f);
    if (f.papel) avisa(`${M().aCana} ficou pronta. O ${M().quem} vai usá-la da próxima vez.`);
    if (!f.oculto && !f.papel) toca(vivos.get(id));
    (async () => {
      await Promise.race([pronto.then(despacha), new Promise(r => setTimeout(r, 8000))]); if (espera[id] !== d) return;
      const aviso = !ca ? 'Está no jogo, mas só até fechares a página: não consegui guardá-lo.' : !window.claude ? 'Guardado neste aparelho.' : estado === 'local' ? 'Guardado só neste aparelho. Vê o porquê no fundo do Diário.' : 'Guardado neste aparelho. Ainda não chegou à memória online, mas continuo a tentar.';
      setTimeout(() => avisa(aviso, 10000), estreia ? 5000 : 0);
    })();
  }
  async function apaga(id) { if (online[id] && db) await db.doc('peixes/' + id).delete(); const a = { ...online }, e = { ...espera }; delete a[id]; delete e[id]; online = a; espera = e; poe('aquario-espera', espera); junta(); }

  /* diário */
  const conta = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
  function folheia() {
    const m = todos(), ent = { ...meu, ...remoto }, tem = new Set(Object.values(ent).map(e => e.peixe));
    for (const f of Object.values(m)) if (f.ordem > 1e12 && !tem.has(f.id)) ent['f' + f.id] = { quando: f.ordem, peixe: f.id, nome: f.nome, mundo: f.mundo };
    $('dTotal').textContent = `${conta(jogo.v, 'vitória', 'vitórias')}, ${M().nivel.toLowerCase()} ${mare()}`;
    $('dAgora').textContent = `Desde o último desenho novo: ${conta(jogo.r, 'vitória', 'vitórias')} e ${conta(presos(), M().ser, M().seres)} ${M().naPrisao}.`;
    const ne = Object.keys(espera).length, nomes = Object.values(espera).map(f => f.nome || 'Sem nome').join(', ');
    $('dOnde').textContent = estado === 'online' && (ne || falha) ? `Ainda não está tudo online. Continuo a tentar enquanto o jogo estiver aberto.${falha ? ` (Motivo: ${falha}.)` : ''}` : estado === 'online' ? 'Guardado online: podes continuar noutro aparelho com a tua sessão do Claude iniciada.' : estado === 'procura' ? 'À procura da memória online…' : window.claude ? 'Guardado só neste aparelho. ' + (motivo === 'semacesso' ? 'A página não teve acesso a nenhuma conta: abre o link no sítio onde tens a sessão do Claude iniciada (a app ou o navegador).' : motivo === 'invalid_argument' ? 'A conta iniciada aqui não tem licença para guardar: entra com a conta que criou o jogo.' : `A ligação falhou (${motivo}).`) : 'Guardado neste aparelho e neste navegador. Se limpares os dados do navegador, perdem-se os desenhos que juntaste aqui.';
    const on = Object.values(confirmados || {}).filter(f => !f.papel), sv = on.filter(f => doMundo(f) === 'selva').length; $('dConta').hidden = !confirmados; $('dConta').textContent = `Na memória online: ${conta(on.length - sv, 'peixe', 'peixes')} e ${conta(sv, 'animal da selva', 'animais da selva')}.`;
    $('cxEspera').hidden = !ne; $('dEspera').textContent = `${conta(ne, 'desenho está só', 'desenhos estão só')} neste aparelho: ${nomes}.`; $('reenvia').hidden = !db; $('copiado').hidden = $('copia').hidden = true;
    const l = Object.values(ent).sort((a, b) => b.quando - a.quando).slice(0, 100).map(e => {
      const li = document.createElement('li'), c = document.createElement('canvas'), d = document.createElement('div'), h = document.createElement('h3'), q = document.createElement('p'), w = document.createElement('p'), f = m[e.peixe], D = MUNDOS[doMundo(e)];
      if (f) { const cx = Peixe.caixa(f, !!f.cospe), i = Peixe.pinta(f, 200 / Math.max(cx[2], cx[3]), cx, !!f.cospe); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); } c.setAttribute('aria-hidden', 'true');
      h.textContent = String(f?.nome || e.nome || 'Sem nome'); w.className = 'data'; w.textContent = new Date(+e.quando || 0).toLocaleString('pt-PT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
      q.textContent = e.v === undefined ? D.entrou : `${+e.salvos ? `${D.Abriu} e salvou ${conta(+e.salvos, D.ser, D.seres)}.` : D.entrou} Antes de chegar, ${conta(+e.r || 0, 'vitória', 'vitórias')}. Depois, ${D.nivel.toLowerCase()} ${+e.mare || 1} e ${+e.v || 0} no total.`;
      d.append(h, w, q); li.append(c, d); return li;
    });
    $('dLista').replaceChildren(...l); $('dVazio').hidden = l.length > 0;
  }
  $('reenvia').onclick = async () => { $('reenvia').disabled = true; estado = 'procura'; await despacha(); if (estado === 'procura') { estado = 'online'; envia(0); for (const e of Object.values(meu)) if (!remoto[e.id]) regista(e); } $('reenvia').disabled = false; folheia(); };
  // Saída de emergência: os desenhos em texto, para os passar à mão
  $('copiar').onclick = async () => { const s = JSON.stringify(espera); $('copiado').hidden = false; try { await navigator.clipboard.writeText(s); $('copiado').textContent = 'Copiado. Cola-o na conversa com o Claude.'; } catch { $('copia').hidden = false; $('copia').value = s; $('copia').select(); $('copiado').textContent = 'Copia o texto todo e cola-o na conversa com o Claude.'; } };
  $('abreDiario').onclick = () => { folheia(); $('diario').showModal(); $('diario').scrollTop = 0; }; $('fechaDiario').onclick = () => $('diario').close(); $('diario').onclick = e => { if (e.target === $('diario')) $('diario').close(); };
  fetch('peixes.json').then(r => r.json()).then(a => { for (const f of a) base[f.id] = f; sincroniza(); }).catch(() => avisa('Não consegui ir buscar os peixes. Recarrega a página.', 12000));
  return { guarda, apaga, mundo: () => mundo, palavras: M, original: id => !!base[id], vivos, teste: { lanca, mare, toca, puxao, get jogo() { return jogo; }, get anz() { return anz; }, get t() { return t; } } };
})();
