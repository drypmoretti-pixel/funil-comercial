(() => {
'use strict';
const API = 'https://okolawlvmfyxzvnnpvtv.supabase.co/functions/v1/jarvis';
const Q = new URLSearchParams(location.search), DEMO = Q.get('demo') === '1';
const $ = (id) => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const guarda = (s, k, v) => { try { v === null ? s.removeItem(k) : s.setItem(k, v); } catch (_) {} };
const le = (s, k) => { try { return s.getItem(k) || ''; } catch (_) { return ''; } };

/* ---------- servidor ---------- */
let SENHA = DEMO ? '' : le(localStorage, 'jarvis_senha') || le(sessionStorage, 'jarvis_senha');
async function pede(acao, corpo) {
  if (DEMO) throw new Error('demo não usa rede');
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-jarvis-senha': SENHA }, body: JSON.stringify({ acao, ...corpo }) });
  if (!r.ok) { let m = ''; try { m = (await r.json()).erro; } catch (_) {} const e = new Error(m || 'Sem conexão com o servidor.'); e.status = r.status; throw e; }
  return r;
}
const pj = async (a, c) => (await pede(a, c)).json();
const real = {
  estado: () => pj('estado'),
  nota: (slug) => pj('nota', { slug }),
  buscar: async (q) => (await pj('buscar', { q })).notas,
  tarefa: async (a) => (await pj('tarefa', a)).tarefas,
  confirmar: (id, ok) => pj('proposta', { id, ok }),
  async *conversar(_, msgs) {
    const r = await pede('conversar', { mensagens: msgs });
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { done, value } = await rd.read(); buf += done ? dec.decode() : dec.decode(value, { stream: true });
      let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l) yield JSON.parse(l); }
      if (done) return;
    }
  },
};
const srv = DEMO ? window.JARVIS_DEMO : real;

