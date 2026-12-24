// Showroom JOIN: lee data/<proyecto>/*.json y arma toda la página.
(async () => {
const C = window.JOIN_CONFIG || {};
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- medición opcional ----------
function track(ev, data) {
  try { window.gtag && gtag('event', ev, data || {}); window.fbq && fbq('track', ev === 'generate_lead' ? 'Lead' : 'Contact', data || {}); } catch (e) {}
}
if (C.gaId) {
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.gaId); document.head.appendChild(s);
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', C.gaId);
}
if (C.metaPixelId) {
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', C.metaPixelId); fbq('track', 'PageView');
}

// ---------- datos ----------
let PROJ, P, D, HOME = false;
try {
  PROJ = await getJSON('data/proyectos.json');
  const qp = new URLSearchParams(location.search).get('p');
  HOME = !PROJ.some(p => p.slug === qp && p.showroom);
  const slug = HOME ? (C.proyectoInicial || PROJ.find(p => p.showroom).slug) : qp;
  [P, D] = await Promise.all([getJSON(`data/${slug}/proyecto.json`), getJSON(`data/${slug}/unidades.json`)]);
} catch (e) {
  document.querySelector('main').insertAdjacentHTML('afterbegin', `<p class="band">No se pudieron cargar los datos (${esc(e.message)}). Si abriste el archivo directo, usá un servidor local: ver README.</p>`);
  return;
}
const T = D.tipologias;
const U = D.unidades.map(u => { const t = { ...T[u.tipologia], plano: u.plano || T[u.tipologia].plano }; return { ...u, t, cub: 'cubierta' in u ? u.cubierta : t.cubierta, ext: 'exterior' in u ? u.exterior : t.exterior, tot: u.total ?? (t.cubierta + t.exterior), ppm: u.precio ? Math.round(u.precio / (u.total ?? (t.cubierta + t.exterior))) : null }; });
const ST = { disponible: 'Disponible', reservada: 'Reservada', vendida: 'Vendida', 'no-disponible': 'No disponible', consultar: 'Consultar' };
const off = u => u.estado === 'vendida' || u.estado === 'no-disponible';
const SC = { disponible: 'var(--ult)', reservada: 'var(--hor)', vendida: '#2c2c2a', 'no-disponible': '#2c2c2a', consultar: '#5e5e5b' };
const PC = { disponible: 'p-d', reservada: 'p-r', vendida: 'p-v', 'no-disponible': 'p-v', consultar: 'p-r' };
const fmt = n => Number(n).toLocaleString('es-AR');
const money = n => (D.moneda || 'USD') + ' ' + Math.round(n).toLocaleString('es-AR');
const price = u => off(u) ? '–' : P.mostrarPrecios ? money(u.precio) : 'Consultar';
const byId = id => U.find(u => u.id === id);
const PISOS = [...new Set(U.map(u => u.piso))].sort((a, b) => a - b);
const waLink = txt => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(txt)}`;

// ---------- textos del proyecto ----------
$('pMarca').textContent = P.marca; if (P.marca.length > 5) $('pMarca').style.fontSize = `clamp(48px, ${Math.round(46 / P.marca.length * 10) / 10}vw, 124px)`; $('pNom').innerHTML = P.proyecto ? '<span class="de">de</span> ' + esc(P.proyecto.toLocaleUpperCase('es')) : ''; $('pNom').hidden = !P.proyecto; $('pSub').textContent = P.submarca; $('pTit').textContent = P.titular;
$('pDir').textContent = P.direccion; $('pBarrio').textContent = `${P.barrio}, ${P.ciudad}`; $('pEnt').textContent = P.entrega;
const HAY = U.some(u => u.estado === 'disponible');
document.title = 'JOIN | Showroom';
$('nDisp').textContent = HAY ? U.filter(u => u.estado === 'disponible').length + ' de ' + U.length : U.length; $('nDispL').textContent = HAY ? 'Unidades disponibles' : 'Unidades';
$('legend').innerHTML = [...new Set(U.map(u => u.estado))].map(e => `<span><i style="background:${SC[e]}${e !== 'disponible' ? ';border:1px solid #555' : ''}"></i>${ST[e]}</span>`).join('') + '<span class="mut">Esquema, no a escala.</span>';
if (!HAY) { $('fDisp').checked = false; $('fDisp').closest('label').hidden = true; }
if (P.subtitulo) $('pSubt').textContent = P.subtitulo;
if (P.imagenManifiesto) document.querySelector('.mani img').src = P.imagenManifiesto;
$('pDesc').textContent = P.descripcion; $('pConc').hidden = !(P.imagenesConceptuales || P.leyendaImagenes); $('pConc').textContent = P.imagenesConceptuales ? 'Imágenes conceptuales.' : (P.leyendaImagenes || '') + 's.';
$('pAmen').innerHTML = P.amenities.map(a => `<li>${esc(a)}</li>`).join('') + (D.cocheras && P.mostrarPrecios ? `<li>Cocheras: ${money(D.cocheras.precio)} de lista, ${money(D.cocheras.precioContado)} al contado</li>` : '');
if (P.terminaciones) $('pTerm').innerHTML = `<h3>Terminaciones</h3><ul style="margin-top:10px">${P.terminaciones.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` + (P.opcionales ? `<h3 style="margin-top:22px">Opcionales</h3><ul style="margin-top:10px">${P.opcionales.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : '');
$('pAv').innerHTML = P.avance.map(a => `<div class="${a.estado === 'hecho' ? 'done' : a.estado === 'actual' ? 'now' : ''}"><b>${esc(a.etapa)}</b>${esc(a.fecha)}</div>`).join('');
document.querySelectorAll('.bro').forEach(a => { a.hidden = !P.brochure; if (P.brochure) { a.href = P.brochure; a.setAttribute('download', P.slug + '-brochure.pdf'); a.addEventListener('click', () => track('file_download', { archivo: 'brochure' })); } });
if (P.brochure) {} else { $('pBro').removeAttribute('href'); $('pBro').setAttribute('aria-disabled', 'true'); $('pBro').style.opacity = .45; $('pBro').title = 'Brochure pendiente'; }
$('dataNote').textContent = D._nota || '';
$('cWa').textContent = '+' + C.whatsapp.replace(/^54(9)(11)(\d{4})(\d{4})$/, '54 $1 $2 $3 $4'); $('cWa').href = waLink('Hola, quiero información sobre ' + P.nombre + '.');
$('cEm').textContent = C.email; $('cEm').href = 'mailto:' + C.email;
$('cWa').addEventListener('click', () => track('contact', { canal: 'whatsapp' }));

const fin = p => /finaliz|entregad/i.test(p.entrega);
$('projs').innerHTML = PROJ.map(p => `<button class="proj${p.slug === P.slug && !HOME ? ' on' : ''}" data-slug="${esc(p.slug)}">${p.imagen ? `<img src="${esc(p.imagen)}" alt="" loading="lazy">` : ''}<small class="pm">PATIO</small><b>${esc(p.nombre)}</b><span>${esc(p.barrio)}</span><span class="mut">${esc(p.direccion)}</span>${p.estado ? `<span class="mut">${esc(p.estado)} · ${p.unidades} unidades</span>` : ''}<span class="st">${p.slug === P.slug && !HOME ? 'Estás en este showroom' : p.showroom ? 'Ver showroom' : fin(p) ? 'Ver fotos y ubicación' : 'Ver proyecto · showroom próximamente'}<br>${esc(p.entrega)}</span></button>`).join('');
const dP = $('dP');
function openProj(p) {
  const addr = `${p.direccion}, ${p.cp ? p.cp + ' ' : ''}${p.barrio === 'CABA' ? 'Cdad. Autónoma de Buenos Aires' : p.barrio + ', Buenos Aires'}, Argentina`;
  const fotos = (p.fotos || []).map(f => /\.(mp4|webm)$/i.test(f) ? `<figure class="ph vid"><video src="${esc(f)}" poster="${esc(f.replace(/\.\w+$/, '.jpg'))}" autoplay muted loop playsinline controls preload="metadata"></video><figcaption class="tag">Video</figcaption></figure>` : `<figure class="ph"><img src="${esc(f)}" alt="${esc(p.nombre)}"><figcaption class="tag">${esc(p.tipoImagen === 'Foto' ? 'Foto' : 'Imagen ilustrativa')}</figcaption></figure>`).join('');
  dP.innerHTML = `<div class="dpw"><div class="hd"><div><p class="pm" style="margin:0 0 4px">PATIO · BY JOIN</p><h2>${esc(p.nombre)}</h2><p class="mut" style="margin:6px 0 0">${esc(p.direccion)} · ${esc(p.barrio)}</p></div><button class="x" data-close aria-label="Cerrar">×</button></div>
  <ul class="facts"><li><b>${esc(p.entrega)}</b><span>${fin(p) ? 'Obra terminada' : 'Entrega estimada'}</span></li>${p.unidades ? `<li><b>${p.unidades}</b><span>Unidades</span></li>` : ''}${p.niveles ? `<li><b>${p.niveles}</b><span>Niveles</span></li>` : ''}</ul>
  <div class="gal" tabindex="0" aria-label="Fotos">${fotos}${(p.fotos || []).length < 2 ? `<div class="ph more">Más fotos próximamente</div>` : ''}</div>
  <div class="dmap"><iframe title="Mapa de ${esc(addr)}" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(addr)}&z=16&output=embed"></iframe></div>
  <div class="btns"><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}">Abrir en Google Maps</a><a class="btn pri" target="_blank" rel="noopener" href="${waLink('Hola, quiero información sobre ' + p.nombre + ' (' + p.direccion + ').')}">Consultar por WhatsApp</a></div></div>`;
  dP.showModal(); track('view_project', { proyecto: p.slug });
}
dP.addEventListener('click', e => { if (e.target === dP || e.target.closest('[data-close]')) dP.close(); });
$('projs').addEventListener('click', e => { const b = e.target.closest('.proj'); if (!b) return; if (b.dataset.slug === P.slug && !HOME) location.hash = 'elegir'; else if (PROJ.find(p => p.slug === b.dataset.slug)?.showroom) location.href = '?p=' + encodeURIComponent(b.dataset.slug); else openProj(PROJ.find(p => p.slug === b.dataset.slug)); });

// ---------- visor con transiciones en video ----------
// Imagen fija del edificio en la portada y galería de todo el ancho debajo de los proyectos.
const V = P.vistas, img = $('vImg');
$('vTag').hidden = true;
const fach = V.find(v => /fachada/i.test(v.id + ' ' + v.titulo)) || V[0];
img.src = P.imagenPortada || fach.imagen; img.style.objectPosition = P.portadaFoco || ''; img.alt = P.nombre + ' · ' + fach.titulo;
if (P.experiencia && !HOME) document.querySelector('#inicio .btns').insertAdjacentHTML('afterbegin', `<a class="btn pri" href="visor.html?p=${encodeURIComponent(P.slug)}">Entrar al showroom 3D</a>`);
if (HOME) {
  // Pantalla de inicio: sin proyecto elegido.
  const H = C.inicio || {};
  img.src = H.imagen || 'assets/img/inicio.jpg'; img.alt = 'PATIO by JOIN';
  $('pNom').hidden = true; $('pTit').textContent = H.titular || 'El futuro es urbano.';
  const F = H.datos || [['Elegí dónde', 'CABA'], ['Elegí cuándo', 'Entrega'], ['+ de 100', 'Unidades disponibles']];
  [['pDir', 'pBarrio'], ['pEnt', null], ['nDisp', 'nDispL']].forEach(([a, b], i) => { $(a).textContent = F[i][0]; (b ? $(b) : $(a).nextElementSibling).textContent = F[i][1]; });
  document.querySelector('#inicio .btns').innerHTML = '<a class="btn pri" href="#proyectos">Ver proyectos</a>';
}
const gT = $('gTrack');
gT.innerHTML = V.map((v, i) => `<figure data-i="${i}"><img src="${esc(v.imagen)}" alt="${esc(v.titulo)}" loading="${i < 2 ? 'eager' : 'lazy'}"><figcaption>${esc(v.titulo)}</figcaption></figure>`).join('');
const gStep = d => { const f = gT.querySelector('figure'); gT.scrollBy({ left: d * (f ? f.offsetWidth + 12 : 600), behavior: reduce ? 'auto' : 'smooth' }); };
$('gPrev').addEventListener('click', () => gStep(-1));
$('gNext').addEventListener('click', () => gStep(1));
gT.addEventListener('keydown', e => { if (e.key === 'ArrowRight') gStep(1); if (e.key === 'ArrowLeft') gStep(-1); });
const gUpd = () => { const f = gT.querySelector('figure'); const i = f ? Math.round(gT.scrollLeft / (f.offsetWidth + 12)) : 0; $('gCount').textContent = `${Math.min(i + 1, V.length)} / ${V.length} · ${P.leyendaImagenes || 'Imágenes ilustrativas'}`; };
gT.addEventListener('scroll', gUpd, { passive: true }); gUpd();
gT.addEventListener('click', e => { const f = e.target.closest('figure'); if (f) openPic(+f.dataset.i); });
function openPic(i) {
  i = (i + V.length) % V.length;
  d360.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px"><b>${esc(V[i].titulo)}</b><span><button class="x" data-pic="${i - 1}" aria-label="Anterior">←</button> <button class="x" data-pic="${i + 1}" aria-label="Siguiente">→</button> <button class="x" data-close aria-label="Cerrar">×</button></span></div><img src="${esc(V[i].imagen)}" alt="${esc(V[i].titulo)}" style="display:block;width:100%;max-height:80vh;object-fit:contain;background:#151515">`;
  if (!d360.open) d360.showModal();
}
$('d360').addEventListener('click', e => { const b = e.target.closest('[data-pic]'); if (b) openPic(+b.dataset.pic); });

// ---------- planos en grande ----------
function openImg(src, title) {
  d360.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px"><b>${esc(title)}</b><button class="x" data-close aria-label="Cerrar">×</button></div><div style="overflow:auto;background:#fff"><img src="${esc(src)}" alt="${esc(title)}" style="width:100%;min-width:640px"></div><p class="note" style="padding:8px 14px;margin:0">Planos orientativos, sujetos a modificaciones.</p>`;
  d360.showModal();
}

// ---------- recorrido 360 (Kuula u otro embed) ----------
const d360 = $('d360');
function open360(url, title) {
  d360.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px"><b>${esc(title)}</b><button class="x" data-close aria-label="Cerrar">×</button></div><iframe class="frame360" src="${esc(url)}" allow="xr-spatial-tracking; gyroscope; accelerometer; fullscreen" allowfullscreen></iframe>`;
  d360.showModal(); track('view_360', { titulo: title });
}
d360.addEventListener('click', e => { if (e.target === d360 || e.target.closest('[data-close]')) { d360.close(); d360.innerHTML = ''; } });
if (P.tour360) { $('b360').hidden = false; $('b360').addEventListener('click', () => open360(P.tour360, 'Recorrido 360° · ' + P.nombre)); }

// ---------- plano de unidad ----------
function unitPlan(t, big) {
  if (t.plano) return `<img src="${esc(t.plano)}" alt="Planta ${esc(t.nombre)}" style="width:100%;height:${big ? 'auto' : '120px'};object-fit:contain;background:#fff">`;
  const R = t.ambientesPlano, minY = Math.min(0, ...R.map(r => r[2])), H = t.largo - minY, pad = big ? .6 : .4;
  return `<svg viewBox="${-pad} ${minY - pad} ${t.ancho + pad * 2} ${H + pad * 2}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Planta ${esc(t.nombre)}">` +
    R.map(([n, x, y, w, h]) => { const out = y < 0; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${out ? 'none' : 'var(--bg)'}" stroke="var(--ink)" stroke-width="${out ? .04 : .1}" ${out ? 'stroke-dasharray=".2 .15"' : ''}/>` +
      (big || (w > 2.5 && h > 2.5) ? `<text x="${x + w / 2}" y="${y + h / 2}" font-size="${big ? Math.min(.42, w / 9) : .5}" text-anchor="middle" dominant-baseline="middle" fill="var(--ink)">${esc(n)}${big && !out ? `<tspan x="${x + w / 2}" dy="1.25em" font-size=".8em" fill="var(--mut)">${(w * h).toFixed(1)} m²</tspan>` : ''}</text>` : ''); }).join('') + `</svg>`;
}

// ---------- corte del edificio ----------
const K = P.corte, FH = Math.min(64, 520 / (K.pisos + 1)), G = 590;
const side = u => u.lado ? (u.lado === 'frente' ? 'f' : 'c') : K.frente.includes(u.letra) ? 'f' : 'c';
let floor = PISOS[Math.min(2, PISOS.length - 1)], selU = null, keyU = null;
// Corte esquemático: bloque de departamentos al frente (frente + contrafrente)
// y jardín con piscina y quincho al fondo del lote.
const BX0 = 60, BX1 = K.jardin ? 540 : 940, BMID = K.jardin ? 300 : 560, TOP = Math.max(...PISOS);
function drawBld() {
  let s = `<rect x="0" y="${G}" width="1000" height="50" fill="#2a2a28"/><text x="60" y="${G + 32}" fill="var(--hor)" font-size="16">${esc(P.direccion.split(' ')[0])} · frente</text><text x="940" y="${G + 32}" text-anchor="end" fill="var(--hor)" font-size="16">Fondo del lote</text>`;
  if (K.jardin) {
  // jardín, piscina y quincho
  s += `<rect x="${BX1}" y="${G - 14}" width="${940 - BX1}" height="14" fill="#2f4a2b"/><rect x="${BX1 + 40}" y="${G - 12}" width="200" height="12" fill="#2f6fa8"/><text x="${BX1 + 140}" y="${G - 24}" text-anchor="middle" fill="var(--hor)" font-size="15">Jardín · piscina</text>`;
  s += `<rect x="820" y="${G - FH}" width="120" height="${FH}" fill="#222220" stroke="#3a3a38"/><text x="880" y="${G - FH / 2 + 5}" text-anchor="middle" fill="var(--hor)" font-size="15">Quincho</text>`;
  [[BX1 + 300, 2.3, 34], [BX1 + 330, 2.0, 26], [BX1 + 20, 2.6, 30]].forEach(([x, k, r], i) => s += `<rect x="${x - 4}" y="${G - FH * k}" width="8" height="${FH * k}" fill="#5b4a3a"/><circle cx="${x}" cy="${G - FH * k}" r="${r}" fill="${['#3f6b3a', '#4d7c44', '#355d31'][i]}"/>`);
  }
  // planta baja
  if (!PISOS.includes(0)) s += `<rect x="${BX0}" y="${G - FH}" width="${BX1 - BX0}" height="${FH}" fill="#222220" stroke="#3a3a38"/><text x="${(BX0 + BX1) / 2}" y="${G - FH / 2 + 5}" text-anchor="middle" fill="var(--hor)" font-size="15">${esc(K.plantaBaja[0])}</text>`;
  for (const f of PISOS) {
    const y = G - FH * (f + 1), fl = U.filter(u => u.piso === f);
    for (const sd of ['f', 'c']) {
      const g = fl.filter(u => side(u) === sd), x0 = sd === 'f' ? BX0 : BMID, span = (sd === 'f' ? BMID - BX0 : BX1 - BMID), full = (sd === 'f' ? K.frente : K.contrafrente).length;
      const w = span / full;
      g.forEach((u, i) => {
        const part = g.length < full, ww = part ? (f === TOP ? span * .72 : span / g.length) : w, xx = x0 + i * (part ? ww : w);
        s += `<g class="u${f === floor ? '' : ' dim'}" tabindex="0" role="button" data-id="${esc(u.id)}" aria-label="Unidad ${esc(u.id)}, ${ST[u.estado]}"><rect x="${xx + 3}" y="${y + 3}" width="${ww - 6}" height="${FH - 6}" fill="${SC[u.estado]}"/><text x="${xx + 12}" y="${y + FH / 2 + 7}" fill="${u.estado === 'reservada' ? '#151515' : '#EAE8E1'}" font-size="19" font-weight="800">${esc(u.id)}</text></g>`;
        if (g.length < full && f === TOP) s += `<text x="${xx + ww + 4}" y="${y + FH / 2 + 5}" fill="var(--hor)" font-size="12">terraza</text>`;
      });
    }
  }
  s += `<rect x="${BX0}" y="${G - FH * (K.pisos + 1) - 22}" width="${BX1 - BX0}" height="20" fill="#222220"/><text x="${(BX0 + BX1) / 2}" y="${G - FH * (K.pisos + 1) - 7}" text-anchor="middle" fill="var(--hor)" font-size="13">${esc(K.azotea || '')}</text>`;
  [...new Set([0, ...PISOS])].forEach(f => s += `<g class="fl" data-f="${f}"><text x="44" y="${G - FH * (f + 1) + FH / 2 + 6}" text-anchor="end" fill="${f === floor ? '#EAE8E1' : 'var(--hor)'}" font-size="16" font-weight="${f === floor ? 800 : 400}">${f === 0 ? 'PB' : f}</text></g>`);
  $('bld').innerHTML = s;
}

// ---------- planta del piso ----------
function drawFloor() {
  $('floors').innerHTML = PISOS.map(f => `<button data-f="${f}" class="${f === floor ? 'on' : ''}" aria-pressed="${f === floor}">${f === 0 ? 'PB' : f}</button>`).join('');
  $('ftitle').textContent = floor === 0 ? 'Planta baja' : 'Piso ' + floor;
  const fl = U.filter(u => u.piso === floor);
  const KP = P.plantaClave, kg = KP && KP.grupos[KP.pisos[floor]];
  const ax = fl.filter(u => u.axo);
  if (ax.length) {
    const ku = ax.find(u => u.id === keyU) || ax.find(u => u.id === selU) || ax.find(u => !off(u)) || ax[0]; keyU = ku.id;
    const W = 547, H = 415, cw = W / ax.length;
    let s = `<rect width="${W}" height="${H}" fill="#fff"/><g class="u ax" tabindex="0" role="button" data-id="${esc(ku.id)}" aria-label="Ver unidad ${esc(ku.id)}"><image href="${esc(ku.axo)}" width="${W}" height="${H}"/></g>`;
    ax.forEach((u, i) => { const on = u.id === ku.id; s += `<g class="kc${on ? ' on' : ''}${off(u) ? ' off' : ''}" tabindex="0" role="button" data-k="${esc(u.id)}" aria-label="Mostrar ${esc(u.id)} en la planta" aria-pressed="${on}"><rect x="${i * cw + 2}" y="${H + 4}" width="${cw - 4}" height="36" rx="3" fill="${on ? '#EAE8E1' : off(u) ? '#2a2a28' : SC[u.estado]}"/><text x="${i * cw + cw / 2}" y="${H + 28}" text-anchor="middle" font-size="16" font-weight="800" fill="${on ? '#151515' : off(u) ? '#A6A6A3' : '#fff'}">${esc(u.id)}</text></g>`; });
    const pl = $('plan'); pl.setAttribute('viewBox', `0 0 ${W} ${H + 44}`); pl.innerHTML = s; pl.classList.add('key', 'axo');
  } else if (kg) {
    $('plan').classList.remove('axo');
    const fs = Math.round(kg.w / 34);
    let s = `<rect width="${kg.w}" height="${kg.h}" fill="#fff"/><image href="${esc(kg.img)}" width="${kg.w}" height="${kg.h}"/>`;
    fl.forEach(u => { const a = kg.u[u.letra]; if (!a) return; const on = u.id === selU, sold = off(u);
      s += `<g class="u k${on ? ' sel' : ''}${sold ? ' off' : ''}" tabindex="0" role="button" data-id="${esc(u.id)}" aria-label="Unidad ${esc(u.id)}${on ? ' (elegida)' : ''}"><path d="${a.d}" fill="${sold ? '#6e6e6b' : SC[u.estado]}"/><text x="${a.cx}" y="${a.cy + fs / 3}" text-anchor="middle" font-size="${fs}" font-weight="800">${esc(u.id)}</text></g>`; });
    const pl = $('plan'); pl.setAttribute('viewBox', `0 0 ${kg.w} ${kg.h}`); pl.innerHTML = s; pl.classList.add('key');
  } else {
  $('plan').setAttribute('viewBox', '0 0 680 220'); $('plan').classList.remove('key', 'axo');
  let s = `<text x="10" y="214" fill="var(--hor)" font-size="13">← Calle</text><rect x="200" y="20" width="44" height="180" fill="#2a2a28"/><text x="222" y="114" fill="var(--hor)" font-size="12" text-anchor="middle" transform="rotate(-90 222 110)">Escalera · ascensor</text>`;
  s += `${K.jardin ? '<rect x="440" y="20" width="230" height="180" fill="#1d2a1b"/><rect x="470" y="70" width="140" height="56" fill="#2f6fa8"/><rect x="620" y="40" width="44" height="140" fill="#2a2a28"/>' : '<rect x="440" y="20" width="230" height="180" fill="#222220"/>'}<text x="540" y="160" text-anchor="middle" fill="var(--hor)" font-size="13">${esc(K.fondoPlanta || '')}</text>`;
  for (const sd of ['f', 'c']) {
    const g = fl.filter(u => side(u) === sd), x = sd === 'f' ? 20 : 244, w = sd === 'f' ? 180 : 196;
    const tot = g.reduce((a, u) => a + u.tot, 0); let y = 20;
    g.forEach(u => { const h = 180 * u.tot / tot; s += `<g class="u" tabindex="0" role="button" data-id="${esc(u.id)}" aria-label="Unidad ${esc(u.id)}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${SC[u.estado]}" stroke="#151515" stroke-width="2"/><text x="${x + 12}" y="${y + 28}" font-size="22" font-weight="800" fill="${u.estado === 'reservada' ? '#151515' : '#EAE8E1'}">${esc(u.id)}</text><text x="${x + 12}" y="${y + 48}" font-size="13" fill="${u.estado === 'reservada' ? '#151515' : '#EAE8E1'}">${esc(u.t.nombre)}</text></g>`; y += h; });
  }
  $('plan').innerHTML = s;
  }
  const pl = P.plantas?.[floor]; $('fPlano').hidden = !pl; $('fPlano').dataset.src = pl || '';
  $('flist').innerHTML = fl.map(u => `<li data-id="${esc(u.id)}" tabindex="0"><b>${esc(u.id)}</b><span>${esc(u.t.nombre)} · ${fmt(u.tot)} m² · ${esc(u.t.orientacion)}</span><span><i class="dot" style="background:${SC[u.estado]}"></i>${ST[u.estado]}</span></li>`).join('');
}
function setFloor(f) { if (PISOS.includes(f)) { floor = f; drawBld(); drawFloor(); } }

// ---------- buscador ----------
let amb = 0, cmp = [];
try { cmp = JSON.parse(localStorage.getItem('join-cmp-' + P.slug) || '[]').filter(byId); } catch (e) {}
const saveCmp = () => { try { localStorage.setItem('join-cmp-' + P.slug, JSON.stringify(cmp)); } catch (e) {} };
function card(u) {
  const on = cmp.includes(u.id);
  return `<article class="card${off(u) ? ' sold' : ''}"><div class="top"><span class="id">${esc(u.id)}</span><span class="pill ${PC[u.estado]}">${ST[u.estado]}</span></div>${unitPlan(u.t, false)}
  <div><b>${esc(u.t.nombre)}</b><div class="mut" style="font-size:15px">${u.piso === 0 ? 'Planta baja' : 'Piso ' + u.piso} · ${esc(u.t.orientacion)}</div></div>
  <div class="row"><span>Superficie total</span><b>${fmt(u.tot)} m²</b></div><div class="row"><span>Precio</span><span>${price(u)}</span></div>
  <div class="acts"><button class="pri" data-open="${esc(u.id)}">Ver unidad</button><button class="${on ? 'on' : ''}" data-cmp="${esc(u.id)}" aria-pressed="${on}">${on ? 'Comparando' : 'Comparar'}</button></div></article>`;
}
function drawGrid() {
  const or = $('fOr').value, disp = $('fDisp').checked, so = $('fSort').value;
  const L = U.filter(u => (!amb || u.t.ambientes === amb) && (!or || u.t.orientacion === or) && (!disp || u.estado === 'disponible'));
  L.sort(so === 'm' ? (a, b) => b.tot - a.tot : so === '$' ? (a, b) => (a.precio ?? 1e12) - (b.precio ?? 1e12) : (a, b) => a.piso - b.piso || a.letra.localeCompare(b.letra));
  $('fCount').textContent = L.length + (L.length === 1 ? ' unidad' : ' unidades');
  $('grid').innerHTML = L.length ? L.map(card).join('') : '<div class="empty">No hay unidades con esos filtros. Probá destildar “Solo disponibles”.</div>';
}

// ---------- comparador ----------
function drawCmp() {
  const L = cmp.map(byId);
  $('cmpHint').textContent = L.length ? `${L.length} de 3 unidades.` : 'Sumá hasta 3 unidades con “Comparar”.';
  if (!L.length) { $('cmp').innerHTML = '<div class="empty">Todavía no elegiste unidades para comparar.</div>'; return; }
  const mx = k => Math.max(1, ...L.map(u => u[k] || 0));
  const bars = (t, k, f) => `<h3>${t}</h3>` + L.map(u => `<div class="bar"><b>${esc(u.id)}</b><div><i style="width:${(u[k] || 0) / mx(k) * 100}%"></i></div><span>${u[k] ? f(u) : '–'}</span></div>`).join('');
  $('cmp').innerHTML = `<div class="cmp">${L.map(u => `<div class="card"><div class="top"><span class="id">${esc(u.id)}</span><button class="x" data-cmp="${esc(u.id)}" aria-label="Quitar ${esc(u.id)}">×</button></div>${unitPlan(u.t, false)}<b>${esc(u.t.nombre)}</b><div class="row"><span>Piso</span><b>${u.piso}</b></div><div class="row"><span>Orientación</span><b>${esc(u.t.orientacion)}</b></div><div class="row"><span>Cubierta</span><b>${u.cub != null ? fmt(u.cub) + ' m²' : '–'}</b></div><div class="row"><span>${esc(u.t.exteriorTipo)}</span><b>${u.ext != null ? fmt(u.ext) + ' m²' : '–'}</b></div><div class="row"><span>Estado</span><b>${ST[u.estado]}</b></div></div>`).join('')}</div>
  <div class="bars">${bars('Superficie total', 'tot', u => fmt(u.tot) + ' m²')}${P.mostrarPrecios ? bars('Precio', 'precio', u => money(u.precio)) + bars('Precio por m² total', 'ppm', u => money(u.ppm)) : ''}</div>`;
}
function toggleCmp(id) {
  if (cmp.includes(id)) cmp = cmp.filter(x => x !== id); else { if (cmp.length >= 3) cmp.shift(); cmp.push(id); }
  saveCmp(); drawGrid(); drawCmp(); if (dlg.open) openUnit(id);
}

// ---------- ficha de unidad + simulador ----------
const dlg = $('dlg');
function simHTML(u) {
  const p = P.pagos; if (!p || !p.mostrar || !P.mostrarPrecios || off(u) || !u.precio) return '';
  if (u.financiacion) return `<div class="sim" id="sim"><b>Formas de pago</b><table class="spec" style="margin-top:8px"><tr><td>Contado${p.descuentoContado ? ' (' + p.descuentoContado + '% off)' : ''}</td><td>${money(u.precioContado)}</td></tr>${u.financiacion.map(o => `<tr><td>Anticipo ${money(o.anticipo)} + ${o.cuotas} cuotas</td><td>${money(o.cuota)} / mes</td></tr>`).join('')}</table><p class="note" style="margin:8px 0 0">${esc(p.nota || '')}</p></div>`;
  if (u.soloContado) return `<div class="sim" id="sim"><b>Forma de pago</b><p style="margin:8px 0 0">Esta unidad se vende solo al contado: <b>${money(u.precioContado || u.precio)}</b>${u.precioContado && p.descuentoContado ? ' (' + p.descuentoContado + '% off sobre lista)' : ''}.</p></div>`;
  const opts = [1, 6, 12, 18, 24, 36, 48, 60].filter(n => n <= p.cuotasMaximas);
  return `<div class="sim" id="sim"><b>Simulá tu plan de pago</b>
  <label for="sAnt">Anticipo: <span id="sAntV">${p.anticipoMinimo}%</span><input type="range" id="sAnt" min="${p.anticipoMinimo}" max="90" step="5" value="${p.anticipoMinimo}"></label>
  <label for="sCuo">Cuotas<select id="sCuo">${opts.map(n => `<option ${n === p.cuotasMaximas ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <div class="out"><div><b id="oAnt"></b><span>Anticipo</span></div><div><b id="oSal"></b><span>Saldo</span></div><div><b id="oCuo"></b><span>Cuota mensual</span></div></div>
  ${u.precioContado ? `<p style="margin:0">Pagando al contado: <b>${money(u.precioContado)}</b>${p.descuentoContado ? ` (${p.descuentoContado}% off)` : ''}.</p>` : ''}
  <p class="note" style="margin:0">${esc(p.nota)}</p></div>`;
}
function calcSim(u) {
  if (!$('sAnt')) return;
  const a = +$('sAnt').value, n = +$('sCuo').value, ant = u.precio * a / 100, sal = u.precio - ant;
  $('sAntV').textContent = a + '%'; $('oAnt').textContent = money(ant); $('oSal').textContent = money(sal); $('oCuo').textContent = money(sal / n);
}
function openUnit(id) {
  const u = byId(id); if (!u) return;
  selU = keyU = u.id; if (u.piso !== floor && PISOS.includes(u.piso)) setFloor(u.piso); else drawFloor();
  const i = U.indexOf(u), on = cmp.includes(id), prev = U[(i - 1 + U.length) % U.length], next = U[(i + 1) % U.length];
  dlg.innerHTML = `<div class="dl"><div class="pl">${unitPlan(u.t, true)}</div><div class="tx">
  <div class="hd"><div><span class="id" id="dId">${esc(u.id)}</span><div style="margin-top:8px"><span class="pill ${PC[u.estado]}">${ST[u.estado]}</span></div></div><button class="x" data-close aria-label="Cerrar">×</button></div>
  <h3>${esc(u.t.nombre)} · ${u.piso === 0 ? 'Planta baja' : 'Piso ' + u.piso}</h3>
  <table class="spec"><tr><td>Orientación</td><td>${esc(u.t.orientacion)}</td></tr>${u.cub != null && u.cub !== u.tot ? `<tr><td>Superficie cubierta</td><td>${fmt(u.cub)} m²</td></tr>` : ''}${u.ext != null ? `<tr><td>${esc(u.t.exteriorTipo)}</td><td>${fmt(u.ext)} m²</td></tr>` : ''}<tr><td>Superficie total</td><td>${fmt(u.tot)} m²</td></tr><tr><td>Precio de lista</td><td>${off(u) ? 'No disponible' : price(u)}</td></tr>${!off(u) && u.precioContado && P.mostrarPrecios ? `<tr><td>Contado${P.pagos?.descuentoContado ? ' (' + P.pagos.descuentoContado + '% off)' : ''}</td><td>${money(u.precioContado)}</td></tr>` : ''}</table>
  ${u.t.caracteristicas ? `<p style="margin:0">${u.t.caracteristicas.map(esc).join(' · ')}</p>` : ''}${u.t.nota ? `<p class="note" style="margin:0">${esc(u.t.nota)}</p>` : ''}
  ${simHTML(u)}
  <div class="btns"><a class="btn pri" id="dWa" target="_blank" rel="noopener" href="${waLink(`Hola, quiero consultar por la unidad ${u.id} de ${P.nombre}.`)}">Consultar por WhatsApp</a><button class="btn" data-cmp="${esc(u.id)}">${on ? 'Quitar de comparar' : 'Comparar'}</button>${u.ficha ? `<a class="btn" href="${esc(u.ficha)}" download="Gascon847-ficha-${esc(u.id)}.jpg">Descargar ficha</a>` : ''}${u.tour360 ? `<button class="btn" id="d360b">Recorrido 360°</button>` : ''}</div>
  <div class="nav2"><button data-open="${esc(prev.id)}">← ${esc(prev.id)}</button><button data-open="${esc(next.id)}">${esc(next.id)} →</button></div>
  </div></div>`;
  if (!dlg.open) dlg.showModal();
  calcSim(u);
  $('sim') && $('sim').addEventListener('input', () => calcSim(u));
  $('dWa').addEventListener('click', () => track('contact', { canal: 'whatsapp', unidad: u.id }));
  $('d360b') && $('d360b').addEventListener('click', () => open360(u.tour360, 'Unidad ' + u.id));
  if (location.hash !== '#u-' + id) history.replaceState(null, '', '#u-' + id);
  track('view_item', { unidad: u.id });
}
dlg.addEventListener('close', () => { if (location.hash.startsWith('#u-')) history.replaceState(null, '', '#elegir'); });
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });

// ---------- eventos ----------
document.addEventListener('click', e => {
  const c = e.target.closest('[data-cmp]'); if (c) { toggleCmp(c.dataset.cmp); return; }
  const kc = e.target.closest('#plan .kc'); if (kc) { keyU = kc.dataset.k; drawFloor(); return; }
  const o = e.target.closest('[data-open],#bld .u,#plan .u,#flist li'); if (o) { openUnit(o.dataset.open || o.dataset.id); return; }
  const f = e.target.closest('#floors button,#bld .fl'); if (f) setFloor(+f.dataset.f);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('#plan .kc')) { e.preventDefault(); keyU = e.target.dataset.k; drawFloor(); $('plan').querySelector(`[data-k="${keyU}"]`)?.focus(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('#bld .u,#plan .u,#flist li')) { e.preventDefault(); openUnit(e.target.dataset.id); }
  if (dlg.open && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.matches('input,select')) { const b = dlg.querySelectorAll('.nav2 button')[e.key === 'ArrowRight' ? 1 : 0]; b && openUnit(b.dataset.open); }
});
$('flist').addEventListener('mouseover', e => { const li = e.target.closest('li'); if (li && li.dataset.id !== keyU && byId(li.dataset.id)?.axo) { keyU = li.dataset.id; drawFloor(); } });
$('bld').addEventListener('mouseover', e => { const g = e.target.closest('.u'); if (g) { const f = byId(g.dataset.id).piso; if (f !== floor) setFloor(f); } });
$('fAmb').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; amb = +b.dataset.v; [...e.currentTarget.children].forEach(x => x.classList.toggle('on', x === b)); drawGrid(); });
$('fPlano').addEventListener('click', e => openImg(e.currentTarget.dataset.src, floor === 0 ? 'Plano · planta baja' : `Plano · piso ${floor}`));
if (P.plantas?.azotea) { $('pbPlano').hidden = false; $('pbPlano').textContent = 'Azotea'; $('pbPlano').addEventListener('click', () => openImg(P.plantas.azotea, 'Plano · azotea')); }
else if (P.plantas?.['0'] && !PISOS.includes(0)) { $('pbPlano').hidden = false; $('pbPlano').addEventListener('click', () => openImg(P.plantas['0'], 'Plano · planta baja')); }
['fOr', 'fSort', 'fDisp'].forEach(id => $(id).addEventListener('change', drawGrid));

// ---------- mapa ----------
const addr = `${P.direccion}, ${P.barrio}, ${P.ciudad}, Argentina`;
$('mTit').textContent = P.barrio + '.'; $('mDir').textContent = addr;
$('mOpen').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr);
$('mNote').hidden = !P.ubicacion?.aproximada;
const MAP_STYLE = [{ elementType: 'geometry', stylers: [{ color: '#EAE8E1' }] }, { elementType: 'labels.text.fill', stylers: [{ color: '#151515' }] }, { elementType: 'labels.text.stroke', stylers: [{ color: '#EAE8E1' }] }, { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] }, { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#d6d4cc' }] }, { featureType: 'water', stylers: [{ color: '#A6A6A3' }] }, { featureType: 'poi', elementType: 'labels.icon', stylers: [{ saturation: -100 }] }, { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#cfd6c4' }] }, { featureType: 'transit', elementType: 'labels.icon', stylers: [{ saturation: -100 }] }];
if (C.mapsKey && P.ubicacion?.lat) {
  window.__joinMap = () => {
    const pos = { lat: P.ubicacion.lat, lng: P.ubicacion.lng };
    const map = new google.maps.Map($('map'), { center: pos, zoom: 16, styles: MAP_STYLE, disableDefaultUI: true, zoomControl: true, streetViewControl: true });
    new google.maps.Marker({ position: pos, map, title: P.nombre, icon: { path: 'M0 -24H12V-17A7 7 0 0 1 5 -10H0ZM-12 -12H0V-5A7 7 0 0 1 -7 2H-12Z', fillColor: '#2849E8', fillOpacity: 1, strokeWeight: 0, scale: 1.4 } });
    $('mSV').hidden = false;
    $('mSV').addEventListener('click', () => { const sv = map.getStreetView(); sv.setPosition(pos); sv.setVisible(true); track('view_streetview'); });
  };
  window.gm_authFailure = () => { $('mSV').hidden = true; $('map').innerHTML = `<iframe title="Mapa de ${esc(addr)}" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(addr)}&z=16&output=embed"></iframe>`; };
  const s = document.createElement('script'); s.async = true; s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(C.mapsKey)}&callback=__joinMap`; document.head.appendChild(s);
} else {
  $('map').innerHTML = `<iframe title="Mapa de ${esc(addr)}" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(addr)}&z=16&output=embed"></iframe>`;
}

