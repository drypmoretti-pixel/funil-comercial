// Mapa 3D das bases ligadas, com a bolinha azul da base de conhecimento no centro. Sem biblioteca externa e sem nenhum dado: tudo chega por dados().
window.JarvisMapa = (cv, op) => {
'use strict';
const cx = cv.getContext('2d'), PERSP = 820, R_FOLHA = 268, R_HUB = 168, R_BOLA = 42, NOME = 'Base de conhecimento', AZUL = [96, 196, 255];
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
let W = 0, H = 0, escala = 1, nos = [], por = {}, elos = [], centro = null;
let sel = null, sobre = null, luzes = {}, ultGesto = -1e9, mexeu = false;
// câmera: atual e alvo
const cam = { yaw: .5, pit: -.22, zoom: 1, x: 0, y: 0, z: 0 }, alvo = { ...cam }, inercia = { y: 0, p: 0 };

/* ---------- posições ---------- */
const norma = (v) => { const m = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / m, v[1] / m, v[2] / m]; };
const fib = (i, n) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), t = i * 2.399963; return [Math.cos(t) * r, y, Math.sin(t) * r]; };
// empurra pontos na superfície da esfera até ninguém ficar em cima de ninguém
function espalha(ps, voltas, raio) {
  for (let v = 0; v < voltas; v++) for (let i = 0; i < ps.length; i++) {
    const a = ps[i], f = [0, 0, 0];
    for (let j = 0; j < ps.length; j++) { if (i === j) continue; const b = ps[j], d = [a.d[0] - b.d[0], a.d[1] - b.d[1], a.d[2] - b.d[2]], m = Math.hypot(...d) || .01, lm = raio(a, b); if (m < lm) { const k = (lm - m) / m * .3; for (let c = 0; c < 3; c++) f[c] += d[c] * k; } }
    if (a.casa) for (let c = 0; c < 3; c++) f[c] += (a.casa[c] - a.d[c]) * .05;
    a.d = norma([a.d[0] + f[0], a.d[1] + f[1], a.d[2] + f[2]]);
  }
}
function dados(notas, ligacoes) {
  const antes = por; por = {}; const c = notas.find((n) => n.grupo === 'centro') || notas[0]; if (!c) { nos = []; elos = []; centro = sel = null; return; }
  const grupos = [...new Set(notas.filter((n) => n !== c).map((n) => n.grupo))], qt = (g) => notas.filter((n) => n.grupo === g && !n.hub).length;
  grupos.sort((a, b) => qt(b) - qt(a));
  const G = grupos.map((g, i) => ({ g, d: fib((i * 5) % grupos.length, grupos.length), p: Math.sqrt(qt(g) + 1) }));
  if (new Set(G.map((x) => x.d.join())).size < G.length) G.forEach((x, i) => x.d = fib(i, grupos.length));
  const soma = Math.sqrt(G.reduce((s, x) => s + x.p * x.p, 0)); espalha(G, 160, (a, b) => 2.05 * (a.p + b.p) / soma);
  nos = []; const novo = (n, d, r, raio, tom) => { const p = d.map((v) => v * r), no = { id: n.slug, titulo: n.titulo, hub: !!n.hub, grupo: n.grupo, casa: p, p: p.slice(), v: [0, 0, 0], raio, tom, la: 0, viz: [] }; nos.push(no); por[n.slug] = no; return no; };
  centro = novo(c, [0, 0, 0], 0, R_BOLA, 150);
  const folhas = [];
  G.forEach((x, gi) => {
    const tom = 132 + (gi * 5 % G.length) / Math.max(1, G.length - 1) * 42, hubs = notas.filter((n) => n !== c && n.hub && n.grupo === x.g), fs = notas.filter((n) => n !== c && !n.hub && n.grupo === x.g);
    const u = norma(Math.abs(x.d[1]) > .9 ? [1, 0, 0] : [x.d[2], 0, -x.d[0]]), w = [x.d[1] * u[2] - x.d[2] * u[1], x.d[2] * u[0] - x.d[0] * u[2], x.d[0] * u[1] - x.d[1] * u[0]];
    const gira = (r, t) => norma([0, 1, 2].map((k) => x.d[k] + (u[k] * Math.cos(t) + w[k] * Math.sin(t)) * r));
    hubs.forEach((n, i) => novo(n, hubs.length > 1 ? gira(.3, i * 6.283 / hubs.length) : x.d, R_HUB, 8.5, tom));
    fs.forEach((n, i) => { const d = gira(.17 * Math.sqrt(i + .8), i * 2.399963); folhas.push({ n, d, casa: d.slice(), tom, i }); });
  });
  espalha(folhas, 90, () => Math.min(.52, 2.9 / Math.sqrt(folhas.length + 1)));
  folhas.forEach((f) => novo(f.n, f.d, R_FOLHA * (.93 + (f.i * 7 % 5) * .035), 5, f.tom));
  nos.forEach((n) => { if (antes[n.id]) { n.la = antes[n.id].la; } });
  elos = ligacoes.map(([a, b], i) => ({ a: por[a], b: por[b], i })).filter((e) => e.a && e.b && e.a !== e.b);
  elos.forEach((e) => { e.a.viz.push(e.b); e.b.viz.push(e.a); });
  if (sel) { const ids = sel.ids.filter((i) => por[i]); ids.length === sel.ids.length ? marca(ids) : (sel = null, op.aoFoco(null)); }
}
function mede() {
  const r = cv.parentElement.getBoundingClientRect(); if (!r.width || !r.height) return;
  const dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  escala = Math.min(W / 2 - (W < 460 ? -8 : 56), H / 2 - 62) / (R_FOLHA * 1.12);
}