/* ---------- texto seguro (markdown simples) ---------- */
function rico(alvo, txt) {
  const inline = (pai, s) => {
    const re = /\*\*(.+?)\*\*|\[\[([a-z0-9-]+)\]\]/g; let m, i = 0;
    while ((m = re.exec(s))) {
      if (m.index > i) pai.append(s.slice(i, m.index));
      if (m[1]) pai.append(el('b', '', m[1]));
      else { const n = porSlug[m[2]], a = el('a', 'nl', n ? n.titulo : m[2]); a.onclick = () => abrir(m[2]); pai.append(a); }
      i = re.lastIndex;
    }
    pai.append(s.slice(i));
  };
  let lista = null, par = null;
  for (const bruta of String(txt || '').split('\n')) {
    const l = bruta.trim(), h = l.match(/^#{1,4}\s+(.*)/), li = l.match(/^(?:[-•*]|(\d+)[.)])\s+(.*)/);
    if (!l) { lista = par = null; continue; }
    if (h) { lista = par = null; const e = el('h4'); inline(e, h[1]); alvo.append(e); continue; }
    if (li) { par = null; const tg = li[1] ? 'OL' : 'UL'; if (!lista || lista.tagName !== tg) { lista = el(tg); if (li[1]) lista.start = +li[1]; alvo.append(lista); } const e = el('li'); inline(e, li[2]); lista.append(e); continue; }
    lista = null; if (par) par.append(el('br')); else { par = el('p'); alvo.append(par); } inline(par, l);
  }
}
const limpo = (t) => String(t || '').replace(/\*\*|#+ |\[\[|\]\]/g, '').replace(/^[-•]\s/gm, '');
const br = (d) => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';

/* ---------- estado ---------- */
let notas = [], ligacoes = [], porSlug = {}, viz = {}, fase = 'parado', ocupado = false, atual = '', msgs = [], pendente = null, vozOn = Q.get('voz') !== '0' && le(localStorage, 'jarvis_voz') !== '0';
let nivel = 0, micNivel = 0;
const DICAS = { parado: 'Toque na esfera para falar', ouvindo: '<b>Pode falar</b>, estou ouvindo', pensando: 'Pensando', falando: '<b>Falando</b>, toque para interromper' };
function setFase(f, txt) { fase = f; if (txt) $('status').textContent = txt; else $('status').innerHTML = DICAS[f]; $('mic').classList.toggle('on', f === 'ouvindo'); }

/* ---------- esfera (a mesma da aula de inglês) ---------- */
const cv = $('orb'), cx = cv.getContext('2d'), N = 900, P = [];
for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), th = i * 2.399963; P.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r, s: Math.random() * 6.28, k: .6 + Math.random() * .8 }); }
const PAL = { parado: [60, 224, 150], ouvindo: [70, 215, 255], pensando: [185, 140, 255], falando: [60, 255, 150] };
let cor = [60, 224, 150], giro = 0;
function anel(c, raio, inc, rot, e, rgb, n, w) {
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rot, x = Math.cos(a) * raio, y = Math.sin(a) * raio * Math.cos(inc), z = Math.sin(a) * raio * Math.sin(inc), f = 700 / (700 - z * .8), al = Math.max(.1, (z / raio + 1) / 2) * (.7 + e * .3), t = w * f * (i * 7 % 5 === 0 ? 1.9 : 1); cx.fillStyle = `rgba(${rgb},${al})`; cx.fillRect(c + x * f - t, c + y * f - t, t * 2, t * 2); }
}
function esfera(ts) {
  const W = 600, c = 300, tt = ts / 1000; cx.clearRect(0, 0, W, W);
  const alvo = fase === 'falando' ? .5 + .3 * Math.abs(Math.sin(tt * 7.3) * Math.sin(tt * 2.9 + 1)) : fase === 'ouvindo' ? .35 + Math.min(1, micNivel * 5) * .7 : fase === 'pensando' ? .35 : .12 + .04 * Math.sin(tt * 1.4);
  nivel += (alvo - nivel) * .14; const e = Math.max(0, nivel), tg = PAL[fase]; for (let i = 0; i < 3; i++) cor[i] += (tg[i] - cor[i]) * .06;
  const rgb = cor.map(Math.round); giro += (fase === 'pensando' ? .045 : fase === 'parado' ? .006 : .016) + e * .02;
  cx.globalCompositeOperation = 'lighter';
  const R0 = 150 + e * 40, g = cx.createRadialGradient(c, c, R0 * .3, c, c, R0 * 2); g.addColorStop(0, `rgba(${rgb},${.28 + e * .3})`); g.addColorStop(.55, `rgba(${rgb},${.06 + e * .07})`); g.addColorStop(1, `rgba(${rgb},0)`); cx.fillStyle = g; cx.fillRect(0, 0, W, W);
  cx.save(); cx.translate(c, c); cx.rotate(giro * .4);
  for (let i = 0; i < 120; i++) { const a = i / 120 * 6.283, G = i % 10 === 0, l = G ? 16 : 7; cx.strokeStyle = `rgba(${rgb},${G ? .7 : .28})`; cx.lineWidth = G ? 2 : 1; cx.beginPath(); cx.moveTo(Math.cos(a) * 288, Math.sin(a) * 288); cx.lineTo(Math.cos(a) * (288 - l), Math.sin(a) * (288 - l)); cx.stroke(); }
  cx.restore(); cx.lineWidth = 3;
  for (let k = 0; k < 3; k++) { const st = giro * (k % 2 ? -1.3 : 1.1) + k * 2.1; cx.strokeStyle = `rgba(${rgb},${.55 - k * .12})`; cx.beginPath(); cx.arc(c, c, 258 - k * 14, st, st + .9 + e * 1.4 + k * .3); cx.stroke(); }
  const ax = .38 + Math.sin(tt * .3) * .12, sy = Math.sin(giro), cy = Math.cos(giro), sx = Math.sin(ax), cX = Math.cos(ax), Rb = 150 + e * 20;
  for (const p of P) {
    const nz = Math.sin(p.x * 3.1 + tt * 1.7 * p.k) + Math.sin(p.y * 4.3 - tt * 2.3) + Math.sin(p.z * 3.7 + tt * 1.1 + p.s), q = 1 + e * .55 * nz * .38 + (fase === 'pensando' ? .06 * Math.sin(tt * 5 + p.s) : 0);
    const x = p.x * q, y = p.y * q, z = p.z * q, x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cX - z1 * sx, z2 = y * sx + z1 * cX, f = 520 / (520 - z2 * Rb * 1.1), t = (.9 + (z2 + 1) * .9) * f * (1 + e * .5);
    cx.fillStyle = `rgba(${rgb},${Math.min(1, .25 + (z2 + 1) / 2 * .75)})`; cx.beginPath(); cx.arc(c + x1 * Rb * f, c + y1 * Rb * f, Math.max(.4, t), 0, 7); cx.fill();
  }
  anel(c, Rb * 1.42 + e * 10, 1.25, giro * 1.6, e, rgb, 130, 1.2); anel(c, Rb * 1.58, .55, -giro * 1.2 + 1, e, rgb, 150, 1.1); anel(c, Rb * 1.72, -.9, giro * .8 + 2, e, [255, 255, 255], 80, .9);
  const n = cx.createRadialGradient(c, c, 0, c, c, 64 + e * 50); n.addColorStop(0, 'rgba(255,255,255,.85)'); n.addColorStop(.25, `rgba(${rgb},.65)`); n.addColorStop(1, `rgba(${rgb},0)`); cx.fillStyle = n; cx.beginPath(); cx.arc(c, c, 64 + e * 50, 0, 7); cx.fill();
  cx.globalCompositeOperation = 'source-over';
}