// ---------- formulario ----------
$('cUnit').insertAdjacentHTML('beforeend', U.filter(u => !off(u)).map(u => `<option value="${esc(u.id)}">${esc(u.id)} · ${esc(u.t.nombre)}</option>`).join(''));
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)); f.proyecto = P.nombre; f.origen = location.href;
  const msg = $('fmsg');
  if (C.formEndpoint) {
    msg.textContent = 'Enviando…';
    try {
      const r = await fetch(C.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(f) });
      if (!r.ok) throw new Error(r.status);
      msg.textContent = 'Gracias. Te vamos a contactar a la brevedad.'; e.target.reset(); track('generate_lead', { unidad: f.unidad });
    } catch (err) { msg.textContent = 'No pudimos enviar la consulta. Escribinos por WhatsApp.'; }
  } else {
    const txt = `Hola, soy ${f.nombre} (${f.email}${f.telefono ? ', ' + f.telefono : ''}). Consulta por ${P.nombre}${f.unidad ? ', unidad ' + f.unidad : ''}. ${f.mensaje || ''}`;
    window.open(waLink(txt), '_blank', 'noopener'); msg.textContent = 'Abrimos WhatsApp con tu consulta.'; track('generate_lead', { unidad: f.unidad, canal: 'whatsapp' });
  }
});

// ---------- arranque ----------
drawBld(); drawFloor(); drawGrid(); drawCmp();
const fromHash = () => { const pm = location.hash.match(/^#proyecto-(.+)$/); if (pm) { const pr = PROJ.find(p => p.slug === pm[1] && p.slug !== P.slug); if (pr) openProj(pr); return; } const m = location.hash.match(/^#u-(.+)$/); if (m && byId(decodeURIComponent(m[1]))) { const u = byId(decodeURIComponent(m[1])); setFloor(u.piso); openUnit(u.id); } };
addEventListener('hashchange', fromHash); fromHash();
})();