/* ---------- projeção ---------- */
let cy = 1, sy = 0, cp = 1, sp = 0;
function gira(x, y, z) { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; }
function proj(p) {
  const [x, y, z] = gira(p[0] - cam.x, p[1] - cam.y, p[2] - cam.z), f = Math.min(2.6, PERSP / Math.max(200, PERSP - z)), k = f * escala * cam.zoom;
  return { x: W / 2 + x * k, y: H / 2 + y * k, z, k };
}
const prof = (z) => lim((z + 330) / 640, 0, 1); // 0 fundo, 1 frente

/* ---------- foco ---------- */
function marca(ids) {
  const ns = ids.map((i) => por[i]), viz = new Set(ns); ns.forEach((n) => ids.length === 1 && n.viz.forEach((v) => viz.add(v))); sel = { ids, ns, viz };
}
const perto = (de, para) => de + ((para - de + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
function mira(p, folga) { const h = Math.hypot(p[0], p[2]); if (h + Math.abs(p[1]) < 1) return; alvo.yaw = perto(cam.yaw, -Math.atan2(p[0], p[2]) + folga); alvo.pit = lim(Math.atan2(p[1], h) - .16, -1.3, 1.3); inercia.y = inercia.p = 0; }
function foca(...ids) {
  ids = ids.filter((i) => por[i]); if (!ids.length) return; marca(ids);
  const ps = [...sel.viz].map((n) => n.casa), c = [0, 1, 2].map((k) => { const v = ps.map((p) => p[k]); return (Math.min(...v) + Math.max(...v)) / 2; }), r = Math.max(60, ...ps.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  const m = [0, 1, 2].map((k) => sel.ns.reduce((s, n) => s + n.casa[k], 0) / sel.ns.length);
  if (ids[0] === centro.id && ids.length === 1) { alvo.x = alvo.y = alvo.z = 0; alvo.zoom = 1.25; }
  else { const dois = ids.length === 2; mira(m, dois && ids.includes(centro.id) ? 1.25 : .5); [alvo.x, alvo.y, alvo.z] = c; alvo.zoom = lim(R_FOLHA / r * .92, 1, dois ? 1.6 : 2); }
  ultGesto = performance.now(); avisa();
}
function avisa() { op.aoFoco(sel && { ids: sel.ids, viz: sel.ids.length === 1 ? [...new Set(sel.ns[0].viz.map((n) => n.id))] : sel.ids }); }
function geral() { sel = null; alvo.x = alvo.y = alvo.z = 0; alvo.zoom = 1; alvo.pit = lim(alvo.pit, -.45, .45); ultGesto = performance.now() - 2500; op.aoFoco(null); }
function acende(id) { const n = por[id]; if (!n) return; luzes[id] = performance.now(); if (sel) geral(); if (n !== centro && performance.now() - ultGesto > 1500 || !mexeu) { mira(n.casa, .3); } }
const zoom = (f) => { alvo.zoom = lim(alvo.zoom * f, .6, 4); ultGesto = performance.now(); };

/* ---------- bolinha da base ---------- */
const NB = 560, B = []; for (let i = 0; i < NB; i++) { const d = fib(i, NB); B.push({ d, s: Math.random() * 6.28, k: .6 + Math.random() * .8 }); }
const ANEIS = [[1.42, 1.2, 1.5, 84], [1.62, .45, -1.1, 96], [1.84, -.85, .75, 66]];
const ponto = (x, y, r) => { if (r < .9) return cx.fillRect(x - r, y - r, r * 2, r * 2); cx.beginPath(); cx.arc(x, y, r * 1.1, 0, 7); cx.fill(); };
function bola(t, est, frente) {
  const { e, cor, fase, giro } = est, o = proj(centro.p), k = o.k, R = R_BOLA * (1 + e * .16), rgb = cor.map(Math.round);
  cx.globalCompositeOperation = 'lighter';
  if (!frente) {
    cx.globalCompositeOperation = 'source-over'; const s = cx.createRadialGradient(o.x, o.y, 0, o.x, o.y, R * k * 1.35); s.addColorStop(0, 'rgba(4,14,10,.92)'); s.addColorStop(.7, 'rgba(4,14,10,.6)'); s.addColorStop(1, 'rgba(4,14,10,0)'); cx.fillStyle = s; cx.beginPath(); cx.arc(o.x, o.y, R * k * 1.35, 0, 7); cx.fill(); cx.globalCompositeOperation = 'lighter';
    const h = R * k * (2.5 + e), g = cx.createRadialGradient(o.x, o.y, R * k * .2, o.x, o.y, h); g.addColorStop(0, `rgba(${rgb},${.36 + e * .34})`); g.addColorStop(.45, `rgba(${rgb},${.09 + e * .1})`); g.addColorStop(1, `rgba(${rgb},0)`); cx.fillStyle = g; cx.beginPath(); cx.arc(o.x, o.y, h, 0, 7); cx.fill();
  }
  const s1 = Math.sin(giro), c1 = Math.cos(giro);
  for (const b of B) {
    const [x, y, z] = b.d, onda = Math.sin(x * 3.1 + t * 1.7 * b.k) + Math.sin(y * 4.3 - t * 2.3) + Math.sin(z * 3.7 + t * 1.1 + b.s), q = R * (1 + e * .3 * onda * .5 + (fase === 'pensando' ? .07 * Math.sin(t * 5 + b.s) : 0));
    const g = gira((x * c1 + z * s1) * q, y * q, (-x * s1 + z * c1) * q); if (frente !== g[2] >= 0) continue;
    const a = (g[2] / R + 1) / 2, r = Math.max(.45, (.55 + a * .85) * k * (.95 + e * .5)); cx.fillStyle = `rgba(${rgb},${lim(.2 + a * .8, 0, 1)})`; ponto(o.x + g[0] * k, o.y + g[1] * k, r);
  }
  for (const [ra, inc, vel, n] of ANEIS) for (let i = 0; i < n; i++) {
    const a = i / n * 6.2832 + giro * vel, rr = R * ra, X = Math.cos(a) * rr, Y = Math.sin(a) * rr, g = gira(X, Y * Math.sin(inc), Y * Math.cos(inc)); if (frente !== g[2] >= 0) continue;
    const r = (i % 6 ? .55 : 1.1) * k; cx.fillStyle = `rgba(${rgb},${.18 + (g[2] / rr + 1) * .28 + e * .2})`; ponto(o.x + g[0] * k, o.y + g[1] * k, r);
  }
  if (frente) { const h = R * k * (.42 + e * .35), g = cx.createRadialGradient(o.x, o.y, 0, o.x, o.y, h); g.addColorStop(0, `rgba(255,255,255,${.75 + e * .2})`); g.addColorStop(.3, `rgba(${rgb},.6)`); g.addColorStop(1, `rgba(${rgb},0)`); cx.fillStyle = g; cx.beginPath(); cx.arc(o.x, o.y, h, 0, 7); cx.fill(); }
  cx.globalCompositeOperation = 'source-over';
}

/* ---------- desenho ---------- */
const halo = document.createElement('canvas'); halo.width = halo.height = 64; { const h = halo.getContext('2d'), g = h.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(70,255,170,.75)'); g.addColorStop(.35, 'rgba(43,224,138,.25)'); g.addColorStop(1, 'rgba(43,224,138,0)'); h.fillStyle = g; h.fillRect(0, 0, 64, 64); }
const curto = (n) => { if (n === centro) return NOME; const b = n.titulo.split(' · ')[0], m = W < 460 ? 20 : 26; return b.length > m ? b.slice(0, m - 1).trim() + '…' : b; };
let caixas = [];
function curva(e) { // elo que não passa pelo centro faz arco por fora da bolinha
  const a = e.a.p, b = e.b.p; if (e.a === centro || e.b === centro) return null; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r = Math.hypot(...m), alvoR = (Math.hypot(...a) + Math.hypot(...b)) / 2, folga = e.a.grupo === e.b.grupo ? 1 : 1.04, k = r < 20 ? 0 : (alvoR * folga * 2 - r) / r * .6 + .4;
  return r < 20 ? [m[0], m[1] - alvoR, m[2]] : [m[0] * k, m[1] * k, m[2] * k];
}
// nenhum ponto passa na frente da bolinha: perto dela, ele desliza em volta (só na tela, a posição 3D não muda)
function contorna(dt) {
  const c = centro.q, dentro = R_BOLA * c.k * 1.4 + (W < 460 ? 16 : 24), fora = dentro * 2, desce = 9;
  for (const n of nos) {
    if (n === centro) continue; const q = n.q, dx = q.x - c.x, dy = q.y + desce - c.y, d = Math.hypot(dx, dy), alvoA = Math.atan2(dy, dx); if (d >= fora) { n.ang = alvoA; continue; }
    if (n.ang == null) n.ang = alvoA; let lag = perto(0, n.ang - alvoA); const passo = .045 * dt; lag = Math.abs(lag) <= passo ? 0 : lag - Math.sign(lag) * passo; n.ang = alvoA + lag;
    const a = alvoA + lag * (1 - d / fora), nd = Math.sqrt(dentro * dentro + d * d * (1 - dentro * dentro / (fora * fora))); q.x = c.x + Math.cos(a) * nd; q.y = c.y + Math.sin(a) * nd - desce;
  }
}
let giroB = 0, eB = .06;
function desenha(ts, dt) {
  if (!W || !nos.length) return; const t = ts / 1000, livre = !arr && !sel && ts - ultGesto > 3500 && !calmo;
  fisica(dt);
  if (!arr) { alvo.yaw += inercia.y * dt; alvo.pit = lim(alvo.pit + inercia.p * dt, -1.35, 1.35); const q = Math.pow(.93, dt); inercia.y *= q; inercia.p *= q; }
  const algumaLuz = Object.values(luzes).some((v) => ts - v < 3000); if (livre && !algumaLuz) alvo.yaw += .0022 * dt; else if (sel && !arr && !calmo) alvo.yaw += Math.cos(t * .5) * .0006 * dt;
  const m = calmo ? 1 : 1 - Math.pow(arr ? .6 : .9, dt); for (const c in cam) cam[c] += (alvo[c] - cam[c]) * m;
  cy = Math.cos(cam.yaw); sy = Math.sin(cam.yaw); cp = Math.cos(cam.pit); sp = Math.sin(cam.pit);
  cx.clearRect(0, 0, W, H); nos.forEach((n) => n.q = proj(n.p)); contorna(dt);
  const f = sobre && !sel ? new Set([sobre, ...sobre.viz]) : sel && sel.viz, luz = (n) => Math.max(0, 1 - (ts - (luzes[n.id] || -1e9)) / 6000), vivas = nos.some((n) => luz(n) > 0);
  eB += ((vivas ? .34 : .08) - eB) * .05 * dt; giroB += (.0035 + eB * .02) * dt; const est = { e: eB, cor: AZUL, fase: 'parado', giro: giroB }; // brilha mais quando uma nota está sendo consultada
  for (const e of elos) {
    const A = e.a.q, C = e.b.q, c = curva(e), Q = c && proj(c); e.q = Q; const L = Math.min(1, luz(e.a) * (luz(e.b) || (e.b === centro ? .6 : .4)) + luz(e.b) * .35), d = prof((A.z + C.z) / 2);
    const forte = sel ? (sel.ids.length === 2 ? sel.ids.includes(e.a.id) && sel.ids.includes(e.b.id) : sel.ns[0] === e.a || sel.ns[0] === e.b) : sobre && (sobre === e.a || sobre === e.b), h = e === eloSobre;
    cx.beginPath(); cx.moveTo(A.x, A.y); Q ? cx.quadraticCurveTo(Q.x, Q.y, C.x, C.y) : cx.lineTo(C.x, C.y);
    const al = L > .02 ? .3 + L * .7 : forte ? .95 : h ? .9 : (.08 + d * d * .42) * (f ? .3 : 1); cx.strokeStyle = forte || h || L > .02 ? `rgba(110,255,190,${al})` : `rgba(60,205,140,${al})`; cx.lineWidth = (L > .02 ? 1.2 + L * 1.8 : forte ? 2 : h ? 2.2 : .6 + d * .8); cx.stroke();
    if (!calmo && (!f || forte || L > .02)) { const v = (ts / (L > .02 ? 900 : forte ? 1800 : 5200) + e.i * .37) % 1, u = 1 - v, px = Q ? u * u * A.x + 2 * u * v * Q.x + v * v * C.x : A.x * u + C.x * v, py = Q ? u * u * A.y + 2 * u * v * Q.y + v * v * C.y : A.y * u + C.y * v, r = L > .02 || forte ? 2.4 : .7 + d * .9; cx.fillStyle = L > .02 || forte ? '#dcffee' : `rgba(120,255,190,${.15 + d * .6})`; cx.beginPath(); cx.arc(px, py, r, 0, 7); cx.fill(); }
  }
  const ord = nos.filter((n) => n !== centro).sort((a, b) => a.q.z - b.q.z), zc = centro.q.z; let feita = false;
  const no = (n) => {
    const q = n.q, d = prof(q.z), L = luz(n), dentro = !f || f.has(n), foc = sel && sel.ns.includes(n) || n === sobre, r = n.r = (n.raio + L * 2.5 + (foc ? 2 : 0)) * q.k * (.95 + (W < 460 ? .5 : .1)), al = (.35 + d * .65) * (dentro || L > 0 ? 1 : .28) * (vivas && !L && !f ? .6 : 1);
    if (L > 0 || foc || n.hub) { cx.globalAlpha = al * (foc || L > 0 ? 1 : .5); const g = r * (foc || L > 0 ? 5.5 : 3.6); cx.drawImage(halo, q.x - g, q.y - g, g * 2, g * 2); }
    cx.globalAlpha = al; cx.fillStyle = '#04100b'; cx.beginPath(); cx.arc(q.x, q.y, r + 1, 0, 7); cx.fill();
    const lz = foc || L > .2 ? 92 : n.hub ? 58 : 66 - d * 4; cx.fillStyle = `hsl(${n.tom} ${foc ? 90 : 70}% ${lz}%)`; cx.beginPath(); cx.arc(q.x, q.y, r, 0, 7); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.5)'; cx.beginPath(); cx.arc(q.x - r * .32, q.y - r * .34, r * .3, 0, 7); cx.fill();
    if (n.hub || foc) { cx.strokeStyle = `hsl(${n.tom} 80% 65%)`; cx.globalAlpha = al * .5; cx.lineWidth = 1; cx.beginPath(); cx.arc(q.x, q.y, r + 4.5 * q.k, 0, 7); cx.stroke(); }
    cx.globalAlpha = 1;
  };
  for (const n of ord) { if (!feita && n.q.z > zc) { bola(t, est, false); bola(t, est, true); feita = true; } no(n); } if (!feita) { bola(t, est, false); bola(t, est, true); }
  rotulos(ord, f, luz, dt);
}
function rotulos(ord, f, luz, dt) {
  const pq = W < 460, peso = (n) => (sel && sel.ns.includes(n) || n === sobre ? 900 : 0) + (luz(n) > 0 ? 500 : 0) + (f && f.has(n) ? 300 : 0) + (n === centro ? 400 : n.hub ? 200 : 0) + (n.la > .5 ? 40 : 0) + n.q.z / 5; caixas = [];
  const R = centro.q.k * R_BOLA, cz = centro.q;
  for (const n of [...ord, centro].sort((a, b) => peso(b) - peso(a))) {
    let y, c; const q = n.q, forte = n.hub || n === centro, foc = sel && sel.ns.includes(n) || n === sobre, L = luz(n), d = prof(q.z), px = Math.round(lim((forte ? 14 : 12) * (.86 + d * .22) * Math.min(1.25, .75 + cam.zoom * .25), 11, 18)) + (foc ? 1 : 0);
    cx.font = `${forte || foc ? 700 : 500} ${px}px Inter,sans-serif`; const nome = curto(n), w = cx.measureText(nome).width;
    const fora = f && !f.has(n) && !L, tras = !forte && !foc && !(f && f.has(n)) && !L && d < (pq ? .58 : .42);
    const poe = (cima) => { y = n === centro ? q.y + R * 1.28 : cima ? q.y - n.r - px - 6 : q.y + n.r + 5; c = [q.x - w / 2 - 4, y - 2, q.x + w / 2 + 4, y + px + 3]; return c[0] > 2 && c[2] < W - 2 && c[1] > 2 && c[3] < H - 2 && !caixas.some((k) => c[0] < k[2] && c[2] > k[0] && c[1] < k[3] && c[3] > k[1]) && (n === centro || Math.hypot(lim(cz.x, c[0], c[2]) - cz.x, lim(cz.y, c[1], c[3]) - cz.y) > R * 1.02); };
    let ok = false; if (!fora && !tras) { ok = poe(n.cima); if (!ok && n !== centro) { if (poe(!n.cima)) { ok = true; n.cima = !n.cima; n.la = Math.min(n.la, .2); } } } if (!ok) poe(n.cima); if (ok) { c.no = n; caixas.push(c); }
    n.la += ((ok ? 1 : 0) - n.la) * (1 - Math.pow(ok ? .82 : .7, dt)); if (n.la < .03) continue;
    cx.globalAlpha = n.la * (foc || L || f ? 1 : forte ? .55 + d * .45 : .35 + d * .65); cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.lineJoin = 'round'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(4,14,10,.9)'; cx.strokeText(nome, q.x, y); cx.fillStyle = forte || foc || L ? '#fff' : '#c6e6d8'; cx.fillText(nome, q.x, y); cx.globalAlpha = 1;
  }
}

/* ---------- puxar pontos e linhas, com mola de volta ---------- */
let arr = null, eloSobre = null; const dedos = new Map(); let pinca = null;
function fisica(dt) {
  const s = Math.min(2, dt);
  for (const n of nos) {
    if (n === centro || arr && arr.puxa && arr.puxa.includes(n)) continue; let dx = 0, dy = 0, dz = 0;
    if (arr && arr.puxa) for (const v of n.viz) if (arr.puxa.includes(v)) { dx += (v.p[0] - v.casa[0]) * .35; dy += (v.p[1] - v.casa[1]) * .35; dz += (v.p[2] - v.casa[2]) * .35; }
    const alvoP = [n.casa[0] + dx, n.casa[1] + dy, n.casa[2] + dz]; for (let k = 0; k < 3; k++) { n.v[k] = (n.v[k] + (alvoP[k] - n.p[k]) * .045 * s) * Math.pow(.86, s); n.p[k] += n.v[k] * s; }
  }
}
function move(n, dx, dy) { // arrasto na tela vira deslocamento no plano de frente para a câmera
  const k = n.q.k, x = dx / k, y = dy / k, y1 = y * cp, z1 = -y * sp; n.p[0] += x * cy - z1 * sy; n.p[1] += y1; n.p[2] += x * sy + z1 * cy; n.v = [0, 0, 0];
}
function achaNo(x, y, toque) {
  const c = caixas.find((k) => x > k[0] && x < k[2] && y > k[1] && y < k[3]); const nb = naBola(x, y); let m = null, dm = nb ? 1 : toque ? 20 : 13; // sobre a bolinha, só vale acertar o ponto em cheio
  for (const n of nos) { if (n === centro || !n.q || sel && !sel.viz.has(n) && prof(n.q.z) < .3) continue; const d = Math.hypot(n.q.x - x, n.q.y - y) - n.r * .6 - (n.q.z > 0 ? 2 : 0); if (d < dm && !(n.q.z < centro.q.z && nb)) { dm = d; m = n; } } return m || !nb && c && c.no || null;
}
const naBola = (x, y) => centro && centro.q && Math.hypot(centro.q.x - x, centro.q.y - y) < R_BOLA * centro.q.k * 1.15;
function achaElo(x, y, toque) {
  let m = null, dm = toque ? 13 : 7;
  for (const e of elos) { if (!e.a.q) continue; const A = e.a.q, C = e.b.q, Q = e.q, na = sel && (sel.ns.includes(e.a) || sel.ns.includes(e.b)); let ax = A.x, ay = A.y; for (let i = 1; i <= 14; i++) { const v = i / 14, u = 1 - v, bx = Q ? u * u * A.x + 2 * u * v * Q.x + v * v * C.x : A.x * u + C.x * v, by = Q ? u * u * A.y + 2 * u * v * Q.y + v * v * C.y : A.y * u + C.y * v, l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, s = lim(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l, 0, 1), d = Math.hypot(ax + (bx - ax) * s - x, ay + (by - ay) * s - y) + (1 - prof((A.z + C.z) / 2)) * 3 - (na ? 3 : 0); if (d < dm) { dm = d; m = e; } ax = bx; ay = by; } } return m;
}
const loc = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const gesto = () => { ultGesto = performance.now(); if (!mexeu) { mexeu = true; op.aoMexer(); } };
const duplo = () => { const [a, b] = [...dedos.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
function desloca(dx, dy) { const k = escala * cam.zoom, x = -dx / k, y = -dy / k, y1 = y * cp, z1 = -y * sp; alvo.x = lim(alvo.x + x * cy - z1 * sy, -300, 300); alvo.y = lim(alvo.y + y1, -300, 300); alvo.z = lim(alvo.z + x * sy + z1 * cy, -300, 300); }
cv.addEventListener('pointerdown', (e) => {
  const [x, y] = loc(e), tq = e.pointerType !== 'mouse'; try { cv.setPointerCapture(e.pointerId); } catch (_) {} dedos.set(e.pointerId, [x, y]); gesto(); inercia.y = inercia.p = 0; alvo.yaw = cam.yaw; alvo.pit = cam.pit;
  if (dedos.size === 2) { if (arr) arr.nulo = true; arr = { nulo: true }; pinca = duplo(); return; }
  const n = achaNo(x, y, tq), b = !n && naBola(x, y), l = !n && !b && achaElo(x, y, tq), lsel = l && sel && (sel.ids.length === 2 ? sel.ids.includes(l.a.id) && sel.ids.includes(l.b.id) : sel.ns[0] === l.a || sel.ns[0] === l.b);
  arr = { x, y, x0: x, y0: y, t: performance.now(), n, b, l, desl: e.button === 2 || e.shiftKey, pegar: n && n !== centro ? [n] : lsel ? [l.a, l.b].filter((q) => q !== centro) : null };
});
cv.addEventListener('pointermove', (e) => {
  const [x, y] = loc(e);
  if (!dedos.has(e.pointerId)) { if (e.pointerType === 'mouse' && centro) { sobre = achaNo(x, y); if (sobre === centro) sobre = null; const b = !sobre && naBola(x, y); eloSobre = !sobre && !b ? achaElo(x, y) : null; cv.style.cursor = sobre || eloSobre || b ? 'pointer' : 'grab'; } return; }
  dedos.set(e.pointerId, [x, y]); gesto();
  if (dedos.size === 2 && pinca) { const p = duplo(); alvo.zoom = lim(alvo.zoom * p.d / (pinca.d || 1), .6, 4); desloca(p.x - pinca.x, p.y - pinca.y); pinca = p; return; }
  if (!arr || arr.nulo) return; const dx = x - arr.x, dy = y - arr.y; if (!arr.foi && Math.hypot(x - arr.x0, y - arr.y0) < (e.pointerType === 'mouse' ? 4 : 9)) return;
  if (!arr.foi) { arr.foi = true; cv.style.cursor = 'grabbing'; if (arr.pegar && !arr.desl) arr.puxa = arr.pegar; }
  arr.x = x; arr.y = y;
  if (arr.puxa) arr.puxa.forEach((n) => move(n, dx, dy)); else if (arr.desl) desloca(dx, dy);
  else { const s = .0062 / Math.sqrt(Math.max(1, cam.zoom)); alvo.yaw += dx * s; alvo.pit = lim(alvo.pit - dy * s, -1.35, 1.35); inercia.y = inercia.y * .5 + dx * s * .35; inercia.p = inercia.p * .5 - dy * s * .35; arr.ult = performance.now(); }
});
function solta(e, cancela) {
  if (!dedos.delete(e.pointerId)) return; const a = arr; if (dedos.size < 2) pinca = null; if (dedos.size) return; arr = null; cv.style.cursor = 'grab'; if (!a || a.nulo) return;
  if (a.ult && performance.now() - a.ult > 90) inercia.y = inercia.p = 0;
  if (cancela || a.foi) return;
  if (a.n) { foca(a.n.id); op.aoNota(a.n.id); } else if (a.b) { foca(centro.id); op.aoNota(centro.id); } else if (a.l) foca(a.l.a.id, a.l.b.id); else if (sel) geral();
}
cv.addEventListener('pointerup', (e) => solta(e)); cv.addEventListener('pointercancel', (e) => solta(e, true));
cv.addEventListener('pointerleave', () => { if (!arr) sobre = eloSobre = null; });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('wheel', (e) => { e.preventDefault(); gesto(); zoom(Math.exp(-lim(e.deltaY * (e.deltaMode ? 20 : 1), -90, 90) * (e.ctrlKey ? .012 : .0028))); }, { passive: false });
cv.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, .2], ArrowDown: [0, -.2] }[e.key]; if (k) { alvo.yaw += k[0]; alvo.pit = lim(alvo.pit + k[1], -1.35, 1.35); } else if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(.8); else if (e.key === 'Escape') geral(); else return; e.preventDefault(); gesto(); });
return { dados, mede, desenha, foca, geral, acende, zoom, limpa: () => dados([], []),
  // leitura para os testes automáticos: só posições na tela
  _t: () => ({ R: centro.q.k * R_BOLA, cam: { ...cam }, sel: sel && sel.ids, nos: nos.map((n) => ({ id: n.id, x: n.q && n.q.x, y: n.q && n.q.y, z: n.q && n.q.z, r: n.r, la: n.la, des: Math.hypot(n.p[0] - n.casa[0], n.p[1] - n.casa[1], n.p[2] - n.casa[2]) })), elos: elos.map((e) => { const A = e.a.q, C = e.b.q, Q = e.q || { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 }; return { a: e.a.id, b: e.b.id, x: (A.x + C.x + 2 * Q.x) / 4, y: (A.y + C.y + 2 * Q.y) / 4 }; }) }) };
};