/* ---------- mapa ---------- */
const mc = $('mapa'), mx = mc.getContext('2d'); let mw = 0, mh = 0, pos = {}, sobre = '', aceso = {}, centro = null;
const COR = ['#2be08a', '#46d7ff', '#f5c451', '#b98cff', '#ff9d6b', '#7ee0c9', '#ff8fb8', '#a9d65c', '#8fb0ff', '#e6c9a8'];
let corGrupo = {};
function arruma() {
  const r = mc.parentElement.getBoundingClientRect(); if (!r.width || !notas.length) return;
  const dpr = Math.min(2, devicePixelRatio || 1); mw = r.width; mh = r.height; mc.width = mw * dpr; mc.height = mh * dpr; mx.setTransform(dpr, 0, 0, dpr, 0, 0);
  pos = {}; centro = notas.find((n) => n.grupo === 'centro') || notas[0];
  const conta = {}; notas.forEach((n) => { if (n !== centro) conta[n.grupo] = (conta[n.grupo] || 0) + 1; });
  // intercala grupos grandes e pequenos, para os nomes centrais não se encostarem
  const ord = Object.keys(conta).sort((a, b) => conta[b] - conta[a]), grupos = []; while (ord.length) { grupos.push(ord.shift()); if (ord.length) grupos.push(ord.pop()); } corGrupo = {}; grupos.forEach((g, i) => corGrupo[g] = COR[i % COR.length]); corGrupo.centro = '#e8f5ef';
  const folhas = notas.filter((n) => n !== centro && !n.hub), margem = Math.min(150, mw * .26), rx = mw / 2 - margem, ry = mh / 2 - Math.min(145, mh * .19), X = mw / 2, Y = mh / 2;
  pos[centro.slug] = { x: X, y: Y, r: 13, a: 0 };
  // divide a elipse por comprimento de arco, para os nomes não se amontoarem
  const S = 720, arco = [0]; const pt = (i) => { const a = i / S * 6.2832 - 2.2; return [Math.cos(a) * rx, Math.sin(a) * ry, a]; };
  for (let i = 1; i <= S; i++) { const [a, b] = pt(i - 1), [c, d] = pt(i); arco.push(arco[i - 1] + Math.hypot(c - a, d - b)); }
  const em = (f) => { const v = ((f % 1) + 1) % 1 * arco[S]; let i = 0; while (arco[i] < v) i++; return pt(i); };
  const MIN = 3, tam = (g) => Math.max(MIN, folhas.filter((n) => n.grupo === g).length), vagas = grupos.reduce((s, g) => s + tam(g) + 1, 0); let k = 0;
  grupos.forEach((g, gi) => {
    const fs = folhas.filter((n) => n.grupo === g), ini = k, folga = (tam(g) - fs.length) / 2, dist = grupos.length > 7 ? (gi % 2 ? .7 : .5) : .56; k += folga;
    fs.forEach((n) => { const [x, y] = em((k + .5) / vagas); pos[n.slug] = { x: X + x, y: Y + y, r: 4.5, a: Math.atan2(y, x) }; k++; });
    k += folga; const meio = (ini + k) / 2 / vagas; k += 1;
    const hubs = notas.filter((n) => n !== centro && n.hub && n.grupo === g);
    hubs.forEach((n, i) => { const [x, y] = em(meio + (i - (hubs.length - 1) / 2) * .04); pos[n.slug] = { x: X + x * dist, y: Y + y * dist, r: 8, a: Math.atan2(y, x) }; });
  });
}
function mapa(ts) {
  if (!mw || !notas.length || !mc.offsetParent) return; mx.clearRect(0, 0, mw, mh);
  const foco = sobre || atual, viz1 = foco ? new Set([foco, ...(viz[foco] || [])]) : null, agora = performance.now();
  const luz = (s) => Math.max(0, 1 - (agora - (aceso[s] || -1e9)) / 6000), usando = notas.some((n) => luz(n.slug) > 0);
  ligacoes.forEach(([a, b], i) => {
    const A = pos[a], B = pos[b]; if (!A || !B) return; const L = Math.min(1, luz(a) * (luz(b) || .55) + luz(b) * .4), hl = foco && (a === foco || b === foco);
    const arv = porSlug[a].hub || porSlug[b].hub, dx = (A.x + B.x) / 2, dy = (A.y + B.y) / 2, q = arv ? 0 : .45, qx = dx + (mw / 2 - dx) * q, qy = dy + (mh / 2 - dy) * q;
    mx.beginPath(); mx.moveTo(A.x, A.y); mx.quadraticCurveTo(qx, qy, B.x, B.y);
    mx.strokeStyle = L > .02 ? `rgba(43,224,138,${.25 + L * .75})` : hl ? 'rgba(232,245,239,.55)' : `rgba(110,170,150,${arv ? .26 : .13})`; mx.lineWidth = L > .02 ? 1.2 + L * 1.6 : hl ? 1.5 : 1; mx.stroke();
    const v = (ts / (L > .02 ? 900 : 5200) + i * .37) % 1, u = 1 - v, px = u * u * A.x + 2 * u * v * qx + v * v * B.x, py = u * u * A.y + 2 * u * v * qy + v * v * B.y;
    mx.fillStyle = L > .02 ? '#d9ffec' : 'rgba(43,224,138,.45)'; mx.beginPath(); mx.arc(px, py, L > .02 ? 2.6 : 1.2, 0, 7); mx.fill();
  });
  const larg = mw < 460, cheio = notas.length > 40;
  notas.forEach((n) => {
    const p = pos[n.slug]; if (!p) return; const L = luz(n.slug), perto = !viz1 || viz1.has(n.slug), al = usando ? (L > 0 ? 1 : .45) : perto ? 1 : .55, c = corGrupo[n.grupo];
    mx.globalAlpha = al; if (L > 0 || n.slug === foco) { const g = mx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5); g.addColorStop(0, c + '88'); g.addColorStop(1, c + '00'); mx.fillStyle = g; mx.beginPath(); mx.arc(p.x, p.y, p.r * 5, 0, 7); mx.fill(); }
    mx.fillStyle = c; mx.beginPath(); mx.arc(p.x, p.y, p.r + L * 2.5, 0, 7); mx.fill(); if (n.hub) { mx.strokeStyle = c; mx.globalAlpha = al * .4; mx.lineWidth = 1; mx.beginPath(); mx.arc(p.x, p.y, p.r + 5, 0, 7); mx.stroke(); mx.globalAlpha = al; }
    const forte = n.hub || n === centro; mx.fillStyle = forte ? '#fff' : L > 0 || n.slug === foco ? '#fff' : '#b9d3c9';
    const max = larg ? 15 : cheio ? 20 : 24, base = forte ? n.titulo.split(' e ')[0] : cheio ? n.titulo.split(' · ')[0] : n.titulo, nome = base.length > max ? base.slice(0, max - 1).trim() + '…' : base;
    if (forte) { mx.font = `700 ${larg ? 12 : 14}px Inter,sans-serif`; mx.textAlign = 'center'; mx.textBaseline = 'top'; mx.lineWidth = 4; mx.strokeStyle = '#071410'; mx.strokeText(nome, p.x, p.y + p.r + 7); mx.fillText(nome, p.x, p.y + p.r + 7); }
    else { mx.save(); mx.translate(p.x, p.y); mx.font = `${larg || cheio ? 11.5 : 13}px Inter,sans-serif`; mx.textBaseline = 'middle'; const esq = Math.cos(p.a) < 0; mx.rotate(esq ? p.a + Math.PI : p.a); mx.textAlign = esq ? 'right' : 'left'; mx.fillText(nome, esq ? -10 : 10, 0); mx.restore(); }
    mx.globalAlpha = 1;
  });
}
const acha = (ev) => { const r = mc.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; let m = '', dm = 26; for (const s in pos) { const p = pos[s], h = porSlug[s] && porSlug[s].hub; let d = Math.hypot(p.x - x, p.y - y); if (!h) { const c = Math.cos(p.a), sn = Math.sin(p.a), l = Math.max(0, Math.min(100, (x - p.x) * c + (y - p.y) * sn)); d = Math.hypot(p.x + c * l - x, p.y + sn * l - y) * 1.6; } if (d < dm) { dm = d; m = s; } } return m; };
mc.onmousemove = (e) => { sobre = acha(e); }; mc.onmouseleave = () => { sobre = ''; }; mc.onclick = (e) => { const s = acha(e); if (s) abrir(s, true); };
new ResizeObserver(arruma).observe(mc.parentElement);
let ult = 0; function quadro(ts) { requestAnimationFrame(quadro); if (document.hidden || $('app').hidden || ts - ult < 30) return; ult = ts; if (cv.offsetParent) esfera(ts); mapa(ts); } requestAnimationFrame(quadro);

