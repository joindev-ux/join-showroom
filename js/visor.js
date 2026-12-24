// Visor inmersivo: vistas exteriores encadenadas, vuelo a cenital, plantas por piso y ficha de unidad.
// Lee data/<proyecto>/proyecto.json (bloque "experiencia") y unidades.json. Sin material de video,
// las transiciones se resuelven con fundidos sobre las imágenes fijas.
(async () => {
const C = window.JOIN_CONFIG || {};
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

const slug = new URLSearchParams(location.search).get('p') || C.proyectoInicial || 'gascon';
let P, D;
try { [P, D] = await Promise.all([getJSON(`data/${slug}/proyecto.json`), getJSON(`data/${slug}/unidades.json`)]); }
catch (e) { document.body.insertAdjacentHTML('beforeend', `<p style="position:fixed;inset:auto 16px 16px;z-index:99">No se pudieron cargar los datos (${esc(e.message)}).</p>`); return; }

const X = P.experiencia || {};
const T = D.tipologias;
const U = D.unidades.map(u => ({ ...u, t: T[u.tipologia] || {} }));
const PISOS = [...new Set([...U.map(u => u.piso), ...Object.keys(P.experiencia?.pisos || {}).map(Number), ...Object.keys(P.plantas || {}).map(Number)])].sort((a, b) => b - a);
const ST = { disponible: 'Disponible', reservada: 'Reservada', vendida: 'Vendida', 'no-disponible': 'No disponible', consultar: 'Consultar' };
const SC = { disponible: '#2849E8', reservada: '#A6A6A3', vendida: '#4a4a48', 'no-disponible': '#4a4a48', consultar: '#7a7a76' };
const off = u => u.estado === 'vendida' || u.estado === 'no-disponible';
const fmt = n => n == null ? '–' : Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 });
const money = n => (D.moneda || 'USD') + ' ' + Math.round(n).toLocaleString('es-AR');
const waLink = txt => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(txt)}`;
const pisoTxt = f => f === 0 ? 'PB' : String(f);

const VISTAS = X.vistas?.length ? X.vistas : (P.vistas || []).slice(0, 3).map((v, i) => ({ ...v, id: v.id || 'v' + (i + 1) }));
const TRANS = X.transiciones || {};
const CEN = X.cenital || {};
let cur = 0, floor = null, selU = null, mode = 'vistas';

// ---------- textos ----------
const nom = (P.proyecto || P.nombre || '').toLocaleUpperCase('es');
$('tMarca').textContent = P.marca || 'PATIO';
$('tNom').textContent = nom ? 'de ' + nom : '';
$('iNom').innerHTML = nom ? `<span class="de">de</span> ${esc(nom)}` : '';
$('iImg').src = X.intro?.imagen || P.imagenPortada || VISTAS[0]?.imagen || '';
if (X.provisorio) { $('draft').hidden = false; $('draft').textContent = X.notaProvisoria || 'Borrador: imágenes y plantas provisorias hasta tener el material final.'; }
const setWa = txt => { $('wa').href = waLink(txt || `Hola, quiero información sobre ${P.nombre} (${P.direccion}).`); };
setWa();

// ---------- precarga ----------
VISTAS.forEach(v => { const i = new Image(); i.src = v.imagen; });

// ---------- vistas ----------
const still = $('still'), still2 = $('still2'), clip = $('clip');
function showVista(i) { cur = i; still.src = VISTAS[i].imagen; still.alt = VISTAS[i].titulo || ''; $('vName').textContent = `${VISTAS[i].titulo || ''} · ${i + 1} / ${VISTAS.length}`; }
function playClip(src) {
  return new Promise(res => {
    if (!src || reduce) return res(false);
    let done = false; const end = ok => { if (done) return; done = true; clip.onended = clip.onerror = null; res(ok); };
    clip.src = src; clip.currentTime = 0;
    clip.onerror = () => end(false);
    clip.onended = () => end(true);
    clip.play().then(() => clip.classList.add('on')).catch(() => end(false));
  });
}
async function fadeTo(src) {
  if (reduce) { still.src = src; return; }
  still2.src = src; await still2.decode().catch(() => {});
  still.classList.add('kb'); still2.classList.add('in');
  await wait(950);
  still.src = src; await still.decode().catch(() => {});
  still.classList.remove('kb'); still2.classList.remove('in');
}
let busy = false;
const setBusy = b => { busy = b; document.body.classList.toggle('busy', b); };
async function go(to) {
  if (busy || mode !== 'vistas' || VISTAS.length < 2) return;
  to = (to + VISTAS.length) % VISTAS.length; if (to === cur) return;
  setBusy(true);
  const key = VISTAS[cur].id + '>' + VISTAS[to].id;
  const played = await playClip(TRANS[key]);
  if (played) { still.src = VISTAS[to].imagen; await still.decode().catch(() => {}); clip.classList.remove('on'); }
  else await fadeTo(VISTAS[to].imagen);
  showVista(to); setBusy(false);
}
$('bPrev').onclick = () => go(cur - 1);
$('bNext').onclick = () => go(cur + 1);
if (VISTAS.length < 2) { $('bPrev').hidden = $('bNext').hidden = true; }

// ---------- pisos ----------
function planoDe(f) {
  const xp = X.pisos?.[f]; if (xp) return xp;
  const K = P.plantaClave, g = K && K.grupos[K.pisos[f]]; if (g) return g;
  const img = P.plantas?.[f]; return img ? { img, w: 0, h: 0, u: {} } : null;
}
async function drawPlano() {
  const pl = planoDe(floor), svg = $('planoSvg');
  addEventListener('resize', onRes);
  $('fList').innerHTML = PISOS.map(f => `<button data-f="${f}" class="${f === floor ? 'on' : ''}" aria-pressed="${f === floor}">${pisoTxt(f)}</button>`).join('');
  if (!pl) { svg.innerHTML = ''; return; }
  let { w, h } = pl;
  if (!w) { const im = new Image(); im.src = pl.img; await im.decode().catch(() => {}); w = im.naturalWidth || 1000; h = im.naturalHeight || 600; }
  // En pantallas verticales una planta apaisada se gira 90° para aprovechar el alto; los textos quedan derechos.
  const rot = w > h * 1.4 && innerHeight > innerWidth;
  const P2 = (x, y) => rot ? [h - y, x] : [x, y];
  const fs = Math.max(12, Math.round(Math.max(w, h) / 32)), r = Math.max(6, Math.round(Math.max(w, h) / 90));
  let s = `<g${rot ? ` transform="translate(${h} 0) rotate(90)"` : ''}><image href="${esc(pl.img)}" width="${w}" height="${h}"/>`, lbl = '';
  U.filter(u => u.piso === floor).forEach(u => {
    const a = pl.u?.[u.letra]; if (!a) return;
    const col = SC[u.estado] || '#777', on = u.id === selU, [x, y] = P2(a.cx, a.cy);
    s += `<g class="u${on ? ' sel' : ''}" tabindex="0" role="button" data-id="${esc(u.id)}" aria-label="Unidad ${esc(u.id)}, ${ST[u.estado] || ''}"><path d="${a.d}" fill="${col}"/></g>`;
    lbl += `<g class="u${on ? ' sel' : ''}" data-id="${esc(u.id)}" aria-hidden="true"><circle class="dot" cx="${x}" cy="${y - fs * .7}" r="${r}" fill="${col}"/><text class="lb" x="${x}" y="${y + fs * .55}" text-anchor="middle" font-size="${fs}">${esc(u.id)}</text></g>`;
  });
  svg.setAttribute('viewBox', rot ? `0 0 ${h} ${w}` : `0 0 ${w} ${h}`); svg.innerHTML = s + '</g>' + lbl;
}
let rT; function onRes() { removeEventListener('resize', onRes); clearTimeout(rT); rT = setTimeout(() => mode === 'pisos' && drawPlano(), 150); }
function legend() {
  $('legend').innerHTML = [...new Set(U.map(u => u.estado))].map(e => `<span><i style="background:${SC[e]}"></i>${ST[e]}</span>`).join('');
}
async function toFloors() {
  if (busy || mode !== 'vistas') return;
  setBusy(true);
  if (floor == null) floor = X.pisoInicial ?? PISOS.find(f => planoDe(f)?.u && Object.keys(planoDe(f).u).length) ?? PISOS[0];
  const played = await playClip(CEN.vuelos?.[VISTAS[cur].id]);
  if (CEN.imagen) still.src = CEN.imagen;
  await drawPlano();
  mode = 'pisos'; document.body.classList.add('floor');
  $('plano').hidden = false; $('plano').classList.remove('fly'); if (!played) { void $('plano').offsetWidth; $('plano').classList.add('fly'); }
  if (!CEN.imagen) still.style.visibility = 'hidden';
  clip.classList.remove('on');
  ['bPrev', 'bNext', 'bPisos', 'vName'].forEach(i => $(i).hidden = true);
  $('floors').hidden = $('legend').hidden = false; $('bBack').hidden = false;
  setBusy(false);
}
function toVistas() {
  closePanel(); mode = 'vistas'; document.body.classList.remove('floor');
  $('plano').hidden = true; still.style.visibility = ''; showVista(cur);
  ['bPisos', 'vName'].forEach(i => $(i).hidden = false);
  if (VISTAS.length > 1) $('bPrev').hidden = $('bNext').hidden = false;
  $('floors').hidden = $('legend').hidden = true; $('bBack').hidden = true;
}
$('bPisos').onclick = toFloors;
$('bBack').onclick = toVistas;
$('floors').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; floor = +b.dataset.f; selU = null; closePanel(); drawPlano(); };

// ---------- unidad ----------
const render = u => X.renders?.[u.tipologia] || X.renderUnidad || P.imagenManifiesto || VISTAS[0]?.imagen;
const tour = u => u.tour360 || X.tours?.[u.tipologia] || '';
function openUnit(id) {
  const u = U.find(x => x.id === id); if (!u) return;
  selU = id; if (u.piso !== floor) floor = u.piso; drawPlano();
  const t = u.t, ext = u.exterior ?? t.exterior, cub = u.cubierta ?? t.cubierta, tot = u.total ?? ((cub || 0) + (ext || 0));
  $('uTit').textContent = 'Unidad ' + u.id;
  $('uSt').textContent = ST[u.estado] || ''; $('uSt').className = 'st' + (off(u) ? ' off' : '');
  const precio = P.mostrarPrecios && !off(u) && u.precio ? `<div class="box"><h4>Precio</h4><div class="row"><span>Lista</span><b>${money(u.precio)}</b></div>${u.precioContado ? `<div class="row"><span>Contado</span><b>${money(u.precioContado)}</b></div>` : ''}</div>` : '';
  $('uBody').innerHTML = `<img class="hero" src="${esc(render(u))}" alt="Imagen ilustrativa de ${esc(t.nombre || '')}">
  <div class="acts"><button class="btn" data-v="plano">Planos y 360°</button><a class="btn pri" target="_blank" rel="noopener" href="${waLink(`Hola, quiero información sobre la unidad ${u.id} de ${P.nombre} (${P.direccion}).`)}">Consultar</a></div>
  <div class="box"><div class="row"><span>Tipología</span><b>${esc(t.nombre || u.tipologia)}</b></div><div class="row"><span>Orientación</span><b>${esc(u.orientacion || t.orientacion || '–')}</b></div><div class="row"><span>Piso</span><b>${u.piso === 0 ? 'Planta baja' : u.piso}</b></div></div>
  ${t.caracteristicas ? `<div class="box"><h4>Ambientes</h4>${t.caracteristicas.map(c => `<div class="row"><span>${esc(c)}</span></div>`).join('')}</div>` : ''}
  <div class="box"><h4>Superficies</h4><div class="row"><span>Total</span><b>${fmt(tot)} m²</b></div><div class="row"><span>Cubierta</span><b>${fmt(cub)} m²</b></div>${ext ? `<div class="row"><span>${esc(t.exteriorTipo || 'Exterior')}</span><b>${fmt(ext)} m²</b></div>` : ''}</div>
  ${precio}
  <p class="prov"><a href="./?p=${encodeURIComponent(slug)}#u-${encodeURIComponent(u.id)}">Ver formas de pago y simulador</a></p>
  ${X.provisorio ? '<p class="prov">Imagen ilustrativa provisoria.</p>' : ''}`;
  $('panel').hidden = false; document.body.classList.add('panel');
  setWa(`Hola, quiero información sobre la unidad ${u.id} de ${P.nombre} (${P.direccion}).`);
}
function closePanel() { $('panel').hidden = true; document.body.classList.remove('panel'); selU = null; setWa(); if (mode === 'pisos') drawPlano(); }
$('uX').onclick = closePanel;
$('planoSvg').addEventListener('click', e => { const g = e.target.closest('.u'); if (g) openUnit(g.dataset.id); });
$('planoSvg').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.u')) { e.preventDefault(); openUnit(e.target.dataset.id); } });

// ---------- visor de planos, 360 y galería ----------
let vTab = null;
function openViewer(u) {
  const tabs = [['360', '360°', tour(u)], ['plano', 'Plano 2D', u.plano], ['ficha', 'Ficha', u.ficha], ['render', 'Imagen', render(u)]].filter(t => t[0] === '360' || t[2]);
  $('vTabs').innerHTML = tabs.map(t => `<button data-t="${t[0]}">${t[1]}</button>`).join('');
  const show = k => { vTab = k; const t = tabs.find(x => x[0] === k); $('vTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === k));
    const b = $('vBody'); b.className = 'vbd';
    b.innerHTML = k === '360' ? (t[2] ? `<iframe src="${esc(t[2])}" allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer" allowfullscreen title="Recorrido 360° de la unidad ${esc(u.id)}"></iframe>` : `<p class="empty">El recorrido 360° de esta tipología todavía no está cargado.</p>`)
      : `<img src="${esc(t[2])}" alt="${esc(t[1])} de la unidad ${esc(u.id)}">${k === 'ficha' ? '' : ''}`; };
  $('vTabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) show(b.dataset.t); };
  show(tour(u) ? '360' : 'plano');
  $('viewer').hidden = false; $('vX').focus();
}
$('uBody').addEventListener('click', e => { if (e.target.closest('[data-v]')) openViewer(U.find(x => x.id === selU)); });
$('vX').onclick = () => { $('viewer').hidden = true; $('vBody').innerHTML = ''; };
$('bGal').onclick = () => {
  const imgs = [...new Set([...(X.galeria || []), ...(P.vistas || []).map(v => v.imagen)])];
  $('vTabs').innerHTML = '<b>Galería</b>'; const b = $('vBody'); b.className = 'vbd gal';
  b.innerHTML = imgs.map(s => `<img src="${esc(s)}" alt="" loading="lazy">`).join('');
  b.onclick = e => { const i = e.target.closest('img'); if (i && b.classList.contains('gal')) { b.className = 'vbd'; b.innerHTML = `<img src="${esc(i.getAttribute('src'))}" alt="">`; b.onclick = () => $('bGal').onclick(); } };
  $('viewer').hidden = false;
};
$('bFull').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); };

// ---------- intro ----------
async function start() {
  $('intro').hidden = true;
  const v = X.intro?.video;
  if (v && !reduce) {
    $('introv').hidden = false; const iv = $('iVid'); iv.src = v;
    await new Promise(r => { iv.onended = r; iv.onerror = r; $('bSkip').onclick = r; iv.play().catch(r); });
    iv.pause(); $('introv').hidden = true;
  }
}
$('bEnter').onclick = start;
showVista(0); legend();
if (location.hash === '#pisos') { $('intro').hidden = true; toFloors(); }

// ---------- teclado ----------
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('viewer').hidden) $('vX').onclick(); else if (!$('panel').hidden) closePanel(); else if (mode === 'pisos') toVistas(); }
  if (!$('intro').hidden || !$('viewer').hidden) return;
  if (mode === 'vistas' && e.key === 'ArrowRight') go(cur + 1);
  if (mode === 'vistas' && e.key === 'ArrowLeft') go(cur - 1);
  if (mode === 'pisos' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { const i = PISOS.indexOf(floor) + (e.key === 'ArrowUp' ? -1 : 1); if (PISOS[i] != null) { floor = PISOS[i]; selU = null; closePanel(); drawPlano(); } }
});
})();
