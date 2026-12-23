/* Os mundos: palavras de cada um e o cenário da selva. As vitórias são comuns; os animais e quem está preso são de cada mundo. */
const MUNDOS = {
  mar: { titulo: 'O nosso aquário', dica: 'Toca num peixe para o acordar. Toca na água para lhes dar comida.', cena: 'Aquário com os peixes a nadar',
    ser: 'peixe', seres: 'peixes', quem: 'pescador', Quem: 'Pescador', arma: 'anzol', cana: 'cana', aCana: 'A cana do pescador', isco: 'minhoca', nivel: 'Maré', noNivel: 'na maré', prisao: 'Balde', aPrisao: 'o balde', naPrisao: 'no balde', cheia: 'Balde cheio', estaCheia: 'O balde está cheio', vazia: 'O balde está vazio',
    chegou: 'chegou ao aquário', entrou: 'Entrou no aquário.', abriu: 'virou o balde', Abriu: 'Virou o balde', abre: 'vira o balde', fora: 'Fora de água', por: 'Pôr na água', tirar: 'Tirar da água', como: 'Como nada', nado: ['Com calma', 'A abrir', 'Às ondas'],
    ideias: ['tem três olhos', 'tem dentes de serrote', 'tem barbatanas maiores do que o corpo', 'está muito, muito zangado', 'se disfarça de fruta', 'tem o rabo em espiral', 'vive no escuro e leva uma lanterna', 'usa um chapéu ridículo', 'grita uma palavra: escreve-a ao lado da boca e escolhe "Só ao tocar" nas partes soltas. Fica com o poder de assustar o pescador'] },
  selva: { titulo: 'A nossa selva', dica: 'Toca num animal para o acordar. Toca no ar para lhes atirar fruta.', cena: 'Selva com os animais a passear',
    ser: 'animal', seres: 'animais', quem: 'caçador', Quem: 'Caçador', arma: 'laço', cana: 'corda', aCana: 'A armadilha do caçador', isco: 'banana', nivel: 'Nível', noNivel: 'no nível', prisao: 'Jaula', aPrisao: 'a jaula', naPrisao: 'na jaula', cheia: 'Jaula cheia', estaCheia: 'A jaula está cheia', vazia: 'A jaula está vazia',
    chegou: 'chegou à selva', entrou: 'Entrou na selva.', abriu: 'abriu a jaula', Abriu: 'Abriu a jaula', abre: 'abre a jaula', fora: 'Fora da selva', por: 'Pôr na selva', tirar: 'Tirar da selva', como: 'Como se mexe', nado: ['Com calma', 'A correr', 'A rastejar'],
    ideias: ['tem a cauda mais comprida do que o corpo', 'se esconde entre as folhas', 'tem riscas e pintas ao mesmo tempo', 'dorme pendurado de cabeça para baixo', 'tem um bico enorme', 'parece feroz mas tem medo de borboletas', 'tem seis patas', 'é metade macaco, metade outra coisa', 'só come bananas e já comeu demais', 'grita uma palavra: escreve-a ao lado da boca e escolhe "Só ao tocar" nas partes soltas. Fica com o poder de assustar o caçador'] }
};
const Selva = {
  // Dois ramos onde se pode andar: de a a b (fração da largura), à altura y
  ramos: (W) => W < 700 ? [{ a: -.05, b: .6, y: .45 }, { a: .42, b: 1.05, y: .64 }] : [{ a: -.05, b: .58, y: .4 }, { a: .44, b: 1.05, y: .58 }],
  ramoY: (r, x, W, H) => H * r.y + Math.sin(x / W * 7 + r.y * 9) * 6,
  cenario(c, W, H, n) {
    const p = n ? { ceu: '#1d3f5e', luz: 'rgba(255,255,255,.05)', f: ['#1c4a58', '#17404a', '#12343c'], tr: ['#33284a', '#2a203e'], ramo: '#43325a', ramoS: '#33264a', folha: ['#1f6a56', '#2a7f5c'], chao: '#2c3a4a', chao2: '#24303f', flor: '#c2456b' } : { ceu: '#d9f2c4', luz: 'rgba(255,255,255,.38)', f: ['#a5dba0', '#6fc283', '#3f9f69'], tr: ['#8a5a3c', '#70462d'], ramo: '#9a6540', ramoS: '#7a4c2e', folha: ['#2f8f55', '#48ab5c'], chao: '#c98f55', chao2: '#b47a45', flor: '#ff5d73' };
    c.fillStyle = p.ceu; c.fillRect(0, 0, W, H); c.fillStyle = p.luz; for (const [x, l] of [[.2, .1], [.5, .07], [.74, .12]]) { c.beginPath(); c.moveTo(W * x, 0); c.lineTo(W * (x + l), 0); c.lineTo(W * (x + l * 2 - .1), H); c.lineTo(W * (x - .16), H); c.fill(); }
    // copas ao longe, em bolas de papel
    const u = Math.max(46, Math.min(W, 1200) / 11), copa = (y, r, cor, s) => { for (const [dy, k] of [[5, 'rgba(10,50,40,.12)'], [0, cor]]) { c.fillStyle = k; c.beginPath(); c.rect(0, H * y + dy, W, H); for (let x = -r, i = 0; x < W + r * 2; x += r * 1.25, i++) { const q = r * (.8 + .35 * Math.abs(Math.sin(i * 2.3 + s))); c.moveTo(x + q, H * y + dy); c.arc(x, H * y + dy, q, 0, 7); } c.fill(); } };
    copa(.42, u * .8, p.f[0], 1); copa(.6, u * .72, p.f[1], 4); copa(.75, u * .6, p.f[2], 2);
    // troncos
    const tronco = (x, w) => { c.fillStyle = p.tr[0]; c.beginPath(); c.moveTo(x - w * .5, -9); c.quadraticCurveTo(x - w * .35, H * .5, x - w * .95, H * .92); c.lineTo(x + w * .95, H * .92); c.quadraticCurveTo(x + w * .35, H * .5, x + w * .5, -9); c.fill(); c.fillStyle = p.tr[1]; c.beginPath(); c.moveTo(x + w * .1, -9); c.quadraticCurveTo(x + w * .1, H * .5, x + w * .3, H * .92); c.lineTo(x + w * .95, H * .92); c.quadraticCurveTo(x + w * .35, H * .5, x + w * .5, -9); c.fill(); };
    tronco(0, u * .5); tronco(W * .93, u * .72);
    // ramos com espessura e folhas
    for (const r of Selva.ramos(W)) {
      const a = Math.max(-10, r.a * W), b = Math.min(W + 10, r.b * W), e = Math.max(10, u * .16), esq = r.a < 0;
      for (const [d, k] of [[e * .55, p.ramoS], [0, p.ramo]]) { c.strokeStyle = k; c.lineCap = 'round'; c.lineWidth = e; c.beginPath(); for (let x = a; x <= b; x += 10) c.lineTo(x, Selva.ramoY(r, x, W, H) + e * .5 + d); c.stroke(); }
      const fx = esq ? b : a; for (let i = 0; i < 6; i++) Selva.folha(c, fx + (esq ? -1 : 1) * i * u * .22, Selva.ramoY(r, fx, W, H) + e * .8, u * (.42 + .1 * (i % 3)), 1.57 + (i % 2 ? .6 : -.6) + (esq ? -.5 : .5), p.folha[i % 2]);
    }
    // chão
    const chao = (y, cor, s) => { c.fillStyle = cor; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, H * y + Math.sin(x / 120 + s) * 7); c.lineTo(W, H); c.fill(); };
    chao(.805, 'rgba(10,40,30,.18)', .5); chao(.815, p.chao, .5); chao(.93, p.chao2, 2);
    for (const [x, s] of [[.24, 1], [.52, .8], [.79, 1.1]]) for (let i = 0; i < 5; i++) Selva.folha(c, W * x, H * .84, u * .5 * s, -1.57 + (i - 2) * .42, p.folha[i % 2]);
    for (const x of [.33, .66]) { c.fillStyle = p.flor; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(W * x + Math.cos(i * 1.257) * 8, H * .83 + Math.sin(i * 1.257) * 8, 7, 0, 7); c.fill(); } c.fillStyle = '#ffcf3f'; c.beginPath(); c.arc(W * x, H * .83, 5, 0, 7); c.fill(); }
  },
  folha(c, x, y, l, a, cor) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = cor; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .3, -l * .32, l * .75, -l * .26, l, 0); c.bezierCurveTo(l * .75, l * .26, l * .3, l * .32, 0, 0); c.fill(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.beginPath(); c.moveTo(l * .08, 0); c.lineTo(l * .86, 0); c.stroke(); c.restore(); },
  // Folhagem a mexer por cima (alto do ecrã) e à frente (cantos de baixo)
  frente(g, W, H, t, n, topo) {
    const cor = n ? ['#17503f', '#1f6a56', '#2a7f5c'] : ['#1f7a48', '#2f9e5b', '#5dbb62'], u = Math.max(60, Math.min(W, 1200) / 9);
    if (topo) { for (let i = Math.ceil(W * (W < 700 ? .62 : .42) / (u * .55)), k = Math.ceil(W / (u * .55)); i <= k; i++) Selva.folha(g, i * u * .55, -12, u * (.62 + .2 * (i % 3)), 1.57 + Math.sin(i * 2.1) * .5 + Math.sin(t * .8 + i) * .05, cor[i % 3]); return; }
    for (const s of [0, 1]) for (let i = 0; i < 4; i++) Selva.folha(g, s ? W + 8 : -8, H + 10, u * (1.15 - i * .12), s ? -1.75 - i * .36 + Math.sin(t * .9 + i) * .04 : -1.4 + i * .36 + Math.sin(t * .9 + i + 2) * .04, cor[i % 3]);
  },
  banana(g, x, y) { const q = () => { g.beginPath(); g.moveTo(x - 15, y - 3); g.quadraticCurveTo(x, y + 22, x + 19, y - 4); g.quadraticCurveTo(x + 2, y + 9, x - 15, y - 3); }; g.lineJoin = 'round'; q(); g.strokeStyle = '#fffdf6'; g.lineWidth = 11; g.stroke(); g.strokeStyle = Peixe.TINTA; g.lineWidth = 5; g.stroke(); g.fillStyle = '#ffcf3f'; g.fill(); },
  laco(g, x, y, aperto) { const q = () => { g.beginPath(); g.moveTo(x, y - 46); g.lineTo(x, y - 18); g.stroke(); g.beginPath(); g.ellipse(x, y, 25 - aperto * 7, 18 - aperto * 4, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y - 20, 3, 0, 7); g.stroke(); }; g.strokeStyle = '#fffdf6'; g.lineWidth = 13; q(); g.strokeStyle = Peixe.TINTA; g.lineWidth = 8; q(); g.strokeStyle = '#d99a4e'; g.lineWidth = 4; q(); }
};