/* ---------- notas ---------- */
function indexa(e) { notas = e.notas; porSlug = {}; viz = {}; notas.forEach((n) => { porSlug[n.slug] = n; viz[n.slug] = []; }); ligacoes = e.ligacoes.filter(([a, b]) => porSlug[a] && porSlug[b]); ligacoes.forEach(([a, b]) => { viz[a].push(b); viz[b].push(a); }); $('mapaN').textContent = notas.length + ' notas ligadas'; arruma(); }
async function abrir(slug, mostra) {
  if (!porSlug[slug]) return; atual = slug; $('achados').hidden = true; if (mostra) aba('nota');
  const box = $('nota'); let n; try { n = await srv.nota(slug); } catch (e) { return falha(e, box); } if (atual !== slug) return;
  box.innerHTML = ''; box.scrollTop = 0; $('notaData').textContent = n.atualizado ? 'Atualizada em ' + br(n.atualizado) : '';
  box.append(el('h1', '', n.titulo)); rico(box, n.conteudo); const v = [...new Set(viz[slug])];
  if (v.length) { box.append(el('h4', '', 'Ligada a')); const d = el('div', 'liga'); v.forEach((s) => { const b = el('button', '', porSlug[s].titulo); b.onclick = () => abrir(s, true); d.append(b); }); box.append(d); }
}
let bt; $('busca').oninput = (e) => { clearTimeout(bt); const q = e.target.value.trim(), a = $('achados'); if (q.length < 2) { a.hidden = true; return; } bt = setTimeout(async () => { let r; try { r = await srv.buscar(q); } catch (x) { return; } a.innerHTML = ''; r.forEach((n) => { const b = el('button', '', n.titulo); b.append(el('small', '', n.trecho)); b.onclick = () => abrir(n.slug, true); a.append(b); }); if (!r.length) a.append(el('button', '', 'Nada encontrado')); a.hidden = false; }, 250); };
document.addEventListener('click', (e) => { if (!e.target.closest('.mapa')) $('achados').hidden = true; });

