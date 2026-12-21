/* =====================================================================
   Porteros Sub-23 — quinto módulo: base de datos de porteros jóvenes.
   Ficha con datos, club y contrato, foto, valoración por apartados
   (radar), estado de seguimiento, informes de visionado y archivos.
   Ranking con filtros por edad, estado y categoría; PDF de ficha y de
   ranking; hoja en el Excel; copia en la carpeta de seguridad.
   ===================================================================== */
window.SCT = (function () {
'use strict';

var A = window.APP;
var esc = A.esc, $ = A.$, $$ = A.$$, CFG = A.CFG;

var ESTADOS = ['Seguimiento', 'Interesa', 'Prioritario', 'Descartado', 'Fichado'];
var COLOR_ESTADO = { 'Seguimiento': '#9DB0C4', 'Interesa': '#8AC3EE', 'Prioritario': '#2ED47A', 'Descartado': '#E4002B', 'Fichado': '#FFB020' };
var CATEGORIAS = ['Primera División', 'Segunda División', 'Primera RFEF', 'Segunda RFEF', 'Tercera RFEF', 'División de Honor Juvenil', 'Liga F', 'Extranjero', 'Otra'];
var PIES = ['Derecho', 'Izquierdo', 'Ambidiestro'];
var APARTADOS = CFG.APARTADOS_PORTERO || ['Juego aéreo', 'Juego de pies', 'Blocaje', '1x1', 'Reflejos', 'Posicionamiento', 'Saques / distribución', 'Personalidad', 'Físico'];
var ABREV = { 'Juego aéreo': 'J. aéreo', 'Juego de pies': 'J. pies', 'Posicionamiento': 'Posic.', 'Saques / distribución': 'Distrib.', 'Personalidad': 'Person.' };
var EDADES = [[0, 'Todas las edades'], [23, 'Sub-23'], [21, 'Sub-21'], [19, 'Sub-19']];
var MAX_ADJUNTO_MB = 600;

var D = { porteros: [], filtro: { estado: '', categoria: '', edad: 23, buscar: '', orden: 'nota', destacados: false, vista: (function () { try { return localStorage.getItem('sct-vista') === 'filas' ? 'filas' : 'tarjetas'; } catch (e) { return 'tarjetas'; } })() }, borrador: null, volverA: '#/sct', pendientes: [] };

function cargar() { return A.almacen.todosDe('scouting').then(function (r) { D.porteros = r || []; }); }

/* ------------------------------ Cálculo ------------------------------ */

function edad(p, ref) {
  if (!p.nacimiento) return null;
  var n = new Date(p.nacimiento + 'T12:00:00'), r = ref ? new Date(ref + 'T12:00:00') : new Date();
  var e = r.getFullYear() - n.getFullYear();
  if (r.getMonth() < n.getMonth() || (r.getMonth() === n.getMonth() && r.getDate() < n.getDate())) e--;
  return e;
}
function etiquetaEdad(p) {
  var e = edad(p); if (e == null) return '';
  return e < 19 ? 'Sub-19' : e < 21 ? 'Sub-21' : e < 23 ? 'Sub-23' : '+23';
}
function nota(p) {
  var v = p.valoracion || {}, s = 0, n = 0;
  APARTADOS.forEach(function (k) { var x = parseFloat(v[k]); if (isFinite(x) && x > 0) { s += x; n++; } });
  return n ? Math.round(s / n * 10) / 10 : null;
}
function notaVisionados(p) {
  var vs = (p.visionados || []).filter(function (v) { return isFinite(parseFloat(v.nota)); });
  if (!vs.length) return null;
  return Math.round(vs.reduce(function (t, v) { return t + parseFloat(v.nota); }, 0) / vs.length * 10) / 10;
}
function fortalezas(p, n) {
  var v = p.valoracion || {};
  return APARTADOS.filter(function (k) { return isFinite(parseFloat(v[k])); }).sort(function (a, b) { return parseFloat(v[b]) - parseFloat(v[a]); }).slice(0, n || 3);
}
function debilidades(p, n) { return fortalezas(p, APARTADOS.length).slice().reverse().slice(0, n || 3); }

function filtrados() {
  var f = D.filtro, q = A.norm(f.buscar || '');
  return D.porteros.filter(function (p) {
    if (f.estado && p.estado !== f.estado) return false;
    if (f.destacados && !p.destacado) return false;
    if (f.categoria && p.categoria !== f.categoria) return false;
    if (f.edad) { var e = edad(p); if (e == null || e >= f.edad) return false; }
    if (q && A.norm([p.nombre, p.club, p.nacionalidad, p.agente, p.observaciones].join(' ')).indexOf(q) < 0) return false;
    return true;
  }).sort(function (a, b) {
    if (f.orden === 'nombre') return (a.nombre || '').localeCompare(b.nombre || '');
    if (f.orden === 'edad') return (a.nacimiento || '9999').localeCompare(b.nacimiento || '9999') * -1;
    if (f.orden === 'club') return (a.club || '').localeCompare(b.club || '');
    return (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0) || (nota(b) || 0) - (nota(a) || 0) || (a.nombre || '').localeCompare(b.nombre || '');
  });
}

/* ------------------------------ Gráfico radar ------------------------------ */

function svgRadar(valores, opts) {
  opts = opts || {};
  var n = APARTADOS.length, R = 92, cx = 190, cy = 140, W = 380, H = 290;
  var ang = function (i) { return -Math.PI / 2 + i * 2 * Math.PI / n; };
  var pt = function (i, r) { return [cx + Math.cos(ang(i)) * r, cy + Math.sin(ang(i)) * r]; };
  var rejilla = [2, 4, 6, 8, 10].map(function (v) {
    return '<polygon class="rad-rej" points="' + APARTADOS.map(function (_, i) { return pt(i, R * v / 10).join(','); }).join(' ') + '"/>';
  }).join('');
  var ejes = APARTADOS.map(function (k, i) {
    var p = pt(i, R), e = pt(i, R + 14), a = ang(i), sn = Math.sin(a);
    var anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
    var corto = k === 'Saques / distribución' ? 'Distribución' : k.length > 16 ? k.replace(' / ', '/').slice(0, 16) : k;
    return '<line class="rad-eje" x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '"/>' +
      '<text class="rad-et" x="' + e[0] + '" y="' + (e[1] + (sn > 0.5 ? 9 : sn < -0.5 ? 0 : 4)) + '" text-anchor="' + anchor + '">' + esc(corto) + '</text>';
  }).join('');
  var poli = function (vals, clase) {
    var pts = APARTADOS.map(function (k, i) { var v = parseFloat(vals[k]); return pt(i, isFinite(v) ? R * Math.max(0, Math.min(10, v)) / 10 : 0).join(','); });
    return '<polygon class="' + clase + '" points="' + pts.join(' ') + '"/>' +
      APARTADOS.map(function (k, i) { var v = parseFloat(vals[k]); if (!isFinite(v)) return ''; var q = pt(i, R * v / 10); return '<circle class="' + clase + '-p" cx="' + q[0] + '" cy="' + q[1] + '" r="3"><title>' + esc(k) + ': ' + v + '</title></circle>'; }).join('');
  };
  return '<svg class="radar" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.titulo || 'Valoración') + '">' + rejilla + ejes +
    (opts.comparar ? poli(opts.comparar, 'rad-cmp') : '') + poli(valores || {}, 'rad-val') + '</svg>';
}

/* ------------------------------ Componentes ------------------------------ */

function fotoHtml(p, clase) {
  if (p.foto) return '<span class="img-wrap"><img class="avatar ' + (clase || '') + '" src="' + p.foto + '" alt="' + esc(p.nombre || '') + '"></span>';
  return '<span class="img-wrap"><span class="avatar avatar-sil ' + (clase || '') + '" title="' + esc(p.nombre || '') + '"></span></span>';
}

function estrellaHtml(p, clase) {
  return '<button type="button" class="estrella' + (p.destacado ? ' on' : '') + (clase ? ' ' + clase : '') + '" data-estrella="' + esc(p.id) + '" title="' + (p.destacado ? 'Quitar estrella' : 'Destacar con estrella') + '" aria-label="Destacar">' + (p.destacado ? '★' : '☆') + '</button>';
}
function alternarEstrella(id) {
  var p = D.porteros.filter(function (x) { return x.id === id; })[0]; if (!p) return Promise.resolve();
  p.destacado = !p.destacado;
  return A.almacen.guardarEn('scouting', p).then(function () { A.respaldar(p, null); A.pintar(); });
}
function clickEstrella(e) {
  var b = e.target.closest('[data-estrella]');
  if (!b) return false;
  e.preventDefault(); e.stopPropagation(); alternarEstrella(b.getAttribute('data-estrella')); return true;
}

function badgeEstado(p) {
  return p.estado ? '<span class="badge sct-estado" style="border-color:' + COLOR_ESTADO[p.estado] + ';color:' + COLOR_ESTADO[p.estado] + '">' + esc(p.estado) + '</span>' : '';
}

function tarjeta(p) {
  var e = edad(p), nt = nota(p);
  return '<a class="jugador-card sct-card' + (p.destacado ? ' destacado' : '') + '" href="#/sct-ficha/' + encodeURIComponent(p.id) + '">' + estrellaHtml(p, 'estrella-card') + fotoHtml(p) +
    '<div class="jug-nombre">' + esc(p.nombre || 'Sin nombre') + '</div>' +
    '<div class="jug-sub">' + (e != null ? e + ' años · ' + esc(etiquetaEdad(p)) : 'Edad sin datos') + (p.club ? ' · ' + esc(p.club) : '') + '</div>' +
    '<div class="jug-stats"><strong class="sct-nota">' + (nt != null ? nt : '—') + '</strong> ' + badgeEstado(p) + '</div></a>';
}

function filtrosHtml() {
  var f = D.filtro;
  var cats = []; D.porteros.forEach(function (p) { if (p.categoria && cats.indexOf(p.categoria) < 0) cats.push(p.categoria); });
  return '<div class="filtros">' +
    '<label class="campo"><span>Buscar</span><input type="search" name="f-buscar" value="' + esc(f.buscar) + '" placeholder="Nombre, club, agente…"></label>' +
    A.campoSelect('f-estado', 'Estado', ESTADOS, f.estado, 'Todos los estados') +
    (cats.length > 1 ? A.campoSelect('f-categoria', 'Categoría', cats.sort(), f.categoria, 'Todas') : '') +
    A.campoSelect('f-orden', 'Ordenar por', ['nota', 'edad', 'nombre', 'club'], f.orden) + '</div>' +
    '<div class="chips chips-ultimas">' + EDADES.map(function (u) { return '<button type="button" class="chip' + (String(f.edad) === String(u[0]) ? ' sel' : '') + '" data-edad="' + u[0] + '">' + u[1] + '</button>'; }).join('') +
      '<button type="button" class="chip chip-estrella' + (f.destacados ? ' sel' : '') + '" data-dest="1">★ Destacados</button>' +
      '<span class="vista-toggle" role="group" aria-label="Modo de vista">' +
        '<button type="button" class="chip' + (f.vista !== 'filas' ? ' sel' : '') + '" data-vista="tarjetas" title="Ver en tarjetas">▦ Tarjetas</button>' +
        '<button type="button" class="chip' + (f.vista === 'filas' ? ' sel' : '') + '" data-vista="filas" title="Ver en filas">☰ Filas</button></span></div>';
}

function montarFiltros(app) {
  $$('select[name^="f-"]', app).forEach(function (s) { s.addEventListener('change', function () { D.filtro[s.name.replace('f-', '')] = s.value; A.pintar(); }); });
  var b = $('input[name="f-buscar"]', app);
  if (b) b.addEventListener('input', function () { D.filtro.buscar = b.value; var g = $('#sct-grid', app); if (g) g.innerHTML = gridHtml(); });
}
function clickFiltros(e) {
  var u = e.target.closest('[data-edad]');
  if (u) { D.filtro.edad = parseInt(u.getAttribute('data-edad'), 10) || 0; A.pintar(); return true; }
  if (e.target.closest('[data-dest]')) { D.filtro.destacados = !D.filtro.destacados; A.pintar(); return true; }
  var v = e.target.closest('[data-vista]');
  if (v) { D.filtro.vista = v.getAttribute('data-vista'); try { localStorage.setItem('sct-vista', D.filtro.vista); } catch (err) {} A.pintar(); return true; }
  var fila = e.target.closest('tr[data-href]');
  if (fila && !e.target.closest('a,button')) { D.volverA = '#/sct'; location.hash = fila.getAttribute('data-href'); return true; }
  return clickEstrella(e);
}
function fila(p) {
  var e = edad(p), nt = nota(p), nv = notaVisionados(p);
  return '<tr data-href="#/sct-ficha/' + encodeURIComponent(p.id) + '" class="' + (p.destacado ? 'destacado' : '') + '">' +
    '<td class="col-est">' + estrellaHtml(p, 'estrella-fila') + '</td>' +
    '<td class="col-foto">' + fotoHtml(p, 'avatar-mini') + '</td>' +
    '<td class="col-nombre"><a href="#/sct-ficha/' + encodeURIComponent(p.id) + '"><strong>' + esc(p.nombre || 'Sin nombre') + '</strong></a>' + (p.nombreCompleto && p.nombreCompleto !== p.nombre ? '<div class="nota">' + esc(p.nombreCompleto) + '</div>' : '') + '</td>' +
    '<td class="num">' + (e != null ? e : '—') + '</td>' +
    '<td>' + (e != null ? esc(etiquetaEdad(p)) : '—') + '</td>' +
    '<td>' + esc(A.fechaCorta(p.nacimiento) || '—') + '</td>' +
    '<td>' + esc(p.club || '—') + '</td>' +
    '<td>' + esc(p.categoria || '—') + '</td>' +
    '<td>' + esc(p.nacionalidad || '—') + '</td>' +
    '<td class="num">' + (p.altura ? esc(p.altura) : '—') + '</td>' +
    '<td>' + esc(p.pie || '—') + '</td>' +
    '<td>' + esc(p.contrato || '—') + '</td>' +
    '<td>' + badgeEstado(p) + '</td>' +
    '<td class="num"><strong class="sct-nota">' + (nt != null ? nt : '—') + '</strong></td>' +
    '<td class="num">' + (nv != null ? nv + ' (' + (p.visionados || []).length + ')' : (p.visionados || []).length || '—') + '</td></tr>';
}
function tablaHtml(ps) {
  return '<div class="tabla-env"><table class="tabla compacta sct-tabla"><thead><tr><th></th><th></th><th>Portero</th><th class="num">Edad</th><th>Cat. edad</th><th>Nacimiento</th><th>Club</th><th>Categoría</th><th>Nac.</th><th class="num">Altura</th><th>Pie</th><th>Contrato</th><th>Estado</th><th class="num">Nota</th><th class="num">Visionados</th></tr></thead><tbody>' +
    ps.map(fila).join('') + '</tbody></table></div>';
}
function gridHtml() {
  var ps = filtrados();
  if (!ps.length) return '<p class="vacio">Ningún portero con ese filtro.</p>';
  return D.filtro.vista === 'filas' ? tablaHtml(ps) : ps.map(tarjeta).join('');
}

/* ------------------------------ Vista: lista ------------------------------ */

function vistaLista(app) {
  app.onclick = function (e) {
    if (clickFiltros(e)) return;
    if (e.target.closest('#btn-importar-base')) { e.preventDefault(); importarBase(); return; }
    if (e.target.closest('a[href^="#/sct-ficha/"]')) D.volverA = '#/sct';
  };
  var c = function (est) { return D.porteros.filter(function (p) { return p.estado === est; }).length; };
  var dest = D.porteros.filter(function (p) { return p.destacado; }).length;
  var sub23 = D.porteros.filter(function (p) { var e = edad(p); return e != null && e < 23; }).length;
  app.innerHTML = '<div class="vista"><div class="vista-cab"><h1>Porteros Sub-23</h1><div class="cab-acciones">' + (D.porteros.length ? '<a class="btn" href="#/sct-informe">Ranking</a>' : '') + '<button type="button" class="btn" id="btn-importar-base" title="Añade los porteros sub-23 de Primera, Segunda, Primera, Segunda y Tercera RFEF (datos de LaLiga y Wikipedia; hace falta conexión)">Cargar base</button><a class="btn primary" href="#/sct-nuevo">+ Nuevo portero</a></div></div>' +
    (!D.porteros.length ? '<div class="vacio"><h2>Sin porteros todavía</h2><p>Crea la ficha de cada portero joven que sigas: datos, club, contrato, valoración por apartados y tus informes de cada partido que le veas.</p><p><a class="btn primary grande" href="#/sct-nuevo">+ Crear la primera ficha</a></p><p class="nota">O empieza con la base de <strong>porteros sub-23 de Primera, Segunda y las tres categorías RFEF</strong> (LaLiga: nacimiento, altura, nacionalidad, club y foto oficial; Wikipedia para RFEF: nacimiento, nacionalidad, club, grupo, procedencia y contrato). Luego añades valoración, visionados y los de otras categorías. Hace falta conexión.</p><p><button type="button" class="btn grande" id="btn-importar-base">Cargar base de porteros</button></p></div>' :
      '<div class="kpis">' + A.kpi(D.porteros.length, 'Porteros') + A.kpi(sub23, 'Sub-23') + A.kpi(dest, 'Destacados', '★') + A.kpi(c('Prioritario'), 'Prioritarios') + '</div>' +
      filtrosHtml() + '<div class="' + (D.filtro.vista === 'filas' ? 'sct-filas' : 'jugadores-grid') + '" id="sct-grid">' + gridHtml() + '</div>') + '</div>';
  montarFiltros(app);
}

/* ------------------------------ Vista: formulario ------------------------------ */

function borradorNuevo() {
  return { id: A.idNuevo(), creado: Date.now(), nombre: '', nacimiento: '', nacionalidad: 'España', club: '', categoria: '', altura: '', pie: '', contrato: '', agente: '',
           estado: 'Seguimiento', destacado: false, foto: '', lugar: '', peso: '', dorsal: '', fuente: '', fuenteUrl: '', valoracion: {}, fortalezas: '', debilidades: '', observaciones: '', enlaces: '', visionados: [], adjuntos: [] };
}

function filaValoracion(k, v) {
  var val = isFinite(parseFloat(v)) ? parseFloat(v) : '';
  return '<div class="sct-val"><span class="sct-val-et">' + esc(k) + '</span>' +
    '<input type="range" min="0" max="10" step="0.5" name="val-' + esc(k) + '" value="' + (val === '' ? 0 : val) + '" data-apartado="' + esc(k) + '">' +
    '<output class="sct-val-n" data-out="' + esc(k) + '">' + (val === '' ? '—' : val) + '</output></div>';
}

function vistaFormulario(app, id) {
  var p;
  if (id) { p = D.porteros.filter(function (x) { return x.id === id; })[0]; if (!p) { A.navegar('#/sct'); return; } p = JSON.parse(JSON.stringify(p)); }
  else p = borradorNuevo();
  p.valoracion = p.valoracion || {}; p.visionados = p.visionados || []; p.adjuntos = p.adjuntos || [];
  D.borrador = p; D.pendientes = [];
  var volver = id ? '#/sct-ficha/' + encodeURIComponent(id) : '#/sct';

  app.innerHTML =
  '<form class="vista formulario" id="form-sct" autocomplete="off">' +
    '<div class="vista-cab"><h1>' + (id ? 'Editar ficha' : 'Nuevo portero') + '</h1><a class="btn" href="' + esc(volver) + '">' + (id ? '← Volver' : 'Cancelar') + '</a></div>' +
    '<section class="bloque"><h2>1 · Datos</h2>' +
      '<div class="sct-foto-fila"><div id="sct-foto">' + fotoHtml(p, 'grande') + '</div>' +
        '<div><label class="btn archivo">Foto…<input type="file" accept="image/*" id="in-foto" hidden></label>' + (p.foto ? ' <button type="button" class="btn" id="btn-quitar-foto">Quitar foto</button>' : '') + '</div></div>' +
      '<div class="rejilla">' +
      A.campoTexto('nombre', 'Nombre', p.nombre, { placeholder: 'Nombre y apellidos' }) +
      A.campoTexto('nacimiento', 'Fecha de nacimiento', p.nacimiento, { tipo: 'date' }) +
      A.campoTexto('nacionalidad', 'Nacionalidad', p.nacionalidad) +
      A.campoTexto('lugar', 'Lugar de nacimiento', p.lugar || '') +
      A.campoTexto('club', 'Club', p.club, { lista: (CFG.RIVALES || []).concat(CFG.EQUIPOS || []) }) +
      A.campoSelect('categoria', 'Categoría', CATEGORIAS, p.categoria, 'Elige') +
      A.campoTexto('altura', 'Altura (cm)', p.altura, { tipo: 'number', min: 150, max: 220, inputmode: 'numeric' }) +
      A.campoTexto('peso', 'Peso (kg)', p.peso || '', { tipo: 'number', min: 50, max: 120, inputmode: 'numeric' }) +
      A.campoTexto('dorsal', 'Dorsal', p.dorsal || '', { tipo: 'number', min: 1, max: 99, inputmode: 'numeric' }) +
      A.campoTexto('contrato', 'Contrato hasta', p.contrato, { placeholder: '2028' }) +
      A.campoTexto('agente', 'Agente / representante', p.agente) + '</div>' +
      '<div class="rejilla-chips"><div><span class="et">Pie</span>' + A.chips('pie', PIES, p.pie) + '</div>' +
        '<div><span class="et">Estado</span>' + A.chips('estado', ESTADOS, p.estado) + '</div>' +
        '<div><span class="et">Estrella</span><div class="chips"><button type="button" class="chip chip-estrella' + (p.destacado ? ' sel' : '') + '" id="chip-destacado">' + (p.destacado ? '★ Destacado' : '☆ Destacar') + '</button></div></div></div></section>' +
    '<section class="bloque"><h2>2 · Valoración</h2><p class="nota">De 0 a 10 por apartado. 0 = sin valorar. La nota global es la media de los apartados valorados.</p>' +
      '<div class="sct-vals">' + APARTADOS.map(function (k) { return filaValoracion(k, p.valoracion[k]); }).join('') + '</div>' +
      '<div class="rejilla">' +
      '<label class="campo"><span>Fortalezas</span><textarea name="fortalezas" rows="2">' + esc(p.fortalezas || '') + '</textarea></label>' +
      '<label class="campo"><span>A mejorar</span><textarea name="debilidades" rows="2">' + esc(p.debilidades || '') + '</textarea></label></div>' +
      '<label class="campo"><span>Observaciones</span><textarea name="observaciones" rows="3" placeholder="Perfil, contexto, situación contractual, quién lo ha visto…">' + esc(p.observaciones || '') + '</textarea></label>' +
      '<label class="campo"><span>Enlaces (vídeo, Transfermarkt, Wyscout…)</span><textarea name="enlaces" rows="2" placeholder="Un enlace por línea">' + esc(p.enlaces || '') + '</textarea></label></section>' +
    '<section class="bloque"><h2>3 · Archivos</h2><p class="nota">Clips, informes en PDF, capturas… Se guardan en este navegador y, con carpeta de seguridad enlazada, también en ella.</p>' +
      '<div id="zona-adjuntos" class="sin-video">Arrastra aquí los archivos<br><small class="muted">o</small><br><label class="btn archivo" style="margin-top:8px">Elegir archivos<input type="file" id="in-adjuntos" multiple hidden></label></div>' +
      '<ul class="adjuntos" id="lista-adjuntos"></ul></section>' +
    '<div class="acciones"><button type="submit" class="btn primary grande">Guardar ficha</button>' +
      (id ? '<a class="btn grande" href="' + esc(volver) + '">← Volver</a><button type="button" class="btn peligro" id="btn-borrar">Borrar</button>' : '') + '</div>' +
  '</form>';

  var form = $('#form-sct', app); app.onclick = null;
  form.addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.getAttribute('data-apartado')) {
      var k = el.getAttribute('data-apartado'), v = parseFloat(el.value);
      if (v > 0) p.valoracion[k] = v; else delete p.valoracion[k];
      $('[data-out="' + k + '"]', form).textContent = v > 0 ? v : '—';
      return;
    }
    if (el.name) p[el.name] = el.value;
  });
  form.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-chip]'); if (!b) return;
    ev.preventDefault();
    var campo = b.getAttribute('data-chip'), valor = b.getAttribute('data-valor');
    p[campo] = p[campo] === valor ? '' : valor; A.marcarChip(form, campo, p[campo]);
  });
  $('#chip-destacado', form).addEventListener('click', function () { p.destacado = !p.destacado; this.classList.toggle('sel', p.destacado); this.textContent = p.destacado ? '★ Destacado' : '☆ Destacar'; });
  $('#in-foto', form).addEventListener('change', function (ev) {
    var f = ev.target.files && ev.target.files[0]; if (!f) return;
    A.leerImagen(f, 480).then(function (d) { p.foto = d; $('#sct-foto', form).innerHTML = fotoHtml(p, 'grande'); }).catch(function (e) { A.aviso(e.message, 'error'); });
  });
  var qf = $('#btn-quitar-foto', form);
  if (qf) qf.addEventListener('click', function () { p.foto = ''; $('#sct-foto', form).innerHTML = fotoHtml(p, 'grande'); qf.remove(); });

  function pintarAdjuntos() {
    $('#lista-adjuntos', form).innerHTML = p.adjuntos.map(function (a) {
      return '<li><button type="button" class="adj-nombre" data-adjunto="' + esc(a.id) + '">📎 ' + esc(a.nombre) + '</button><span class="muted">' + A.megas(a.tam || 0) + ' MB</span><button type="button" class="adj-quitar" data-quitar="' + esc(a.id) + '" aria-label="Quitar">✕</button></li>';
    }).join('') + D.pendientes.map(function (f, i) {
      return '<li class="pendiente"><span class="adj-nombre">📎 ' + esc(f.name) + '</span><span class="muted">' + A.megas(f.size) + ' MB · nuevo</span><button type="button" class="adj-quitar" data-quitar-pend="' + i + '" aria-label="Quitar">✕</button></li>';
    }).join('');
  }
  function anadirArchivos(lista) {
    Array.prototype.forEach.call(lista || [], function (f) {
      if (f.size > MAX_ADJUNTO_MB * 1048576) { A.aviso('«' + f.name + '» pasa de ' + MAX_ADJUNTO_MB + ' MB.', 'error'); return; }
      D.pendientes.push(f);
    });
    pintarAdjuntos();
  }
  $('#in-adjuntos', form).addEventListener('change', function (ev) { anadirArchivos(ev.target.files); ev.target.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { form.addEventListener(ev, function (x) { x.preventDefault(); form.classList.add('arrastrando'); }); });
  form.addEventListener('dragleave', function (x) { if (!form.contains(x.relatedTarget)) form.classList.remove('arrastrando'); });
  form.addEventListener('drop', function (x) { x.preventDefault(); form.classList.remove('arrastrando'); anadirArchivos(x.dataTransfer && x.dataTransfer.files); });
  $('#lista-adjuntos', form).addEventListener('click', function (ev) {
    var q = ev.target.closest('[data-quitar]'), qp = ev.target.closest('[data-quitar-pend]'), ab = ev.target.closest('[data-adjunto]');
    if (q) { var aid = q.getAttribute('data-quitar'); p.adjuntos = p.adjuntos.filter(function (a) { return a.id !== aid; }); (p._borrar = p._borrar || []).push(aid); pintarAdjuntos(); }
    else if (qp) { D.pendientes.splice(parseInt(qp.getAttribute('data-quitar-pend'), 10), 1); pintarAdjuntos(); }
    else if (ab) abrirAdjunto(ab.getAttribute('data-adjunto'));
  });
  pintarAdjuntos();
  form.addEventListener('submit', function (ev) { ev.preventDefault(); guardar(p); });
  var borrar = $('#btn-borrar', form);
  if (borrar) borrar.addEventListener('click', function () {
    if (!confirm('¿Borrar la ficha de ' + (p.nombre || 'este portero') + '? Se borran también sus visionados y archivos.')) return;
    A.almacen.borrarDe('scouting', p.id).then(function () {
      if (window.CARPETA) window.CARPETA.borrarArchivos('adjuntos', (p.adjuntos || []).map(function (a) { return a.id; }));
      return Promise.all((p.adjuntos || []).map(function (a) { return A.almacen.quitaVideo(a.id); }));
    }).then(function () {
      D.porteros = D.porteros.filter(function (x) { return x.id !== p.id; });
      A.respaldar(null, null); A.aviso('Ficha borrada.'); A.navegar('#/sct');
    });
  });
}