/* ---------- tarefas ---------- */
function mostraTarefas(ts) {
  const box = $('tarefas'); box.innerHTML = ''; const ab = ts.filter((t) => t.status === 'aberta').length; $('tarN').textContent = ab + (ab === 1 ? ' aberta' : ' abertas'); const h = new Date(Date.now() - 108e5).toISOString().slice(0, 10);
  if (!ts.length) box.append(el('p', 'vazio', 'Nenhuma tarefa ainda. Peça para o Jarvis criar ou escreva acima.'));
  ts.forEach((t) => { const l = el('label', 't' + (t.status === 'feita' ? ' ok' : t.prazo && t.prazo <= h ? ' vence' : '') + (t.nova ? ' nova1' : '')), c = el('input'); c.type = 'checkbox'; c.checked = t.status === 'feita'; const d = el('div', '', t.titulo), inf = [t.prazo && (t.prazo === h ? 'hoje' : t.prazo < h ? 'venceu em ' + br(t.prazo) : br(t.prazo)), t.nota_slug && porSlug[t.nota_slug] && porSlug[t.nota_slug].titulo].filter(Boolean).join(' · '); if (inf) d.append(el('small', '', inf)); c.onchange = async () => { try { mostraTarefas(await srv.tarefa({ id: t.id, status: c.checked ? 'feita' : 'aberta' })); } catch (e) { c.checked = !c.checked; falha(e); } }; l.append(c, d); box.append(l); });
}
$('nova').onsubmit = async (e) => { e.preventDefault(); const v = $('novaTxt').value.trim(); if (!v) return; try { mostraTarefas(await srv.tarefa({ criar: v })); $('novaTxt').value = ''; } catch (x) { falha(x); } };

/* ---------- conversa ---------- */
const poe = (e) => { $('chat').append(e); $('chat').scrollTop = 1e9; return e; };
function falha(e, onde) { if (e.status === 401) return sair('A senha não confere. Digite de novo.'); const b = el('div', 'b ele', e.message || 'Algo falhou. Tente de novo.'); if (onde) { onde.innerHTML = ''; onde.append(b); } else poe(b); }
function copiavel(ev) { const b = el('div', 'bloco'), h = el('h3', '', ev.titulo), c = el('button', '', 'Copiar'); c.onclick = async () => { try { await navigator.clipboard.writeText(ev.texto); c.textContent = 'Copiado'; } catch (_) { c.textContent = 'Selecione e copie'; } setTimeout(() => c.textContent = 'Copiar', 2000); }; h.append(c); b.append(h, el('div', 'txt', ev.texto), el('div', 'nota', 'Rascunho. Nada foi enviado.')); return b; }
function painel(ev) {
  const b = el('div', 'bloco'); b.append(el('h3', '', ev.titulo));
  if (ev.kpis && ev.kpis.length) { const k = el('div', 'kpis'); ev.kpis.forEach(([l, n]) => { const d = el('div'); d.append(el('b', '', String(n)), el('span', '', l)); k.append(d); }); b.append(k); }
  if (ev.barras && ev.barras.length) { const m = Math.max(1, ...ev.barras.map((x) => x[1])), d = el('div', 'barras'); ev.barras.forEach(([l, n]) => { const r = el('div', 'barra'), t = el('div'), i = el('i'); i.style.width = n / m * 100 + '%'; t.append(i); r.append(el('span', '', l), t, el('span', '', String(n))); d.append(r); }); b.append(d); }
  if (ev.linhas && ev.linhas.length) { const u = el('ul', 'linhas'); ev.linhas.forEach(([a, t]) => { const l = el('li'); l.append(el('b', '', a), el('span', '', t)); u.append(l); }); b.append(u); }
  return b;
}
function proposta(ev) {
  const b = el('div', 'bloco'), nome = { criar: 'Nova nota', substituir: 'Trocar o texto da nota', acrescentar: 'Acrescentar na nota' }[ev.modo] || 'Nota'; b.append(el('h3', '', nome + ': ' + ev.titulo)); const t = el('div', 'txt'); rico(t, ev.conteudo); b.append(t);
  const a = el('div', 'acoes'), s = el('button', 'pri', 'Confirmar'), n = el('button', '', 'Cancelar'); a.append(s, n); b.append(a);
  const fim = (m) => { a.remove(); b.append(el('div', 'nota', m)); if (pendente === dec) pendente = null; };
  const dec = async (ok) => { s.disabled = n.disabled = true; try { const r = await srv.confirmar(ev.id, ok); if (!ok) return fim('Cancelado. Nada foi guardado.'); fim('Guardado.'); if (!DEMO) indexa(await srv.estado()); aceso[r.slug] = performance.now(); await abrir(r.slug); } catch (e) { s.disabled = n.disabled = false; falha(e); } };
  s.onclick = () => dec(true); n.onclick = () => dec(false); pendente = dec; return b;
}
async function envia(txt) {
  txt = txt.trim(); if (!txt || ocupado) return; calar(); paraOuvir(); poe(el('div', 'b eu', txt)); $('fala').textContent = '';
  if (pendente && /^(sim|confirm\w*|pode (salvar|guardar|confirmar)|ok|salva|guarda)[.!]?$/i.test(txt)) { ocupado = true; setFase('pensando', 'Guardando'); await pendente(true); ocupado = false; setFase('parado'); return; }
  if (pendente && /^(não|nao|cancel\w*)[.!]?$/i.test(txt)) { ocupado = true; setFase('pensando', 'Cancelando'); await pendente(false); ocupado = false; setFase('parado'); return; }
  ocupado = true; setFase('pensando'); msgs.push({ role: 'user', content: txt }); let ps = null, resp = '', extra = [];
  try {
    for await (const ev of srv.conversar(txt, msgs.slice(-24))) {
      if (ev.t === 'passo') { if (!ps) ps = poe(el('div', 'passos')); ps.append(el('span', '', ev.txt)); $('chat').scrollTop = 1e9; if (ev.slug) aceso[ev.slug] = performance.now(); setFase('pensando', ev.txt); }
      else if (ev.t === 'abrir') abrir(ev.slug);
      else if (ev.t === 'rascunho') { poe(copiavel(ev)); extra.push('[rascunho mostrado: ' + ev.titulo + ']\n' + ev.texto); }
      else if (ev.t === 'painel') poe(painel(ev));
      else if (ev.t === 'proposta') { poe(proposta(ev)); extra.push('[anotação proposta: ' + ev.titulo + ']\n' + ev.conteudo); }
      else if (ev.t === 'tarefas') mostraTarefas(ev.tarefas);
      else if (ev.t === 'fim') resp = ev.texto;
      else if (ev.t === 'erro') throw new Error(ev.msg);
    }
    if (!resp) throw new Error('A resposta não chegou inteira. Tente de novo.');
    msgs.push({ role: 'assistant', content: [resp, ...extra].join('\n\n') }); const b = el('div', 'b ele'); rico(b, resp); poe(b); ocupado = false; await fala(resp);
  } catch (e) { msgs.pop(); ocupado = false; falha(e); setFase('parado'); return; }
  if (conversaVoz && !DEMO) ouvir(); else if (!ocupado) setFase('parado');
}
$('form').onsubmit = (e) => { e.preventDefault(); if (ocupado) return; conversaVoz = false; const v = $('texto').value; $('texto').value = ''; envia(v); };