function abrirAdjunto(id) {
  A.almacen.video(id).then(function (r) {
    if (!r || !r.blob) { A.aviso('Ese archivo no está en este navegador (restáuralo desde la carpeta de seguridad).', 'error'); return; }
    var url = URL.createObjectURL(r.blob), w = window.open(url, '_blank');
    if (!w) { var a = document.createElement('a'); a.href = url; a.download = r.nombre || 'archivo'; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  });
}

function guardar(p, destino) {
  if (!p.nombre || !p.nombre.trim()) { A.aviso('Falta el nombre.', 'error'); return Promise.resolve(); }
  p.nombre = p.nombre.trim();
  var nuevos = D.pendientes.slice(), borrar = p._borrar || []; delete p._borrar;
  var guardados = [];
  if (window.CARPETA && borrar.length) window.CARPETA.borrarArchivos('adjuntos', borrar);
  return Promise.all(borrar.map(function (id) { return A.almacen.quitaVideo(id); })).then(function () {
    return nuevos.reduce(function (q, f) {
      return q.then(function () {
        var id = p.id + '-a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        return A.almacen.ponVideo(id, f, f.name).then(function () { p.adjuntos.push({ id: id, nombre: f.name, tipo: f.type || '', tam: f.size }); guardados.push({ id: id, archivo: f }); });
      });
    }, Promise.resolve());
  }).then(function () { return A.almacen.guardarEn('scouting', p); }).then(function () {
    var i = D.porteros.findIndex(function (x) { return x.id === p.id; });
    if (i >= 0) D.porteros[i] = p; else D.porteros.push(p);
    D.pendientes = [];
    A.respaldar(p, null, guardados);
    A.aviso('Ficha guardada.', 'ok');
    A.navegar(destino || '#/sct-ficha/' + encodeURIComponent(p.id));
  }).catch(function (err) { A.aviso('No se ha podido guardar: ' + (err && err.message || err), 'error'); });
}

/* ------------------------------ Vista: ficha ------------------------------ */

function datosHtml(p) {
  var e = edad(p);
  var filas = [['Edad', e != null ? e + ' años (' + etiquetaEdad(p) + ')' : ''], ['Nacimiento', p.nacimiento ? A.fechaCorta(p.nacimiento) + (p.lugar ? ' · ' + p.lugar : '') : (p.lugar || '')], ['Nacionalidad', p.nacionalidad], ['Club', (p.club || '') + (p.dorsal ? ' · dorsal ' + p.dorsal : '')], ['Categoría', p.categoria],
               ['Altura', p.altura ? p.altura + ' cm' + (p.peso ? ' · ' + p.peso + ' kg' : '') : (p.peso ? p.peso + ' kg' : '')], ['Pie', p.pie], ['Contrato hasta', p.contrato], ['Agente', p.agente]].filter(function (f) { return f[1]; });
  return '<dl class="sct-datos">' + filas.map(function (f) { return '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('') +
    (p.fuente ? '<dt>Fuente</dt><dd>' + (p.fuenteUrl ? '<a class="link" href="' + esc(p.fuenteUrl) + '" target="_blank" rel="noopener">' + esc(p.fuente) + '</a>' : esc(p.fuente)) + '</dd>' : '') + '</dl>';
}

function valoracionHtml(p, pdf) {
  var v = p.valoracion || {};
  var filas = APARTADOS.filter(function (k) { return isFinite(parseFloat(v[k])); });
  if (!filas.length) return '<p class="nota">Sin valoración todavía.</p>';
  return '<div class="tabla-barras' + (pdf ? ' pdf-barras' : '') + '">' + filas.map(function (k) {
    var x = parseFloat(v[k]);
    return '<div class="fila-barra"><span class="fb-et">' + esc(k) + '</span><span class="fb-barra"><i style="width:' + (x * 10) + '%"></i></span><span class="fb-n"><strong>' + x + '</strong></span></div>';
  }).join('') + '</div>';
}

function visionadosHtml(p, pdf) {
  var vs = (p.visionados || []).slice().sort(function (a, b) { return (b.fecha || '').localeCompare(a.fecha || ''); });
  if (!vs.length) return '<p class="nota">Sin informes de visionado.</p>';
  return '<div class="tabla-env"><table class="tabla compacta' + (pdf ? ' pdf-tabla' : '') + '"><thead><tr><th>Fecha</th><th>Partido</th><th class="num">Min</th><th class="num">Nota</th><th>Observaciones</th>' + (pdf ? '' : '<th></th>') + '</tr></thead><tbody>' +
    vs.map(function (v) {
      return '<tr><td>' + esc(A.fechaCorta(v.fecha)) + '</td><td>' + esc(v.partido || '') + '</td><td class="num">' + esc(v.minutos || '') + '</td><td class="num"><strong>' + esc(v.nota || '') + '</strong></td><td class="ent-cont">' + esc(v.observaciones || '') + '</td>' +
        (pdf ? '' : '<td><button type="button" class="adj-quitar" data-quitar-vis="' + esc(v.id) + '" aria-label="Borrar">✕</button></td>') + '</tr>';
    }).join('') + '</tbody></table></div>';
}

function vistaFicha(app, id) {
  var p = D.porteros.filter(function (x) { return x.id === id; })[0];
  if (!p) { A.navegar('#/sct'); return; }
  p.visionados = p.visionados || []; p.adjuntos = p.adjuntos || [];
  var nt = nota(p), nv = notaVisionados(p);
  var otros = D.porteros.filter(function (x) { return x.id !== p.id && nota(x) != null; });
  var media = {};
  if (otros.length) APARTADOS.forEach(function (k) { var vals = otros.map(function (x) { return parseFloat((x.valoracion || {})[k]); }).filter(isFinite); if (vals.length) media[k] = vals.reduce(function (t, x) { return t + x; }, 0) / vals.length; });

  app.innerHTML = '<div class="vista">' +
    '<div class="vista-cab"><a class="btn" href="' + esc(D.volverA || '#/sct') + '">← Volver</a><div class="cab-acciones"><a class="btn" href="#/sct-pdf/' + encodeURIComponent(p.id) + '">PDF</a><a class="btn primary" href="#/sct-editar/' + encodeURIComponent(p.id) + '">Editar</a></div></div>' +
    '<div class="equipo-cab">' + fotoHtml(p) + '<div><h1>' + estrellaHtml(p, 'estrella-ficha') + esc(p.nombre) + '</h1><p class="nota">' + [edad(p) != null ? edad(p) + ' años' : '', p.club, p.categoria, p.pie ? 'Pie ' + p.pie.toLowerCase() : ''].filter(Boolean).map(esc).join(' · ') + '</p>' + badgeEstado(p) + (etiquetaEdad(p) ? ' <span class="badge">' + esc(etiquetaEdad(p)) + '</span>' : '') + '</div></div>' +
    '<div class="kpis">' + A.kpi(nt != null ? nt : '—', 'Nota global', 'media de apartados') + A.kpi(nv != null ? nv : '—', 'Nota visionados', p.visionados.length + ' informe' + (p.visionados.length === 1 ? '' : 's')) +
      A.kpi(p.contrato || '—', 'Contrato hasta') + A.kpi(p.altura ? p.altura + ' cm' : '—', 'Altura') + '</div>' +
    '<div class="mapas"><div class="mapa"><h3>Perfil</h3>' + svgRadar(p.valoracion, { comparar: otros.length ? media : null }) + (otros.length ? '<p class="nota leyenda-radar"><i class="l-val"></i> ' + esc(p.nombre.split(' ')[0]) + ' <i class="l-cmp"></i> media de los demás porteros</p>' : '') + '</div>' +
      '<div class="mapa"><h3>Valoración</h3>' + valoracionHtml(p) + '</div></div>' +
    '<div class="tablas"><div class="bloque"><h2>Datos</h2>' + datosHtml(p) + '</div>' +
      '<div class="bloque"><h2>Lectura</h2>' + (p.fortalezas ? '<p><strong>Fortalezas:</strong> ' + esc(p.fortalezas) + '</p>' : '') + (p.debilidades ? '<p><strong>A mejorar:</strong> ' + esc(p.debilidades) + '</p>' : '') + (p.observaciones ? '<p class="ent-txt">' + esc(p.observaciones) + '</p>' : '') +
        (p.enlaces ? '<p>' + p.enlaces.split(/\n+/).filter(Boolean).map(function (u) { u = u.trim(); return /^https?:/.test(u) ? '<a class="badge link" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)) + '</a> ' : esc(u) + ' '; }).join('') + '</p>' : '') +
        (p.adjuntos.length ? '<p>' + p.adjuntos.map(function (a) { return '<button type="button" class="badge link adj" data-adjunto="' + esc(a.id) + '">📎 ' + esc(a.nombre) + '</button> '; }).join('') + '</p>' : '') + '</div></div>' +
    '<h2 class="sub-tit">Informes de visionado</h2><div id="sct-visionados">' + visionadosHtml(p) + '</div>' +
    '<form class="bloque sct-vis-form" id="form-vis"><h2>Añadir visionado</h2><div class="rejilla">' +
      A.campoTexto('fecha', 'Fecha', A.hoyISO(), { tipo: 'date' }) + A.campoTexto('partido', 'Partido', '', { placeholder: 'Rival A – Rival B' }) +
      A.campoTexto('minutos', 'Minutos vistos', '', { tipo: 'number', min: 0, max: 130, inputmode: 'numeric' }) + A.campoTexto('nota', 'Nota (0-10)', '', { tipo: 'number', min: 0, max: 10, step: 0.5, inputmode: 'decimal' }) + '</div>' +
      '<label class="campo"><span>Observaciones</span><textarea name="observaciones" rows="2" placeholder="Qué hizo bien, qué no, contexto del partido…"></textarea></label>' +
      '<div class="acciones"><button type="submit" class="btn primary">Guardar visionado</button></div></form>' +
    '</div>';

  app.onclick = function (e) {
    if (clickEstrella(e)) return;
    var adj = e.target.closest('[data-adjunto]');
    if (adj) { e.preventDefault(); abrirAdjunto(adj.getAttribute('data-adjunto')); return; }
    var qv = e.target.closest('[data-quitar-vis]');
    if (qv) {
      if (!confirm('¿Borrar este visionado?')) return;
      p.visionados = p.visionados.filter(function (v) { return v.id !== qv.getAttribute('data-quitar-vis'); });
      A.almacen.guardarEn('scouting', p).then(function () { A.respaldar(p, null); A.pintar(); });
    }
  };
  var fv = $('#form-vis', app);
  fv.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = { id: A.idNuevo(), creado: Date.now() };
    ['fecha', 'partido', 'minutos', 'nota', 'observaciones'].forEach(function (k) { v[k] = fv.elements[k].value; });
    if (!v.fecha) { A.aviso('Falta la fecha del visionado.', 'error'); return; }
    if (v.nota !== '' && !(parseFloat(v.nota) >= 0 && parseFloat(v.nota) <= 10)) { A.aviso('La nota va de 0 a 10.', 'error'); return; }
    p.visionados.push(v);
    A.almacen.guardarEn('scouting', p).then(function () { A.respaldar(p, null); A.aviso('Visionado guardado.', 'ok'); A.pintar(); });
  });
}

/* ------------------------------ Vista: ranking ------------------------------ */

function filasRanking(ps, pdf) {
  return '<div class="tabla-env"><table class="tabla compacta' + (pdf ? ' pdf-tabla' : '') + '"><thead><tr><th>#</th><th>Portero</th><th class="num">Edad</th><th>Club</th><th>Categoría</th><th class="num">Nota</th><th class="num">Visionados</th>' +
    APARTADOS.map(function (k) { return '<th class="num" title="' + esc(k) + '">' + esc(ABREV[k] || k.slice(0, 8)) + '</th>'; }).join('') + '<th>Estado</th><th>Contrato</th></tr></thead><tbody>' +
    ps.map(function (p, i) {
      var v = p.valoracion || {}, nt = nota(p);
      return '<tr' + (pdf ? '' : ' data-id="' + esc(p.id) + '"') + '><td>' + (i + 1) + '</td><td>' + (p.destacado ? '<span class="est-ico">★</span> ' : '') + '<strong>' + esc(p.nombre) + '</strong></td><td class="num">' + (edad(p) != null ? edad(p) : '') + '</td><td>' + esc(p.club || '') + '</td><td>' + esc(p.categoria || '') + '</td>' +
        '<td class="num"><strong>' + (nt != null ? nt : '—') + '</strong></td><td class="num">' + (p.visionados || []).length + (notaVisionados(p) != null ? ' (' + notaVisionados(p) + ')' : '') + '</td>' +
        APARTADOS.map(function (k) { var x = parseFloat(v[k]); return '<td class="num ent-celda" style="--i:' + (isFinite(x) ? x / 10 : 0) + '">' + (isFinite(x) ? x : '') + '</td>'; }).join('') +
        '<td>' + esc(p.estado || '') + '</td><td>' + esc(p.contrato || '') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
}

function vistaInforme(app) {
  app.onclick = function (e) {
    if (clickFiltros(e)) return;
    var tr = e.target.closest('tr[data-id]');
    if (tr) { D.volverA = '#/sct-informe'; A.navegar('#/sct-ficha/' + encodeURIComponent(tr.getAttribute('data-id'))); }
  };
  var ps = filtrados();
  var cEst = A.contar(D.porteros.filter(function (p) { return p.estado; }), function (p) { return p.estado; });
  var cCat = A.contar(ps.filter(function (p) { return p.categoria; }), function (p) { return p.categoria; });
  app.innerHTML = '<div class="vista"><div class="vista-cab"><h1>Ranking · Porteros</h1><div class="cab-acciones">' + (ps.length ? '<a class="btn primary" href="#/sct-pdf">PDF</a>' : '') + '<a class="btn" href="#/sct">← Porteros</a></div></div>' +
    (D.porteros.length ? filtrosHtml() : '') +
    (!ps.length ? '<p class="vacio">Ningún portero con ese filtro.</p>' :
      '<div class="tablas"><div class="tarjeta-graf"><h3>Estado de seguimiento</h3>' + A.svgDonut(A.ordenado(cEst, ESTADOS), COLOR_ESTADO) + '</div>' +
        '<div>' + (A.barras('Categoría', cCat, CATEGORIAS, ps.length) || '') + '</div></div>' +
      '<h2 class="sub-tit">Ranking por nota global</h2>' + filasRanking(ps, false) + '<p class="nota">Toca un portero para abrir su ficha. Las celdas por apartado van de 0 a 10.</p>') + '</div>';
  montarFiltros(app);
}

/* ------------------------------ PDF ------------------------------ */

function cabPDF(titulo, sub, foto) {
  return '<header class="pdf-cab"><div class="pdf-foto">' + (foto || (A.escudoPropio ? A.escudoPropio() : '')) + '</div>' +
    '<div class="pdf-tit"><div class="pdf-sobre">Scouting de porteros</div><h1>' + titulo + '</h1><div class="pdf-sub">' + sub + '</div></div></header>';
}
function piePDF() { return '<footer class="pdf-pie">' + esc(CFG.MARCA || '') + ' · generado el ' + new Date().toLocaleDateString('es-ES') + '</footer>'; }

function vistaPDFFicha(app, id) {
  var p = D.porteros.filter(function (x) { return x.id === id; })[0];
  if (!p) { A.navegar('#/sct'); return; }
  app.onclick = null;
  var nt = nota(p), nv = notaVisionados(p);
  var otros = D.porteros.filter(function (x) { return x.id !== p.id && nota(x) != null; }), media = {};
  if (otros.length) APARTADOS.forEach(function (k) { var vals = otros.map(function (x) { return parseFloat((x.valoracion || {})[k]); }).filter(isFinite); if (vals.length) media[k] = vals.reduce(function (t, x) { return t + x; }, 0) / vals.length; });
  app.innerHTML = '<div class="pdf-controles no-print"><a class="btn" href="#/sct-ficha/' + encodeURIComponent(p.id) + '">← Volver</a><button type="button" class="btn primary grande" id="btn-imprimir">Guardar como PDF</button>' +
      '<p class="nota">Se abre el diálogo de impresión del navegador: elige «Guardar como PDF».</p></div>' +
    '<div class="pdf">' + cabPDF((p.destacado ? '<span class="est-ico">★</span> ' : '') + esc(p.nombre), [edad(p) != null ? edad(p) + ' años (' + etiquetaEdad(p) + ')' : '', p.club, p.categoria, p.estado].filter(Boolean).map(esc).join(' · '), fotoHtml(p)) +
      '<section class="pdf-kpis">' + A.kpi(nt != null ? nt : '—', 'Nota global') + A.kpi(nv != null ? nv : '—', 'Visionados', (p.visionados || []).length + ' informes') + A.kpi(p.altura ? p.altura + ' cm' : '—', 'Altura') + A.kpi(p.pie || '—', 'Pie') + A.kpi(p.contrato || '—', 'Contrato hasta') + '</section>' +
      '<section class="pdf-fila"><div class="pdf-bloque"><h3>Perfil</h3>' + svgRadar(p.valoracion, { comparar: otros.length ? media : null }) + (otros.length ? '<p class="nota leyenda-radar"><i class="l-val"></i> ' + esc(p.nombre.split(' ')[0]) + ' <i class="l-cmp"></i> media de la base de datos</p>' : '') + '</div>' +
        '<div class="pdf-bloque"><h3>Valoración por apartados</h3>' + valoracionHtml(p, true) + '</div></section>' +
      '<section class="pdf-fila"><div class="pdf-bloque"><h3>Datos</h3>' + datosHtml(p) + (p.agente ? '' : '') + '</div>' +
        '<div class="pdf-bloque"><h3>Lectura</h3>' + (p.fortalezas ? '<p><strong>Fortalezas:</strong> ' + esc(p.fortalezas) + '</p>' : '') + (p.debilidades ? '<p><strong>A mejorar:</strong> ' + esc(p.debilidades) + '</p>' : '') + (p.observaciones ? '<p>' + esc(p.observaciones) + '</p>' : '') + (p.enlaces ? '<p class="nota">' + esc(p.enlaces) + '</p>' : '') + '</div></section>' +
      '<h2 class="sub-tit">Informes de visionado</h2>' + visionadosHtml(p, true) +
      '<section class="pdf-bloque pdf-ancho sct-conclusion"><h3>Conclusión / recomendación</h3><div class="pdf-lineas"><span></span><span></span><span></span></div></section>' + piePDF() + '</div>';
  $('#btn-imprimir', app).addEventListener('click', function () { window.print(); });
}

function vistaPDFRanking(app) {
  app.onclick = function (e) { clickFiltros(e); };
  var ps = filtrados(), f = D.filtro;
  var sub = [f.edad ? 'menores de ' + f.edad : 'todas las edades', f.estado || 'todos los estados', f.categoria || ''].filter(Boolean).join(' · ') + ' · ' + ps.length + ' portero' + (ps.length === 1 ? '' : 's');
  app.innerHTML = '<div class="pdf-controles no-print"><a class="btn" href="#/sct-informe">← Volver</a><button type="button" class="btn primary grande" id="btn-imprimir">Guardar como PDF</button>' +
      '<p class="nota">El PDF lleva los porteros del filtro actual.</p>' + filtrosHtml() + '</div>' +
    '<div class="pdf pdf-apaisado">' + cabPDF('Ranking de porteros', esc(sub)) +
      (ps.length ? filasRanking(ps, true) : '<p class="vacio">Sin porteros.</p>') +
      '<section class="pdf-fila">' + ps.slice(0, 4).map(function (p) { return '<div class="pdf-bloque sct-mini"><h3>' + esc(p.nombre) + ' <span class="muted">' + (nota(p) != null ? nota(p) : '') + '</span></h3>' + svgRadar(p.valoracion) + '</div>'; }).join('') + '</section>' +
      '<section class="pdf-bloque pdf-ancho sct-conclusion"><h3>Conclusiones</h3><div class="pdf-lineas"><span></span><span></span></div></section>' + piePDF() + '</div>';
  montarFiltros(app);
  $('#btn-imprimir', app).addEventListener('click', function () { window.print(); });
}

/* ------------------------------ Base inicial (LaLiga) ------------------------------ */

/* datos/porteros-sub23.json: porteros sub-23 de Primera y Segunda con los
   datos oficiales de LaLiga. Añade solo los que no estén (por id): nunca
   pisa fichas que el entrenador ya haya tocado. Las fotos se guardan
   dentro de la ficha para que se vean sin conexión. */
function fotoDataURL(ruta) {
  if (!ruta) return Promise.resolve('');
  return fetch(ruta).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) {
    return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { res(''); }; fr.readAsDataURL(b); });
  }).catch(function () { return ''; });
}
function importarBase() {
  var btn = $('#btn-importar-base'); if (btn) { btn.disabled = true; btn.textContent = 'Cargando…'; }
  return fetch('datos/porteros-sub23.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (base) {
    var lista = base.porteros || [], ya = {};
    D.porteros.forEach(function (p) { ya[p.id] = 1; });
    var nuevos = lista.filter(function (x) { return x.id && !ya[x.id]; });
    return nuevos.reduce(function (q, x) {
      return q.then(function () { return fotoDataURL(x.foto); }).then(function (foto) {
        var p = borradorNuevo();
        p.id = x.id; p.nombre = x.nombre || x.nombreCompleto || ''; p.nombreCompleto = x.nombreCompleto || ''; p.nacimiento = x.nacimiento || ''; p.lugar = x.lugar || '';
        p.nacionalidad = x.nacionalidad || ''; p.club = x.club || ''; p.categoria = x.categoria || ''; p.altura = x.altura || ''; p.peso = x.peso || ''; p.dorsal = x.dorsal || '';
        p.foto = foto; p.fuente = x.fuente || 'LaLiga'; p.fuenteUrl = x.fuenteUrl || ''; p.contrato = x.contrato || '';
        p.observaciones = 'Ficha creada desde la base (' + (x.fuente || 'LaLiga') + ', ' + (base.generado || '') + ').' + (x.cedido ? ' Cedido.' : '') +
          (x.procedencia ? ' Procede de ' + x.procedencia + '.' : '') + (x.internacional ? ' Internacional ' + x.internacional + '.' : '') +
          (x.grupo ? ' Grupo ' + x.grupo + '.' : '') +
          (x.vigencia === 'sin confirmar' ? ' OJO: la plantilla de origen no indica temporada 2026-27; comprobar que sigue en el club.' : '');
        return A.almacen.guardarEn('scouting', p).then(function () { D.porteros.push(p); });
      });
    }, Promise.resolve()).then(function () {
      if (nuevos.length) A.respaldar(null, null);
      A.aviso(nuevos.length ? nuevos.length + ' porteros añadidos' + (lista.length - nuevos.length ? ' (' + (lista.length - nuevos.length) + ' ya estaban)' : '') + '.' : 'Ya tenías todos los porteros de la base (' + lista.length + ').', 'ok');
      A.pintar();
    });
  }).catch(function (e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Cargar base'; }
    A.aviso('No se pudo cargar la base de porteros: ' + (e && e.message || e) + '. Hace falta conexión a internet.', 'error');
  });
}

/* ------------------------------ Excel y copia ------------------------------ */

function hojasExcel() {
  if (!D.porteros.length) return [];
  var cab = ['ID', 'ESTRELLA', 'NOMBRE', 'NACIMIENTO', 'EDAD', 'CATEGORIA EDAD', 'NACIONALIDAD', 'LUGAR', 'CLUB', 'CATEGORIA', 'ALTURA', 'PESO', 'PIE', 'CONTRATO', 'AGENTE', 'ESTADO', 'NOTA GLOBAL', 'NOTA VISIONADOS', 'VISIONADOS'].concat(APARTADOS).concat(['FORTALEZAS', 'A MEJORAR', 'OBSERVACIONES', 'ENLACES', 'ARCHIVOS', 'ID APP']);
  var ps = D.porteros.slice().sort(function (a, b) { return (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0) || (nota(b) || 0) - (nota(a) || 0); });
  var filas = [cab].concat(ps.map(function (p, i) {
    var v = p.valoracion || {}, nt = nota(p), nv = notaVisionados(p);
    return [i + 1, p.destacado ? '★' : '', p.nombre || '', p.nacimiento || '', edad(p) != null ? edad(p) : '', etiquetaEdad(p), p.nacionalidad || '', p.lugar || '', p.club || '', p.categoria || '', p.altura ? parseInt(p.altura, 10) : '', p.peso ? parseInt(p.peso, 10) : '', p.pie || '', p.contrato || '', p.agente || '', p.estado || '',
            nt != null ? nt : '', nv != null ? nv : '', (p.visionados || []).length].concat(APARTADOS.map(function (k) { var x = parseFloat(v[k]); return isFinite(x) ? x : ''; }))
      .concat([p.fortalezas || '', p.debilidades || '', p.observaciones || '', p.enlaces || '', (p.adjuntos || []).map(function (a) { return a.nombre; }).join('; '), p.id]);
  }));
  var vis = [['PORTERO', 'FECHA', 'PARTIDO', 'MINUTOS', 'NOTA', 'OBSERVACIONES']];
  ps.forEach(function (p) { (p.visionados || []).forEach(function (v) { vis.push([p.nombre, v.fecha || '', v.partido || '', v.minutos ? parseInt(v.minutos, 10) : '', v.nota !== '' && v.nota != null ? parseFloat(v.nota) : '', v.observaciones || '']); }); });
  var hojas = [{ nombre: 'PORTEROS SUB23', filas: filas, congelar: 1, filtro: true, anchos: [5, 5, 26, 11, 6, 10, 12, 16, 20, 18, 7, 6, 11, 9, 20, 12, 8, 8, 7].concat(APARTADOS.map(function () { return 8; })).concat([36, 36, 50, 36, 30, 14]) }];
  if (vis.length > 1) hojas.push({ nombre: 'VISIONADOS', filas: vis, congelar: 1, filtro: true, anchos: [26, 11, 30, 8, 6, 60] });
  return hojas;
}

function datosCopia() { return { scouting: D.porteros }; }
function restaurarCopia(datos) {
  var ps = (datos.scouting || []).filter(function (p) { return p && p.id; }).map(function (p) { return A.almacen.guardarEn('scouting', p); });
  return Promise.all(ps).then(cargar);
}

/* ------------------------------ Router ------------------------------ */

function pestanas() {
  return [
    ['#/sct', 'sct', 'Porteros', '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5"/>'],
    ['#/sct-nuevo', 'sct-nuevo', 'Nuevo portero', '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'],
    ['#/sct-informe', 'sct-informe', 'Ranking', '<path d="M4 19.5V10M10 19.5V5M16 19.5v-6M21 19.5h-18"/>'],
    ['#/exportar', 'exportar', 'Exportar', '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4 16.5v3h16v-3"/>']
  ];
}
function pestanaActiva(r) {
  if (r.vista === 'sct-editar' || r.vista === 'sct-ficha') return r.vista === 'sct-editar' ? 'sct-nuevo' : 'sct';
  if (r.vista === 'sct-pdf') return r.id ? 'sct' : 'sct-informe';
  return r.vista;
}
function pintar(app, r) {
  if (r.vista === 'sct-nuevo') vistaFormulario(app, null);
  else if (r.vista === 'sct-editar') vistaFormulario(app, r.id);
  else if (r.vista === 'sct-ficha') vistaFicha(app, r.id);
  else if (r.vista === 'sct-informe') vistaInforme(app);
  else if (r.vista === 'sct-pdf') { if (r.id) vistaPDFFicha(app, r.id); else vistaPDFRanking(app); }
  else vistaLista(app);
  document.body.classList.toggle('imprimiendo', r.vista === 'sct-pdf');
}

return { cargar: cargar, pintar: pintar, pestanas: pestanas, pestanaActiva: pestanaActiva, hojasExcel: hojasExcel,
         cuenta: function () { return D.porteros.length; }, datosCopia: datosCopia, restaurarCopia: restaurarCopia, _D: D };
})();