/* ---------- voz ---------- */
let voz = null, falaId = 0, conversaVoz = false; const TTS = window.speechSynthesis;
const vozes = () => { if (!TTS) return; const v = TTS.getVoices().filter((x) => /^pt[-_]BR/i.test(x.lang)), o = [/natural|neural/i, /google/i, /luciana|felipe|fernanda/i]; voz = o.map((r) => v.find((x) => r.test(x.name))).find(Boolean) || v[0] || null; }; vozes(); if (TTS) TTS.onvoiceschanged = vozes;
function calar() { falaId++; if (TTS) TTS.cancel(); }
function fala(t) {
  t = limpo(t); const id = ++falaId; setFase('falando'); $('fala').textContent = t.length < 190 ? t : '';
  return new Promise((ok) => {
    let f = false; const fim = () => { if (!f) { f = true; clearInterval(iv); if (id === falaId) $('fala').textContent = ''; ok(); } }, iv = setInterval(() => { if (id !== falaId) fim(); }, 120);
    if (!vozOn || !TTS || !voz) { setTimeout(fim, DEMO ? Math.min(9000, 1200 + t.length * 45) : 600); return; }
    const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; u.voice = voz; u.rate = 1.08; u.onend = u.onerror = fim; TTS.speak(u); setTimeout(fim, 4000 + t.length * 110);
  });
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null, quer = false, somOk = false;
async function medidor() { if (somOk) return; somOk = true; try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }), ac = new AudioContext(), an = ac.createAnalyser(), b = new Uint8Array(512); an.fftSize = 512; ac.createMediaStreamSource(s).connect(an); setInterval(() => { if (fase !== 'ouvindo') return; an.getByteTimeDomainData(b); let q = 0; for (const v of b) { const d = (v - 128) / 128; q += d * d; } micNivel = Math.sqrt(q / b.length); }, 60); } catch (_) { somOk = false; } }
function ouvir() {
  if (!SR) { setFase('parado', 'Este navegador não entende voz. Use o Chrome ou escreva o pedido.'); return; }
  let fin = '', sil; conversaVoz = quer = true; setFase('ouvindo'); $('fala').textContent = ''; rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = rec.continuous = true; const eu = rec;
  const manda = () => { const t = fin.trim(); if (t && quer) { quer = false; try { eu.stop(); } catch (_) {} envia(t); } };
  rec.onresult = (e) => { let par = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) fin += ' ' + r[0].transcript; else par += r[0].transcript; } $('fala').textContent = (fin + ' ' + par).trim(); clearTimeout(sil); sil = setTimeout(() => { if (!fin.trim()) fin = par; manda(); }, 1700); };
  rec.onerror = (e) => { if (/not-allowed|service/.test(e.error)) { quer = conversaVoz = false; setFase('parado', 'Libere o microfone no navegador e toque na esfera.'); } };
  rec.onend = () => { clearTimeout(sil); if (quer && rec === eu) { if (fin.trim()) return manda(); setTimeout(() => { if (quer && rec === eu) try { eu.start(); } catch (_) {} }, 250); } };
  try { rec.start(); } catch (_) {} medidor();
}
function paraOuvir() { quer = false; if (rec) try { rec.stop(); } catch (_) {} }
function toque() { if (DEMO) return proximo(); if (ocupado) return; if (fase === 'falando') { const v = conversaVoz; calar(); if (!v) setFase('parado'); return; } if (fase === 'ouvindo') { conversaVoz = false; paraOuvir(); $('fala').textContent = ''; return setFase('parado'); } ouvir(); }
$('orbBt').onclick = $('mic').onclick = toque;
const rotVoz = () => { $('btVoz').textContent = vozOn ? 'Voz ligada' : 'Voz desligada'; $('btVoz').setAttribute('aria-pressed', vozOn); };
$('btVoz').onclick = () => { vozOn = !vozOn; if (!DEMO) guarda(localStorage, 'jarvis_voz', vozOn ? '1' : '0'); if (!vozOn && TTS) TTS.cancel(); rotVoz(); };

/* ---------- demonstração ---------- */
let passoDemo = 0; const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
async function roda(i) { if (ocupado || fase === 'ouvindo') return; const c = srv.comandos[i]; if (!c) return; calar(); passoDemo = i + 1; setFase('ouvindo'); const w = c.split(' '); let s = ''; for (const x of w) { s += (s ? ' ' : '') + x; $('fala').textContent = s; micNivel = .1 + Math.random() * .16; await pausa(150 + x.length * 18); } micNivel = 0; await pausa(450); await envia(c); }
const proximo = () => { if (passoDemo >= srv.comandos.length) passoDemo = 0; return roda(passoDemo); };
const REAIS = ['Bom dia. O que eu tenho hoje?', 'Resumo do CRM na semana', 'Quais são as próximas reuniões?', 'O que ainda está pendente da Demanda Start?', 'Me mostra minhas tarefas abertas'];

/* ---------- abas (celular), relógio, entrada ---------- */
function aba(v) { document.querySelectorAll('[data-aba]').forEach((e) => e.classList.toggle('vis', e.dataset.aba === v)); document.querySelector('.lado').classList.toggle('vis', v === 'nota' || v === 'tarefas'); document.querySelectorAll('#abas button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); if (v === 'mapa') arruma(); }
document.querySelectorAll('#abas button').forEach((b) => b.onclick = () => aba(b.dataset.v));
const hora = () => { $('relogio').textContent = new Date().toLocaleString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); }; hora(); setInterval(hora, 15000);
function sair(m) { calar(); paraOuvir(); conversaVoz = false; SENHA = ''; guarda(localStorage, 'jarvis_senha', null); guarda(sessionStorage, 'jarvis_senha', null); $('app').hidden = true; $('login').hidden = false; ['chat', 'nota', 'tarefas'].forEach((i) => $(i).innerHTML = ''); notas = []; msgs = []; atual = ''; $('loginErro').textContent = m || ''; $('senha').value = ''; $('senha').focus(); }
$('btSair').onclick = () => sair();
$('loginForm').onsubmit = async (e) => { e.preventDefault(); const v = $('senha').value.trim(); if (!v) return; SENHA = v; $('entrar').disabled = true; $('loginErro').textContent = ''; try { const est = await srv.estado(); guarda($('lembrar').checked ? localStorage : sessionStorage, 'jarvis_senha', v); inicia(est); } catch (x) { SENHA = ''; $('loginErro').textContent = x.status === 401 ? 'A senha não confere.' : x.message; } $('entrar').disabled = false; };
function inicia(est) {
  $('login').hidden = true; $('app').hidden = false; aba('conversa'); indexa(est); mostraTarefas(est.tarefas); rotVoz(); setFase('parado');
  $('nota').innerHTML = ''; $('nota').append(el('p', 'vazio', 'Toque em uma base do mapa para ler a nota e seguir as ligações.'));
  if (!est.ia) { $('aviso').hidden = false; $('aviso').textContent = 'Falta a chave da IA: notas, busca e tarefas funcionam; a conversa ainda não.'; }
  const at = $('atalhos'); at.innerHTML = ''; (DEMO ? srv.comandos : REAIS).forEach((c, i) => { const b = el('button'); if (DEMO) b.append(el('kbd', '', String(i + 1))); b.append(c); b.onclick = () => DEMO ? roda(i) : envia(c); at.append(b); });
}
addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || $('app').hidden) return; if (DEMO && /^[1-9]$/.test(e.key)) { e.preventDefault(); roda(+e.key - 1); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toque(); } });
(async () => {
  if (DEMO) {
    $('selo').hidden = false; $('btSair').hidden = true; document.title = 'Jarvis · exemplo'; inicia(await srv.estado()); DICAS.parado = 'Toque na esfera ou em um comando'; setFase('parado');
    if (Q.get('atalhos') === '0') $('atalhos').hidden = true;
    const c = +Q.get('cmd'); if (c) { await pausa(1500); roda(c - 1); } else if (Q.get('auto') === '1') { await pausa(2000); for (let i = 0; i < srv.comandos.length; i++) { await roda(i); await pausa(1800); } }
    return;
  }
  if (!SENHA) return sair();
  try { inicia(await srv.estado()); } catch (e) { if (e.status === 401) sair('A senha mudou. Digite de novo.'); else { const s = SENHA; sair(e.message + ' Tente entrar de novo.'); $('senha').value = s; } }
})();
})();
