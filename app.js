/* App Semáforo · versión 1.1
 * Todo se guarda en este teléfono (localStorage). Sin servidor, sin cuentas, sin analítica, sin llamadas a terceros.
 * 5 pestañas: Hoy toca · Vender · Contenido · Campañas · Mi negocio.
 */
(function () {
  "use strict";
  var C = window.CONFIG, T = window.TEXTOS, K = window.CONTENIDO, A = T.anuncio;
  // Misma llave que la versión 1: los datos se actualizan en el mismo lugar (version 1 → 2) y no se pierde nada.
  var KEY = "appsemaforo:v1";
  var KEY_COPIA_V1 = "appsemaforo:copia-v1"; // copia intacta de los datos de la v1, se guarda una sola vez al migrar
  var VERSION = 2;
  var RANK = { escribio: 1, cotizo: 2, cita: 3, compro: 4 };
  var NOMBRE_PASO = { escribio: "Escribió", cotizo: "Cotizó", cita: "Cita", compro: "Compró" };

  /* ---------- Fechas (siempre hora local) ---------- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hoy() { return iso(new Date()); }
  function parse(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function sumar(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  function dias(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var MESES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var DIAS_L = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  function corta(s) { var d = parse(s); return d.getDate() + " " + MESES[d.getMonth()]; }
  function larga(s) { var d = parse(s); return DIAS_L[d.getDay()] + " " + d.getDate() + " de " + MESES_L[d.getMonth()]; }
  function lunes(s) { var d = parse(s); var w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return iso(d); }
  function relativa(s) {
    var n = dias(hoy(), s);
    if (n === 0) return "hoy";
    if (n === 1) return "mañana";
    if (n === -1) return "ayer";
    if (n < 0) return "hace " + (-n) + " días";
    return corta(s);
  }

  /* ---------- Datos ---------- */
  function vacio() {
    return {
      version: VERSION,
      settings: { owner: "", business: "", payment: "" },
      prospects: [], semaforos: [], templates: {}, prefs: { badge: false }, draft: null,
      // Nuevo en 1.1
      negocio: { ticket: null, ganancia: null, tasa: null },
      campanas: [], ideasHechas: {}, carruseles: [], actividad: [],
      anuncioDraft: null, carruselDraft: null
    };
  }
  // Pasa datos de cualquier versión al formato actual sin borrar nada de lo que había.
  function migrar(d) {
    var b = vacio();
    if (!d || typeof d !== "object") return b;
    ["prospects", "semaforos", "campanas", "carruseles", "actividad"].forEach(function (k) { if (!Array.isArray(d[k])) d[k] = []; });
    ["settings", "prefs", "negocio"].forEach(function (k) {
      d[k] = Object.assign({}, b[k], d[k] && typeof d[k] === "object" ? d[k] : {});
    });
    ["templates", "ideasHechas"].forEach(function (k) { if (!d[k] || typeof d[k] !== "object" || Array.isArray(d[k])) d[k] = {}; });
    ["draft", "anuncioDraft", "carruselDraft"].forEach(function (k) { if (!(k in d)) d[k] = null; });
    d.version = VERSION;
    return d;
  }
  var S;
  function cargar() {
    var raw = null, d = null;
    try { raw = localStorage.getItem(KEY); d = JSON.parse(raw); } catch (e) { d = null; }
    var antes = d && d.version;
    S = migrar(d);
    if (raw && antes !== VERSION) {
      // Primera vez con la 1.1: guarda una copia intacta de lo de la v1 (por si acaso) y el formato nuevo.
      try { if (!localStorage.getItem(KEY_COPIA_V1)) localStorage.setItem(KEY_COPIA_V1, raw); } catch (e) { }
      guardar();
    }
  }
  function guardar() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast("No se pudo guardar. Revisa el espacio del teléfono."); }
    actualizarBadge();
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ---------- Utilidades ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var toastT;
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function soloDigitos(s) { return String(s || "").replace(/\D/g, ""); }
  // Número de México a formato wa.me: 10 dígitos → se antepone 52.
  function telWa(tel) {
    var d = soloDigitos(tel);
    if (!d) return "";
    if (d.length === 10) return "52" + d;
    return d;
  }
  function waUrl(tel, texto) {
    var n = telWa(tel);
    return "https://wa.me/" + n + (texto ? "?text=" + encodeURIComponent(texto) : "");
  }
  function robertoUrl(texto) {
    var n = soloDigitos(C.ROBERTO_WHATSAPP);
    return "https://wa.me/" + n + "?text=" + encodeURIComponent(texto);
  }
  function abrir(url) { window.open(url, "_blank", "noopener"); }
  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, function () { return copiarViejo(texto); });
    }
    return Promise.resolve(copiarViejo(texto));
  }
  function copiarViejo(texto) {
    var ta = document.createElement("textarea");
    ta.value = texto; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, texto.length);
    var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta); return ok;
  }
  function listaY(arr) {
    if (arr.length <= 1) return arr.join("");
    return arr.slice(0, -1).join(", ") + " y " + arr[arr.length - 1];
  }
  // Lee "1,200", "$1,200.50", "6.5" o "6,5" como número.
  function leerNum(s) {
    var t = String(s == null ? "" : s).replace(/[$\s]/g, "").replace(/mxn/i, "");
    if (!t) return null;
    if (t.indexOf(",") >= 0 && t.indexOf(".") >= 0) t = t.replace(/,/g, "");
    else if (/^\d{1,3}(,\d{3})+$/.test(t)) t = t.replace(/,/g, "");
    else t = t.replace(",", ".");
    var n = parseFloat(t);
    return isNaN(n) || n < 0 ? null : n;
  }
  function dinero(n) {
    if (n == null || isNaN(n) || !isFinite(n)) return "–";
    var dec = Math.abs(n) < 100 && Math.round(n * 100) % 100 !== 0 ? 2 : 0;
    return "$" + n.toLocaleString("es-MX", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  function entero(n) { return n == null || isNaN(n) ? "–" : Math.round(n).toLocaleString("es-MX"); }
  function decimal(n) { return n == null || isNaN(n) ? "–" : n.toLocaleString("es-MX", { maximumFractionDigits: 1 }); }
  function palabras(s) { return String(s || "").trim().split(/\s+/).filter(Boolean).length; }
  function iniciales(nombre) {
    var p = String(nombre || "").trim().split(/\s+/);
    return ((p[0] || "").charAt(0) + (p[1] || "").charAt(0)).toUpperCase() || "?";
  }
  var reducido = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Íconos de línea ---------- */
  var ICO = {
    hoy: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7v5l3 2"/>',
    vender: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 10h8"/>',
    contenido: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    campanas: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    negocio: '<rect x="8" y="2.5" width="8" height="19" rx="4"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
    wa: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" fill="currentColor" stroke="none"/>',
    copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'
  };
  function ico(k, cls) { return '<svg class="' + (cls || "ic") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[k] + "</svg>"; }

  /* ---------- Prospectos ---------- */
  function prospecto(id) { return S.prospects.find(function (p) { return p.id === id; }); }
  function activo(p) { return !p.lost && p.step !== "compro"; }
  function nuevoProspecto(d) {
    var f = hoy();
    var p = { id: uid(), name: d.name.trim(), phone: d.phone.trim(), wants: d.wants.trim(), step: "escribio", lost: false, lostStep: null, lostDate: null,
      events: [{ s: "escribio", d: f }], next: null, nextKind: null, notes: "", created: f };
    S.prospects.unshift(p);
    if (d.step && d.step !== "escribio") cambiarPaso(p, d.step);
    return p;
  }
  function tieneEvento(p, s) { return p.events.some(function (e) { return e.s === s; }); }
  function cambiarPaso(p, s) {
    var f = hoy();
    p.lost = false; p.lostStep = null; p.lostDate = null;
    if (RANK[s] > RANK[p.step]) {
      // Quien compró o tuvo cita ya cotizó: se anota también la cotización.
      if (RANK[s] >= 3 && !tieneEvento(p, "cotizo")) p.events.push({ s: "cotizo", d: f });
      if (!tieneEvento(p, s)) p.events.push({ s: s, d: f });
    }
    p.step = s;
    if (s === "cotizo") { p.next = sumar(f, 2); p.nextKind = "seg1"; }
    else if (s === "compro") { p.next = null; p.nextKind = null; }
    else if (p.nextKind === "seg1" || p.nextKind === "seg2") { p.next = null; p.nextKind = null; }
  }
  function marcarPerdido(p) {
    p.lost = true; p.lostStep = p.step; p.lostDate = hoy(); p.next = null; p.nextKind = null;
  }
  function tocaHoy() {
    var h = hoy();
    return S.prospects.filter(function (p) { return activo(p) && p.next && p.next <= h; })
      .sort(function (a, b) { return a.next < b.next ? -1 : a.next > b.next ? 1 : 0; });
  }
  // Color de la tarjeta según el paso.
  function colorPaso(p) {
    if (p.lost) return "rojo";
    if (p.nextKind === "seg2") return "rojo";
    return { escribio: "morado", cotizo: "amarillo", cita: "azul", compro: "verde" }[p.step] || "morado";
  }
  function respuesta(id) { return T.respuestas.find(function (r) { return r.id === id; }); }
  function plantilla(id) { return S.templates[id] || respuesta(id).texto; }
  // Llena los corchetes que la app conoce. Lo demás se queda para que el dueño lo ajuste.
  function llenar(texto, p) {
    var st = S.settings;
    var t = texto;
    if (st.owner) t = t.split("[tu nombre]").join(st.owner);
    if (st.business) t = t.split("[negocio]").join(st.business);
    if (st.payment) t = t.split("[forma de pago]").join(st.payment);
    if (p) {
      var nom = p.name.split(" ")[0];
      t = t.split("[nombre]").join(nom);
      if (p.wants) { t = t.split("[producto]").join(p.wants); t = t.split("[Producto]").join(p.wants.charAt(0).toUpperCase() + p.wants.slice(1)); }
    }
    return t;
  }
  function marcarHuecos(t) { return esc(t).replace(/\[[^\]]+\]/g, function (m) { return '<span class="hueco">' + m + "</span>"; }); }
  function mensajeSeguimiento(p) {
    if (p.nextKind === "seg1") return llenar(plantilla("r7"), p);
    if (p.nextKind === "seg2") return llenar(plantilla("r8"), p);
    return "";
  }
  function tipoSeguimiento(p) {
    if (p.nextKind === "seg1") return "Seguimiento 1";
    if (p.nextKind === "seg2") return "Último seguimiento";
    return "Quedaron de hablar";
  }
  function emojiSeguimiento(p) { return p.nextKind === "seg2" ? "🔴" : p.nextKind === "seg1" ? "🟡" : "📅"; }

  /* ---------- Racha (días seguidos dando seguimiento) ----------
   * [Aprobado por el dueño 2026-12-09] Cuenta un día cuando la persona anota a alguien, cambia un paso, abre el WhatsApp desde Hoy toca,
   * marca "Ya le escribí" o manda una respuesta lista. La racha sigue viva hasta que termina el día siguiente. */
  function registrar() {
    var h = hoy();
    if (S.actividad.indexOf(h) < 0) { S.actividad.push(h); S.actividad.sort(); if (S.actividad.length > 90) S.actividad = S.actividad.slice(-90); }
  }
  function racha() {
    var set = {}; S.actividad.forEach(function (d) { set[d] = 1; });
    var d = hoy(); if (!set[d]) d = sumar(d, -1);
    var n = 0; while (set[d]) { n++; d = sumar(d, -1); }
    return n;
  }

  /* ---------- Semáforo ---------- */
  function color(puntos) { return puntos == null ? "gris" : puntos <= 2 ? "rojo" : puntos <= 4 ? "amarillo" : "verde"; }
  function preguntasPlanas() {
    var out = [];
    T.areas.forEach(function (a) { a.preguntas.forEach(function (q) { out.push({ area: a, q: q }); }); });
    return out;
  }
  function calcular(answers, noAds) {
    var r = {};
    T.areas.forEach(function (a) {
      if (a.id === "anuncios" && noAds) { r[a.id] = null; return; }
      r[a.id] = a.preguntas.reduce(function (s, q) { return s + (answers[q.n] || 0); }, 0);
    });
    return r;
  }
  function ultimoSem() { return S.semaforos.length ? S.semaforos[S.semaforos.length - 1] : null; }
  function rojos(sem) { return T.areas.filter(function (a) { return color(sem.scores[a.id]) === "rojo"; }); }
  function nombreArea(a) { return a.corto || a.nombre; }
  function semanaDe(sem) { return Math.min(2, Math.max(0, Math.floor(dias(sem.date, hoy()) / 7))); }

  /* ---------- Números ---------- */
  function rango(periodo) {
    var h = hoy();
    if (periodo === "mes") return { ini: h.slice(0, 8) + "01", fin: h };
    return { ini: lunes(h), fin: h };
  }
  function contar(ini, fin) {
    var c = { escribio: 0, cotizo: 0, cita: 0, compro: 0 }, perdidos = { escribio: 0, cotizo: 0, cita: 0 };
    S.prospects.forEach(function (p) {
      p.events.forEach(function (e) { if (e.d >= ini && e.d <= fin) c[e.s]++; });
      if (p.lost && p.lostDate >= ini && p.lostDate <= fin && perdidos[p.lostStep] != null) perdidos[p.lostStep]++;
    });
    return { c: c, perdidos: perdidos };
  }
  // Tramos del embudo. Si no hubo citas, el tramo es cotizó → compró.
  function tramos(c) {
    var t = [{ de: "escribio", a: "cotizo" }];
    if (c.cita > 0) { t.push({ de: "cotizo", a: "cita" }); t.push({ de: "cita", a: "compro" }); }
    else t.push({ de: "cotizo", a: "compro" });
    return t.map(function (x) {
      var base = c[x.de], llega = c[x.a];
      return { de: x.de, a: x.a, base: base, llega: llega, conv: base ? Math.min(1, llega / base) : null };
    });
  }
  function pasoCaido(c) {
    var peor = null;
    tramos(c).forEach(function (t) { if (t.base > 0 && (peor === null || t.conv < peor.conv)) peor = t; });
    return peor;
  }
  function nombreTramo(t) { return NOMBRE_PASO[t.de] + " → " + NOMBRE_PASO[t.a]; }
  // ¿El mismo paso se cayó varias semanas seguidas?
  function puenteNumeros() {
    var n = C.SEMANAS_PUENTE || 3, ini = lunes(hoy()), clave = null, tramo = null;
    for (var i = 1; i <= n; i++) {
      var a = sumar(ini, -7 * i), b = sumar(a, 6);
      var r = contar(a, b);
      if (r.c.escribio < (C.MINIMO_SEMANA || 3)) return null;
      var p = pasoCaido(r.c);
      if (!p) return null;
      var k = p.de + ">" + p.a;
      if (clave === null) clave = k; else if (clave !== k) return null;
      tramo = p;
    }
    return tramo;
  }

  /* ---------- Revisa tu anuncio ---------- */
  // De cada uno que escribe, cuántos compran. Sale de Mis números (últimos 90 días) si hay datos; si no, lo que dijo la persona.
  // [Aprobado por el dueño 2026-12-09] "Hay datos" = al menos 10 personas que escribieron y 1 que compró en 90 días.
  function tasaCompra() {
    var r = contar(sumar(hoy(), -90), hoy());
    if (r.c.escribio >= 10 && r.c.compro >= 1) return { tasa: Math.min(1, r.c.compro / r.c.escribio), fuente: "numeros", escribio: r.c.escribio, compro: r.c.compro };
    if (S.negocio.tasa > 0) return { tasa: S.negocio.tasa, fuente: "manual" };
    return null;
  }
  function textoTasa(t) {
    if (!t) return "sin dato";
    if (t.fuente === "numeros") return t.compro + " de cada " + t.escribio + " que te escribieron (de Mis números)";
    var de10 = t.tasa * 10;
    return (de10 < 1 ? "menos de 1" : decimal(de10)) + " de cada 10 (lo que nos dijiste)";
  }
  /* Color de un anuncio. Se calcula solo contra la ganancia del negocio (no contra promedios de internet).
   * Costo de un cliente = costo por mensaje ÷ (compran ÷ escriben). */
  function evaluar(r, prev) {
    var o = { freq: null, cpm: null, costoCliente: null, ratio: null, color: null, avisos: [] };
    if (r.alcance > 0 && r.impresiones > 0) o.freq = r.impresiones / r.alcance;
    if (r.impresiones > 0 && r.gasto != null) o.cpm = r.gasto / r.impresiones * 1000;
    var mensajes = r.tipo === "mensajes" || (r.tipo === "resultados" && r.buscaMensajes !== "no");
    if (r.cpr > 0 && r.tasa > 0) { o.costoCliente = r.cpr / r.tasa; o.ratio = r.ganancia > 0 ? o.costoCliente / r.ganancia : null; }
    if (!mensajes) {
      // [Aprobado por el dueño 2026-12-09] Con un objetivo que no busca mensajes no se puede medir el costo de un cliente: se muestra el aviso como resultado.
      o.color = "objetivo"; o.avisos.push("objetivo"); o.costoCliente = null; o.ratio = null;
    } else {
      // Aprobado por el dueño 2026-12-09: con 7 días o más sin cambios se juzga con los mensajes que tenga (sin mínimo de 50).
      if (r.dias === "menos7" || o.ratio == null) o.color = "espera";
      else if (o.ratio < 0.5) o.color = "verde";
      else if (o.ratio <= 1) o.color = "amarillo";
      else o.color = "rojo";
      // [Aprobado por el dueño 2026-12-09] "Trae mensajes pero casi nadie compra": el color sale amarillo o rojo,
      // pero cada mensaje cuesta menos de la mitad de la ganancia (el anuncio no es lo caro, lo caro es que pocos compran).
      if ((o.color === "amarillo" || o.color === "rojo") && r.cpr < r.ganancia / 2) o.avisos.push("sinVentas");
    }
    // [Aprobado por el dueño 2026-12-09] "Ya cansó": contra su revisión anterior, cada persona lo vio más veces y cada resultado salió más caro.
    if (prev && o.freq && prev.freq && o.freq > prev.freq && r.cpr > prev.cpr) o.avisos.push("cansado");
    if (r.iphone === "si") o.avisos.push("iphone");
    return o;
  }
  // Ángulo de la aguja: -90 (izquierda, rojo) a 90 (derecha, verde).
  function anguloAguja(rev) {
    if (rev.color === "objetivo") return -70;
    if (rev.ratio == null) return 0;
    var r = rev.ratio;
    if (r <= 0.5) return 90 - (r / 0.5) * 60;
    if (r <= 1) return 30 - ((r - 0.5) / 0.5) * 60;
    return -30 - Math.min(1, (r - 1)) * 60;
  }
  function campana(id) { return S.campanas.find(function (c) { return c.id === id; }); }
  function ultimaRev(c) { return c.revisiones.length ? c.revisiones[c.revisiones.length - 1] : null; }
  // Una revisión por semana (la última de cada semana) para la gráfica.
  function porSemana(c) {
    var m = {}, orden = [];
    c.revisiones.forEach(function (r) { var k = lunes(r.date); if (!m[k]) orden.push(k); m[k] = r; });
    orden.sort();
    return orden.map(function (k) { return { semana: k, rev: m[k] }; });
  }
  function tendencia(c) {
    var s = porSemana(c).filter(function (x) { return x.rev.costoCliente != null; });
    if (s.length < 2) return null;
    var a = s[s.length - 2].rev.costoCliente, b = s[s.length - 1].rev.costoCliente;
    if (b < a * 0.97) return { flecha: "↘", texto: "Mejora", cls: "v" };
    if (b > a * 1.03) return { flecha: "↗", texto: "Empeora", cls: "r" };
    return { flecha: "→", texto: "Igual", cls: "muted" };
  }
  function dosSemanasRojo(c) {
    var s = porSemana(c);
    return s.length >= 2 && s[s.length - 1].rev.color === "rojo" && s[s.length - 2].rev.color === "rojo";
  }
  function pasosAnuncio(d) {
    var p = d.base.slice();
    if (d.v.tipo === "resultados") p.splice(p.indexOf("tipo") + 1, 0, "buscamsj");
    return p;
  }

  /* ---------- Ideas y carrusel ---------- */
  function idea(n) { return K.ideas.find(function (i) { return i.n === n; }); }
  function grupo(id) { return K.grupos.find(function (g) { return g.id === id; }); }
  function tipoCar(id) { return K.carrusel.tipos.find(function (t) { return t.id === id; }); }
  function avisoIdea(n) { var a = K.avisos.find(function (x) { return x.ideas.indexOf(n) >= 0; }); return a ? a.texto : ""; }
  function ideaDelDia() {
    var base = ((dias("2026-01-01", hoy()) % 60) + 60) % 60;
    for (var k = 0; k < 60; k++) { var i = K.ideas[(base + k) % 60]; if (!S.ideasHechas[i.n]) return i; }
    return K.ideas[base];
  }
  function cta(accion) { var a = K.carrusel.acciones.find(function (x) { return x.id === accion; }); return a ? a.cta : ""; }
  function llenarCar(s, d) {
    return String(s || "").split("{tema}").join(d.tema || "").split("{quien}").join(d.quien || "").split("{cta}").join(cta(d.accion));
  }
  function pasosCar(d) {
    var p = ["tipo", "tema", "quien", "accion"], t = d.tipo ? tipoCar(d.tipo) : null;
    if (t) t.laminas.forEach(function (_, i) { p.push(i); });
    p.push("listo");
    return p;
  }
  function descripcionPost(d) {
    var t = tipoCar(d.tipo), r = d.resp;
    return [r[0], r[t.resumen], r[r.length - 1]].filter(function (x) { return x && x.trim(); }).join("\n\n");
  }
  function textoCarrusel(d) {
    var t = tipoCar(d.tipo);
    return t.laminas.map(function (l, i) { return "Lámina " + (i + 1) + " (" + l.t + "): " + (d.resp[i] || ""); }).join("\n") +
      "\n\nDescripción del post:\n" + descripcionPost(d);
  }

  /* ---------- Navegación ---------- */
  var TABS = [
    { id: "hoy", nombre: "Hoy toca", emoji: "🔥", sub: [["hoy", "Hoy toca"]] },
    { id: "vender", nombre: "Vender", emoji: "💬", sub: [["prospectos", "Mis prospectos"], ["respuestas", "Respuestas listas"]] },
    { id: "contenido", nombre: "Contenido", emoji: "💡", sub: [["ideas", "Inspírate"], ["carrusel", "Crea tu carrusel"]] },
    { id: "campanas", nombre: "Campañas", emoji: "📈", sub: [["campanas", "Cómo van mis campañas"], ["anuncio", "Revisa tu anuncio"]] },
    { id: "negocio", nombre: "Mi negocio", emoji: "🚦", sub: [["numeros", "Mis números"], ["semaforo", "Semáforo"]] }
  ];
  function tabDe(r) {
    if (r === "inicio") return TABS[4];
    return TABS.find(function (t) { return t.sub.some(function (s) { return s[0] === r; }); }) || null;
  }
  var ruta = "hoy", estado = { filtro: "activos", busca: "", periodo: "semana", respPara: "", grupoIdea: "todas", ultima: {}, confeti: false, anuncioVer: null, progAntes: 0, ocupado: false };
  var vistas = {};
  function ir(r) { if (("#/" + r) === location.hash) render(); else location.hash = "#/" + r; }
  function render() {
    var h = (location.hash || "").replace(/^#\/?/, "") || "";
    if (!h) h = S.semaforos.length || S.prospects.length ? "hoy" : "inicio";
    if (!vistas[h]) h = "hoy";
    ruta = h;
    var tab = tabDe(h);
    if (tab) estado.ultima[tab.id] = h;
    document.querySelectorAll(".tabs button").forEach(function (b) { b.classList.toggle("on", !!tab && b.dataset.tab === tab.id); });
    $("#app-title").textContent = tab ? tab.nombre : h === "ajustes" ? "Ajustes" : C.APP_NAME;
    $("#app-logo").textContent = tab ? tab.emoji : "⚙️";
    var seg = "";
    if (tab && tab.sub.length > 1) {
      seg = '<nav class="seg" aria-label="' + esc(tab.nombre) + '">' + tab.sub.map(function (s) {
        return '<a href="#/' + s[0] + '" class="' + (s[0] === h || (h === "inicio" && s[0] === "semaforo") ? "on" : "") + '">' + esc(s[1]) + "</a>";
      }).join("") + "</nav>";
    }
    var main = $("#view");
    main.innerHTML = seg + vistas[h]();
    animar(main);
    var f = main.querySelector("[data-autofocus]");
    if (f) { try { f.focus({ preventScroll: true }); var n = f.value.length; if (f.setSelectionRange && f.type !== "number") f.setSelectionRange(n, n); } catch (e) { } }
    actualizarBadge();
    if (estado.confeti) { estado.confeti = false; confeti(); }
  }
  window.addEventListener("hashchange", function () { render(); window.scrollTo(0, 0); });

  /* ---------- Animaciones ---------- */
  function animar(root) {
    var ws = root.querySelectorAll("[data-w]"), luces = root.querySelectorAll("[data-luz]"), ag = root.querySelector("[data-rot]");
    var hacer = function () {
      ws.forEach(function (el, i) { if (!reducido) el.style.transitionDelay = (i * 0.08) + "s"; el.style.width = el.dataset.w + "%"; });
      luces.forEach(function (el, i) { if (reducido) el.classList.add("on"); else setTimeout(function () { el.classList.add("on"); }, 200 + 280 * i); });
      if (ag) ag.style.transform = "rotate(" + ag.dataset.rot + "deg)";
    };
    if (reducido) hacer(); else requestAnimationFrame(function () { requestAnimationFrame(hacer); });
  }
  function confeti() {
    if (reducido) return;
    var c = document.createElement("div"); c.className = "conf"; c.setAttribute("aria-hidden", "true");
    var col = ["#7C3AED", "#2563EB", "#22C55E", "#F5B70B", "#EF4444"];
    for (var i = 0; i < 40; i++) {
      var e = document.createElement("i");
      e.style.left = (Math.random() * 100) + "%"; e.style.background = col[i % 5];
      e.style.animation = "caer " + (1.4 + Math.random() * 1.2) + "s ease-in " + (Math.random() * 0.6) + "s forwards";
      c.appendChild(e);
    }
    document.body.appendChild(c);
    setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 3400);
  }

  /* ---------- Piezas de vista ---------- */
  function vacioHtml(emoji, texto, boton) {
    return '<div class="vacio"><div class="vacio-ico">' + emoji + '</div><p>' + esc(texto) + "</p>" + (boton || "") + "</div>";
  }
  function barra(pct, desde, cls) {
    return '<div class="prog' + (cls ? " " + cls : "") + '"><i style="width:' + (desde || 0) + '%" data-w="' + Math.round(pct) + '"></i></div>';
  }
  function tarjetaProspecto(p, extra, sub) {
    var col = colorPaso(p);
    return '<div class="pros c-' + col + '"><button class="pros-abrir" data-action="ver" data-id="' + p.id + '"><span class="av av-' + col + '">' + esc(iniciales(p.name)) + '</span><span class="t"><b>' + esc(p.name) + "</b>" +
      (sub ? "<small>" + sub + "</small>" : "") + "</span></button>" + (extra || "") + "</div>";
  }
  function botonWa(p, accion) {
    return '<button class="wa-btn" data-action="' + accion + '" data-id="' + p.id + '" aria-label="Abrir WhatsApp de ' + esc(p.name) + '">' + ico("wa") + "</button>";
  }
  function firma() { return '<p class="firma">' + esc(C.APP_NAME) + " · ro.void · v1.1</p>"; }

  /* ---------- Vistas: inicio y Hoy toca ---------- */
  vistas.inicio = function () {
    return '<h2>Hola 👋</h2><p class="sub">Esta app te ayuda a darle orden a tus ventas por WhatsApp: a quién escribirle hoy, qué contestar y en qué paso se te va la gente.</p>' +
      '<div class="card destacado"><div class="semaf chica"><span class="f-r" data-luz></span><span class="f-a" data-luz></span><span class="f-v" data-luz></span></div><h3>Empieza con tu Semáforo</h3><p>15 preguntas sobre 5 áreas de tu marketing. Al final ves qué está en rojo, en amarillo y en verde, y tu primera tarea.</p>' +
      '<p class="muted small">No te pedimos ningún dato para verlo 🔒</p><button class="btn full" data-action="sem-empezar">Hacer mi Semáforo</button></div>' +
      '<div class="card borde"><p>¿Prefieres empezar por tus prospectos?</p><button class="btn sec full" data-go="prospectos">Ir a Mis prospectos</button></div>' +
      firma();
  };

  vistas.hoy = function () {
    var lista = tocaHoy(), h = hoy(), html = "";
    html += '<p class="sub fecha">' + esc(larga(h)) + "</p>";
    var n = racha(), set = {};
    S.actividad.forEach(function (d) { set[d] = 1; });
    var cuadros = "";
    for (var i = 6; i >= 0; i--) cuadros += '<i class="' + (set[sumar(h, -i)] ? "on" : "") + '"></i>';
    html += '<div class="racha"><div class="num' + (n ? " pulso" : "") + '">🔥 ' + n + '</div><div class="small">' + (n ? esc(T.racha.titulo) : esc(T.racha.cero)) + '<div class="dias" aria-hidden="true">' + cuadros + "</div></div></div>";

    var u = ultimoSem();
    if (!u) html += '<div class="aviso">🚦 Aún no haces tu Semáforo. <a href="#/semaforo">Hazlo aquí</a>, son 15 preguntas.</div>';
    else if (dias(u.date, h) >= 30) html += '<div class="aviso">🚦 Ya pasó un mes desde tu último Semáforo. <a href="#/semaforo">Repítelo</a> para ver tu avance.</div>';

    if (!S.prospects.length) {
      html += vacioHtml("📝", T.vacioHoy, '<button class="btn full" data-action="nuevo">＋ Anotar a alguien</button>');
    } else if (!lista.length) {
      html += vacioHtml("✅", "Hoy no tienes seguimientos pendientes.", '<p class="small muted">Cuando cotices algo, la app te pone el seguimiento a los 2 y a los 5 días.</p>');
    } else {
      html += '<p class="sub" style="margin-bottom:8px">' + lista.length + (lista.length === 1 ? " persona espera" : " personas esperan") + " tu mensaje 👇</p>";
      html += lista.map(function (p) {
        var atras = p.next < h;
        var sub = emojiSeguimiento(p) + " " + esc(tipoSeguimiento(p)) + (atras ? " · " + esc(relativa(p.next)) : "") + (p.wants ? " · " + esc(p.wants) : "");
        var msg = mensajeSeguimiento(p);
        return '<div class="pros-bloque">' + tarjetaProspecto(p, botonWa(p, "hoy-wa"), sub) +
          (msg ? '<p class="small msg">' + marcarHuecos(msg) + "</p>" : "") +
          '<div class="fila"><button class="btn sec chico" data-action="hoy-listo" data-id="' + p.id + '">✓ Ya le escribí</button></div></div>';
      }).join("");
    }

    var idd = ideaDelDia();
    html += '<div class="card idea-dia"><span class="chip">💡 Idea del día</span><p class="idea-txt">' + esc(idd.idea) + '</p><p class="small muted">Ej.: ' + esc(idd.ej) + "</p>" +
      '<div class="fila"><button class="btn chico" data-action="idea-carrusel" data-n="' + idd.n + '">Hazla carrusel</button><button class="btn lin chico" data-go="ideas">Ver más ideas</button></div></div>';

    if (u) {
      var rs = rojos(u), w = semanaDe(u);
      if (rs.length) html += '<h3>🎯 Tu tarea de esta semana</h3><div class="card">' + rs.map(function (a) { return tareaHtml(u, a, w, false); }).join("") + "</div>";
    }

    var proximos = S.prospects.filter(function (p) { return activo(p) && p.next && p.next > h; })
      .sort(function (a, b) { return a.next < b.next ? -1 : 1; }).slice(0, 5);
    if (proximos.length) {
      html += "<h3>Próximos días</h3>" + proximos.map(function (p) {
        return tarjetaProspecto(p, '<span class="chip">' + esc(relativa(p.next)) + "</span>", esc(tipoSeguimiento(p)));
      }).join("");
    }
    if (S.prospects.length) html += '<button class="btn full" data-action="nuevo" style="margin-top:14px">＋ Anotar a alguien que me escribió</button>';
    return html;
  };

  function tareaHtml(sem, a, k, marcarActual) {
    var key = a.id + "-" + k, hecha = sem.done && sem.done[key];
    return '<label class="tarea' + (hecha ? " hecha" : "") + (marcarActual ? " actual" : "") + '"><input type="checkbox" data-action="tarea" data-sem="' + sem.id + '" data-k="' + key + '"' + (hecha ? " checked" : "") +
      '><span><span class="area-tag">' + esc(T.emojiArea[a.id] || "") + " " + esc(nombreArea(a)) + " · semana " + (k + 1) + "</span><br>" + esc(a.tareas[k]) + "</span></label>";
  }

  /* ---------- Vender ---------- */
  vistas.prospectos = function () {
    var f = estado.filtro, b = estado.busca.toLowerCase();
    var lista = S.prospects.filter(function (p) {
      if (f === "activos" && !activo(p)) return false;
      if (f === "compraron" && p.step !== "compro") return false;
      if (f === "perdidos" && !p.lost) return false;
      if (b && (p.name + " " + p.wants + " " + p.phone).toLowerCase().indexOf(b) < 0) return false;
      return true;
    });
    var cuenta = function (fn) { return S.prospects.filter(fn).length; };
    var html = '<p class="sub">Anota a cada persona que te escribe. Toma 5 segundos.</p>' +
      '<button class="btn full" data-action="nuevo">＋ Anotar a alguien</button>';
    if (!S.prospects.length) return html + vacioHtml("📝", T.vacioHoy, "");
    html += '<div class="filtros">' +
      filtroBtn("activos", "En proceso", cuenta(activo)) +
      filtroBtn("compraron", "🎉 Compraron", cuenta(function (p) { return p.step === "compro"; })) +
      filtroBtn("perdidos", "No contestaron", cuenta(function (p) { return p.lost; })) +
      filtroBtn("todos", "Todos", S.prospects.length) + "</div>";
    if (S.prospects.length > 6) html += '<input type="search" placeholder="Buscar por nombre" data-action="buscar" value="' + esc(estado.busca) + '" aria-label="Buscar">';
    html += '<p class="leyenda-pasos small muted"><i class="c-morado"></i>Escribió <i class="c-amarillo"></i>Cotizó <i class="c-azul"></i>Cita <i class="c-verde"></i>Compró <i class="c-rojo"></i>No contestó</p>';
    if (!lista.length) html += vacioHtml("🔍", "No hay nadie en esta lista.", "");
    html += lista.map(function (p) {
      var estadoTxt = p.lost ? "No contestó (" + NOMBRE_PASO[p.lostStep] + ")" : NOMBRE_PASO[p.step];
      var sig = activo(p) && p.next ? (p.next <= hoy() ? "Toca hoy" : relativa(p.next)) : "";
      return tarjetaProspecto(p, sig ? '<span class="chip">' + esc(sig) + "</span>" : "", esc(estadoTxt) + (p.wants ? " · " + esc(p.wants) : ""));
    }).join("");
    return html;
  };
  function filtroBtn(id, txt, n) {
    return '<button class="paso' + (estado.filtro === id ? " on" : "") + '" data-action="filtro" data-f="' + id + '">' + esc(txt) + ' <span class="mono">' + n + "</span></button>";
  }

  vistas.respuestas = function () {
    var st = S.settings, html = '<p class="sub">Toca una respuesta para copiarla y mandarla. Lo que está entre corchetes lo ajustas tú.</p>';
    if (!st.owner || !st.business) html += '<div class="aviso">Pon tu nombre y el de tu negocio una sola vez para que se llenen solos. <a href="#/ajustes">Configurar</a></div>';
    html += '<label class="campo"><span>¿Para quién es?</span><select data-action="resp-para"><option value="">Nadie en particular</option>' +
      S.prospects.filter(function (p) { return !p.lost; }).map(function (p) {
        return '<option value="' + p.id + '"' + (estado.respPara === p.id ? " selected" : "") + ">" + esc(p.name) + (p.wants ? " · " + esc(p.wants) : "") + "</option>";
      }).join("") + "</select></label>";
    html += '<details class="ruta card"><summary>🧭 La ruta de una venta por WhatsApp</summary><ol>' + T.ruta.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ol></details>";
    var p = estado.respPara ? prospecto(estado.respPara) : null;
    html += T.respuestas.map(function (r) {
      var t = llenar(plantilla(r.id), p);
      return '<div class="resp"><div class="mom">' + esc(r.momento) + (S.templates[r.id] ? '<span class="mio">mi versión</span>' : "") + '</div><div class="txt">' + marcarHuecos(t) + '</div>' +
        '<div class="tip">💡 <b>Tip de Roberto:</b> ' + esc(r.tip) + "</div>" +
        '<div class="fila acciones"><button class="btn chico" data-action="resp-abrir" data-r="' + r.id + '">Usar</button></div></div>';
    }).join("");
    return html;
  };

  /* ---------- Contenido: Inspírate ---------- */
  vistas.ideas = function () {
    var hechas = Object.keys(S.ideasHechas).length, g = estado.grupoIdea;
    var html = '<p class="sub">60 ideas para publicar. Toca "Hazla carrusel" y la app te ayuda a armarla.</p>' +
      '<div class="card"><div class="lab"><span>✅ Llevas <b>' + hechas + "</b> de 60</span><span class=\"mono small\">" + Math.round(hechas / 60 * 100) + "%</span></div>" + barra(hechas / 60 * 100) + "</div>";
    html += '<div class="filtros">' + [["todas", "Todas"]].concat(K.grupos.map(function (x) { return [x.id, x.nombre]; })).concat([["hechas", "✅ Ya hechas"]]).map(function (f) {
      return '<button class="paso' + (g === f[0] ? " on" : "") + '" data-action="grupo-idea" data-g="' + f[0] + '">' + esc(f[1]) + "</button>";
    }).join("") + "</div>";
    var lista = K.ideas.filter(function (i) {
      if (g === "todas") return true;
      if (g === "hechas") return !!S.ideasHechas[i.n];
      return i.g === g;
    });
    if (!lista.length) html += vacioHtml("💡", "Todavía no marcas ninguna idea como hecha.", '<button class="btn sec" data-action="grupo-idea" data-g="todas">Ver todas las ideas</button>');
    html += lista.map(ideaCard).join("");
    return html;
  };
  function ideaCard(i) {
    var hecha = !!S.ideasHechas[i.n], t = tipoCar(i.tipo), av = avisoIdea(i.n);
    return '<div class="card idea' + (hecha ? " hecha" : "") + '"><div class="lab"><span class="area-tag">' + esc(grupo(i.g).nombre) + '</span><span class="mono small muted">#' + i.n + "</span></div>" +
      '<p class="idea-txt">' + esc(i.idea) + '</p><p class="small muted">Ej.: ' + esc(i.ej) + "</p>" +
      '<span class="chip">' + esc(t.emoji + " " + t.nombre) + "</span>" +
      (av ? '<p class="aviso-chico">⚠️ ' + esc(av) + "</p>" : "") +
      '<div class="fila" style="margin-top:10px"><button class="btn chico" data-action="idea-carrusel" data-n="' + i.n + '">Hazla carrusel</button>' +
      '<button class="btn chico ' + (hecha ? "ok" : "lin") + '" data-action="idea-hecha" data-n="' + i.n + '" aria-pressed="' + hecha + '">' + (hecha ? "Ya la hice ✅" : "Marcar: ya la hice") + "</button></div></div>";
  }

  /* ---------- Contenido: Crea tu carrusel ---------- */
  vistas.carrusel = function () {
    var d = S.carruselDraft;
    if (d) return vistaCarruselPaso(d);
    var html = '<p class="sub">Contesta unas preguntas cortas y la app te arma las láminas, la descripción del post y la llamada final.</p>' +
      '<div class="card destacado"><div class="big-emoji">🎠</div><h3>Crea tu carrusel</h3><p class="small">Una pregunta por pantalla. Tardas unos 5 minutos.</p><button class="btn full" data-action="car-empezar">Empezar</button></div>' +
      reglasHtml();
    if (S.carruseles.length) {
      html += "<h3>Mis carruseles</h3>" + S.carruseles.slice().reverse().map(function (c) {
        var t = tipoCar(c.tipo);
        return '<button class="fila-item" data-action="car-ver" data-id="' + c.id + '"><span class="em">' + t.emoji + '</span><span class="t"><b>' + esc(c.resp[0] || t.nombre) + "</b><small>" + esc(t.nombre) + " · " + esc(corta(c.date)) + "</small></span><span class=\"flecha\">›</span></button>";
      }).join("");
    } else {
      html += vacioHtml("🎠", "Aquí vas a ver los carruseles que armes.", '<button class="btn sec" data-go="ideas">Buscar una idea</button>');
    }
    return html;
  };
  function reglasHtml() {
    return '<div class="reglas">' + K.carrusel.reglas.map(function (r) { return "<span>✔ " + esc(r) + "</span>"; }).join("") + "</div>";
  }
  function vistaCarruselPaso(d) {
    var pasos = pasosCar(d), p = pasos[d.i], total = pasos.length - 1, html = "";
    var pct = Math.round(d.i / total * 100);
    html += '<div class="paso-top"><span class="small muted">' + (p === "listo" ? "¡Listo!" : "Paso " + (d.i + 1) + " de " + total) + "</span>" +
      '<button class="btn lin chico" data-action="car-salir">Salir</button></div>' + barra(pct, estado.progAntes);
    estado.progAntes = pct;
    var CP = K.carrusel.preguntas;
    if (p === "tipo") {
      html += '<p class="preg">¿Qué tipo de carrusel quieres?</p>' + K.carrusel.tipos.map(function (t) {
        return '<button class="op' + (d.tipo === t.id ? " sel" : "") + '" data-action="car-tipo" data-t="' + t.id + '"><span class="em">' + t.emoji + '</span><span><b>' + esc(t.nombre) + '</b><small>' + esc(t.desc) + " · " + t.laminas.length + ' láminas</small></span><span class="ok">✔</span></button>';
      }).join("");
    } else if (p === "tema" || p === "quien") {
      var ej = p === "tema" ? K.carrusel.ejemplos.tema : K.carrusel.ejemplos.quien;
      var id = d.ideaN ? idea(d.ideaN) : null;
      html += '<p class="preg">' + esc(CP[p]) + "</p>" +
        '<form data-form="car-campo" data-k="' + p + '"><input type="text" name="v" value="' + esc(d[p] || "") + '" placeholder="Ej.: ' + esc(ej) + '" data-autofocus autocomplete="off" required>' +
        (p === "tema" && id ? '<p class="ejemplo">💡 Viene de la idea #' + id.n + '. Escríbela con tus palabras, para tu negocio. Ejemplo: "' + esc(id.ej) + '"</p>' : '<p class="ejemplo">Ejemplo: ' + esc(ej) + "</p>") +
        navCar(d) + "</form>";
    } else if (p === "accion") {
      html += '<p class="preg">' + esc(CP.accion) + "</p>" + K.carrusel.acciones.map(function (a) {
        return '<button class="op' + (d.accion === a.id ? " sel" : "") + '" data-action="car-accion" data-a="' + a.id + '"><span class="em">' + a.emoji + "</span>" + esc(a.nombre) + '<span class="ok">✔</span></button>';
      }).join("") + navCar(d, true);
    } else if (typeof p === "number") {
      var t = tipoCar(d.tipo), l = t.laminas[p];
      var val = d.resp[p] != null ? d.resp[p] : llenarCar(l.pre || "", d);
      var np = palabras(val), max = K.carrusel.maxPalabras;
      html += '<span class="chip">' + t.emoji + " Lámina " + (p + 1) + " de " + t.laminas.length + " · " + esc(l.t) + "</span>" +
        '<p class="preg">' + esc(l.q) + "</p>" +
        (p === 0 ? '<p class="small muted">Ya la armamos con tus respuestas. Corrígela para que se lea natural.</p>' : "") +
        '<form data-form="car-lamina" data-l="' + p + '"><textarea name="v" rows="3" data-autofocus data-action="contar-palabras" required>' + esc(val) + "</textarea>" +
        '<p class="contador small ' + (np > max ? "r" : "muted") + '" id="contador">' + np + " / " + max + " palabras" + (np > max ? " · Quítale algunas" : "") + "</p>" +
        '<p class="ejemplo">Ejemplo: ' + esc(l.ej) + "</p>" + navCar(d) + "</form>" +
        '<p class="reglas-linea small muted">✔ Una idea por lámina · ✔ Máximo 20 palabras</p>';
    } else {
      html += vistaCarruselListo(d);
    }
    return html;
  }
  function navCar(d, sinSiguiente) {
    return '<div class="fila nav-wiz">' + (d.i > 0 ? '<button class="btn sec" type="button" data-action="car-atras">← Atrás</button>' : "") +
      (sinSiguiente ? "" : '<button class="btn" type="submit">Siguiente →</button>') + "</div>";
  }
  function carruselHtml(d) {
    var t = tipoCar(d.tipo), max = K.carrusel.maxPalabras;
    return '<div class="laminas">' + t.laminas.map(function (l, i) {
      var np = palabras(d.resp[i]);
      return '<div class="lamina' + (i === 0 ? " portada" : "") + '"><span class="num">' + (i + 1) + '</span><span class="area-tag">' + esc(l.t) + "</span><p>" + esc(d.resp[i] || "") + "</p>" +
        (np > max ? '<p class="small r">⚠️ ' + np + " palabras: mejor quítale algunas.</p>" : "") + "</div>";
    }).join("") + "</div>" +
      '<h3>Descripción del post</h3><div class="card"><p class="pre">' + esc(descripcionPost(d)) + "</p></div>";
  }
  function vistaCarruselListo(d) {
    var html = '<h2 style="text-align:center">¡Tu carrusel está listo! 🎉</h2><p class="sub" style="text-align:center">Cópialo y pásalo a tus láminas en Canva o en tu app de diseño.</p>';
    html += '<button class="btn full" data-action="car-copiar">' + ico("copiar") + " Copiar todo</button>";
    html += carruselHtml(d) + reglasHtml();
    if (d.ideaN && !S.ideasHechas[d.ideaN]) html += '<button class="btn sec full" data-action="idea-hecha" data-n="' + d.ideaN + '" data-volver="1">Marcar la idea #' + d.ideaN + " como hecha ✅</button>";
    html += '<div class="fila" style="margin-top:10px"><button class="btn sec" data-action="car-atras">← Corregir</button><button class="btn" data-action="car-terminar">Terminar</button></div>';
    return html;
  }

  /* ---------- Campañas ---------- */
  vistas.campanas = function () {
    var html = '<p class="sub">Cada vez que revisas un anuncio, aquí se guarda. Ves si cada cliente te cuesta más o menos que antes.</p>';
    if (!S.campanas.length) {
      return html + vacioHtml("📈", "Revisa tu primer anuncio y aquí verás cómo va 👇", '<button class="btn" data-go="anuncio">Revisar mi anuncio</button>');
    }
    html += S.campanas.slice().sort(function (a, b) { var x = ultimaRev(a), y = ultimaRev(b); return (y ? y.date : "") < (x ? x.date : "") ? -1 : 1; }).map(campanaCard).join("");
    html += '<button class="btn full" data-go="anuncio" style="margin-top:10px">🔍 Revisar un anuncio</button>';
    return html;
  };
  function campanaCard(c) {
    var u = ultimaRev(c), col = u ? A.colores[u.color] : null, tend = tendencia(c);
    var html = '<div class="card camp"><div class="lab"><b class="camp-nom">' + esc(c.nombre) + "</b>" + (col ? '<span class="sem-chip s-' + u.color + '">' + col.emoji + " " + esc(col.nombre) + "</span>" : "") + "</div>" +
      '<p class="small muted">' + c.revisiones.length + (c.revisiones.length === 1 ? " revisión" : " revisiones") + (u ? " · última: " + esc(relativa(u.date)) : "") +
      (tend ? ' · <span class="' + tend.cls + '">' + tend.flecha + " " + tend.texto + "</span>" : "") + "</p>";
    html += grafica(c);
    if (dosSemanasRojo(c)) html += '<div class="alerta">🔴 <span>' + esc(T.campanas.dosSemanasRojo) + '.</span></div><button class="btn wa full" data-action="roberto" data-msg="campana" data-c="' + c.id + '">' + esc(A.botonRoberto) + "</button>";
    if (u && u.avisos.indexOf("cansado") >= 0) html += '<div class="alerta amarilla">😴 <span>' + esc(T.campanas.cansada) + ".</span></div>";
    html += '<div class="fila" style="margin-top:10px"><button class="btn chico" data-action="an-empezar" data-c="' + c.id + '">Revisarla otra vez</button><button class="btn lin chico" data-action="camp-ver" data-c="' + c.id + '">Ver revisiones</button></div></div>';
    return html;
  }
  // Gráfica: lo que cuesta un cliente, semana a semana. Líneas guía: tu ganancia y la mitad de tu ganancia.
  function grafica(c) {
    var s = porSemana(c).filter(function (x) { return x.rev.costoCliente != null; });
    if (s.length < 2) return '<p class="small muted grafica-vacia">📊 ' + (s.length ? "Revísala otra vez la próxima semana para ver la gráfica." : "Aún no hay un costo por cliente para graficar.") + "</p>";
    var W = 300, H = 130, pl = 8, pr = 8, pt = 12, pb = 22;
    var gan = s[s.length - 1].rev.ganancia || 0;
    var max = Math.max(gan * 1.15, Math.max.apply(null, s.map(function (x) { return x.rev.costoCliente; })) * 1.1, 1);
    var X = function (i) { return pl + (W - pl - pr) * (s.length === 1 ? 0.5 : i / (s.length - 1)); };
    var Y = function (v) { return pt + (H - pt - pb) * (1 - Math.min(v, max) / max); };
    var pts = s.map(function (x, i) { return X(i).toFixed(1) + "," + Y(x.rev.costoCliente).toFixed(1); }).join(" ");
    var colores = { verde: "#22C55E", amarillo: "#F5B70B", rojo: "#EF4444", espera: "#9CA3AF", objetivo: "#EF4444" };
    var svg = '<svg class="grafica" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Lo que cuesta un cliente cada semana">';
    if (gan) {
      svg += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(gan) + '" y2="' + Y(gan) + '" stroke="#EF4444" stroke-dasharray="4 4" stroke-width="1"/>' +
        '<text x="' + (W - pr) + '" y="' + (Y(gan) - 3) + '" text-anchor="end" class="g-et" fill="#FCA5A5">tu ganancia ' + esc(dinero(gan)) + "</text>" +
        '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(gan / 2) + '" y2="' + Y(gan / 2) + '" stroke="#22C55E" stroke-dasharray="4 4" stroke-width="1"/>' +
        '<text x="' + (W - pr) + '" y="' + (Y(gan / 2) - 3) + '" text-anchor="end" class="g-et" fill="#86EFAC">la mitad</text>';
    }
    svg += '<polyline points="' + pts + '" fill="none" stroke="#A78BFA" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
    s.forEach(function (x, i) {
      svg += '<circle cx="' + X(i) + '" cy="' + Y(x.rev.costoCliente) + '" r="5" fill="' + (colores[x.rev.color] || "#9CA3AF") + '" stroke="#27272F" stroke-width="2"/>' +
        '<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? "start" : i === s.length - 1 ? "end" : "middle") + '" class="g-et" fill="#9CA3AF">' + esc(corta(x.semana)) + "</text>";
    });
    svg += "</svg>";
    var ult = s[s.length - 1].rev.costoCliente;
    return '<div class="grafica-caja"><p class="small">Un cliente te cuesta hoy <b>' + esc(dinero(ult)) + "</b></p>" + svg + "</div>";
  }

  /* ---------- Revisa tu anuncio ---------- */
  vistas.anuncio = function () {
    if (S.anuncioDraft) return vistaAnuncioPaso(S.anuncioDraft);
    if (estado.anuncioVer) {
      var c = campana(estado.anuncioVer.c), r = c && c.revisiones.find(function (x) { return x.id === estado.anuncioVer.r; });
      if (c && r) return vistaAnuncioResultado(c, r);
      estado.anuncioVer = null;
    }
    var ng = S.negocio, t = tasaCompra();
    var html = '<p class="sub">Ten a la mano la captura de tu anuncio. Te pido 5 números y te digo si va bien, con un color.</p>' +
      '<div class="card destacado"><div class="big-emoji">🔍</div><h3>Revisa tu anuncio</h3><p class="small">Sin palabras raras: te decimos dónde viene cada número en tu captura.</p><button class="btn full" data-action="an-empezar">Empezar</button></div>';
    if (ng.ganancia != null) {
      html += '<div class="card"><h3>Tus datos</h3><p class="small">Cobras en promedio <b>' + esc(dinero(ng.ticket)) + "</b> y te quedan <b>" + esc(dinero(ng.ganancia)) + "</b> por venta.</p>" +
        '<p class="small">Te compran: ' + esc(textoTasa(t)) + ".</p>" +
        '<button class="btn lin chico" data-action="an-datos">Cambiar mis datos</button></div>';
    }
    html += '<details class="card glosario"><summary>📖 ¿Qué es cada número?</summary>' +
      // [Aprobado por el dueño 2026-12-09] Glosario en palabras simples (adaptado del borrador del dossier, sección 4).
      "<p><b>Gasto:</b> lo que pagaste por el anuncio.</p>" +
      "<p><b>Resultados:</b> lo que le pediste a Meta que consiguiera. Si quieres que te escriban, debe decir \"Conversaciones con mensajes iniciadas\".</p>" +
      "<p><b>Costo por resultado:</b> lo que te costó cada mensaje.</p>" +
      "<p><b>Alcance:</b> cuántas personas distintas lo vieron.</p>" +
      "<p><b>Impresiones:</b> cuántas veces se mostró en total. Una persona puede verlo varias veces.</p>" +
      "<p><b>Costo de un cliente:</b> lo que te cuesta en anuncios cada persona que sí te compra. La app lo calcula con lo que te cuesta cada mensaje y con cuántos te compran.</p></details>";
    return html;
  };

  function vistaAnuncioPaso(d) {
    var pasos = pasosAnuncio(d), p = pasos[d.i], v = d.v, total = pasos.length, html = "";
    var pct = Math.round(d.i / total * 100);
    html += '<div class="paso-top"><span class="small muted">Paso ' + (d.i + 1) + " de " + total + '</span><button class="btn lin chico" data-action="an-salir">Salir</button></div>' + barra(pct, estado.progAntes);
    estado.progAntes = pct;
    var atras = d.i > 0 ? '<button class="btn sec" type="button" data-action="an-atras">← Atrás</button>' : "";
    var nav = function (extra) { return '<div class="fila nav-wiz">' + atras + (extra || "") + '<button class="btn" type="submit">Siguiente →</button></div>'; };
    var campoNum = function (k, val, ph) {
      return '<input type="text" inputmode="decimal" name="v" value="' + esc(val == null ? "" : val) + '" placeholder="' + esc(ph || "") + '" data-autofocus autocomplete="off" class="num-grande">';
    };
    if (p === "ticket" || p === "ganancia") {
      html += '<span class="chip">🧾 Una sola vez</span><p class="preg">' + esc(p === "ticket" ? A.preguntaTicket : A.preguntaGanancia) + "</p>" +
        '<form data-form="an-num" data-k="' + p + '">' + campoNum(p, S.negocio[p], "Ej.: " + (p === "ticket" ? "1,500" : "600")) +
        '<p class="ejemplo">' + (p === "ticket" ? "Un promedio está bien. En pesos." : "Lo que te queda después de pagar lo que te cuesta hacerlo o comprarlo. Más o menos está bien.") + "</p>" + nav() + "</form>";
    } else if (p === "tasa") {
      var opts = [[0.05, "Menos de 1"]];
      for (var k = 1; k <= 10; k++) opts.push([k / 10, String(k)]);
      html += '<span class="chip">🧾 Una sola vez</span><p class="preg">' + esc(A.preguntaTasa) + "</p>" +
        '<div class="rejilla">' + opts.map(function (o) {
          return '<button class="op chico' + (S.negocio.tasa === o[0] ? " sel" : "") + '" data-action="an-tasa" data-v="' + o[0] + '">' + o[1] + "</button>";
        }).join("") + '</div><p class="ejemplo">Cuando tengas más personas anotadas en Mis prospectos, la app lo calcula sola.</p>' +
        '<div class="fila nav-wiz">' + atras + "</div>";
    } else if (p === "campana") {
      html += '<p class="preg">¿Qué campaña vas a revisar?</p>';
      if (S.campanas.length) {
        html += S.campanas.map(function (c) {
          return '<button class="op' + (d.campanaId === c.id ? " sel" : "") + '" data-action="an-camp" data-c="' + c.id + '"><span class="em">📈</span>' + esc(c.nombre) + '<span class="ok">✔</span></button>';
        }).join("") + '<p class="small muted" style="margin-top:14px">O ponle nombre a una nueva:</p>';
      }
      html += '<form data-form="an-camp-nueva"><input type="text" name="v" placeholder="Ej.: Pasteles de diciembre" autocomplete="off"' + (S.campanas.length ? "" : " data-autofocus") + ">" +
        '<p class="ejemplo">Un nombre que tú reconozcas. Así ves cómo va semana a semana.</p>' + nav() + "</form>";
    } else if (p === "dias") {
      html += '<p class="preg">¿Cuántos días lleva tu anuncio sin cambios?</p>' +
        opcion("an-dias", "menos7", "🌱", "Menos de 7 días", v.dias) + opcion("an-dias", "mas7", "🌳", "7 días o más", v.dias) +
        '<p class="ejemplo">Cuenta desde que lo publicaste o desde la última vez que le cambiaste algo.</p><div class="fila nav-wiz">' + atras + "</div>";
    } else if (p === "tipo") {
      html += '<p class="preg">En tu captura, ¿qué dice junto al número de resultados?</p>' + A.tiposResultado.map(function (t) {
        return opcion("an-tipo", t.id, t.id === "mensajes" ? "💬" : t.id === "interaccion" ? "👍" : t.id === "clics" ? "👆" : t.id === "resultados" ? "📋" : "❓", t.nombre, v.tipo);
      }).join("") + '<div class="fila nav-wiz">' + atras + "</div>";
    } else if (p === "buscamsj") {
      html += '<p class="preg">Cuando hiciste el anuncio, ¿elegiste que te mandaran mensajes?</p>' +
        opcion("an-busca", "si", "💬", "Sí, mensajes", v.buscaMensajes) + opcion("an-busca", "no", "👍", "No, otra cosa", v.buscaMensajes) + opcion("an-busca", "nose", "🤷", "No me acuerdo", v.buscaMensajes) +
        '<div class="fila nav-wiz">' + atras + "</div>";
    } else if (A.numeros[p]) {
      var meta = A.numeros[p], preg = meta.pregunta, nombres = meta.nombres;
      if (p === "resultados" && esMensajes(v)) { preg = "¿Cuántas conversaciones te trajo?"; }
      if (p === "cpr" && esMensajes(v)) preg = "¿Cuánto te costó cada conversación?";
      var extra = "";
      if (p === "cpr" && v.gasto > 0 && v.resultados > 0) extra = '<button class="btn lin" type="button" data-action="an-calc">No lo veo: calcúlalo tú</button>';
      if (p === "alcance" || p === "impresiones") extra = '<button class="btn lin" type="button" data-action="an-saltar">No lo veo</button>';
      html += '<span class="chip">' + { gasto: "💸", resultados: "💬", cpr: "🏷️", alcance: "👥", impresiones: "👀" }[p] + " Número " + (["gasto", "resultados", "cpr", "alcance", "impresiones"].indexOf(p) + 1) + " de 5</span>" +
        '<p class="preg">' + esc(preg) + "</p>" +
        '<form data-form="an-num" data-k="' + p + '">' + campoNum(p, v[p], p === "gasto" || p === "cpr" ? "$" : "") +
        '<p class="ejemplo">En tu captura puede decir: ' + nombres.map(function (n) { return "<b>" + esc(n) + "</b>"; }).join(" · ") + "</p>" + nav(extra) + "</form>";
    } else if (p === "iphone") {
      html += '<p class="preg">¿Pagaste el anuncio desde la app de Instagram o Facebook en un iPhone?</p>' +
        opcion("an-iphone", "si", "📱", "Sí", v.iphone) + opcion("an-iphone", "no", "💻", "No", v.iphone) + '<div class="fila nav-wiz">' + atras + "</div>";
    }
    return html;
  }
  function esMensajes(v) { return v.tipo === "mensajes" || (v.tipo === "resultados" && v.buscaMensajes !== "no"); }
  function opcion(accion, val, emoji, texto, actual) {
    return '<button class="op' + (actual === val ? " sel" : "") + '" data-action="' + accion + '" data-v="' + val + '"><span class="em">' + emoji + "</span>" + esc(texto) + '<span class="ok">✔</span></button>';
  }

  function vistaAnuncioResultado(c, r) {
    var col = A.colores[r.color], html = "";
    var cls = { verde: "v", amarillo: "a", rojo: "r", espera: "muted", objetivo: "r" }[r.color];
    html += '<p class="sub" style="text-align:center">' + esc(c.nombre) + " · " + esc(larga(r.date)) + "</p>";
    html += '<div class="medidor' + (r.color === "espera" ? " apagado" : "") + '"><svg viewBox="0 0 220 120" aria-hidden="true">' +
      '<path d="M20 110 A90 90 0 0 1 65 32" stroke="#EF4444" stroke-width="16" fill="none" stroke-linecap="round"/>' +
      '<path d="M72 28 A90 90 0 0 1 148 28" stroke="#F5B70B" stroke-width="16" fill="none"/>' +
      '<path d="M155 32 A90 90 0 0 1 200 110" stroke="#22C55E" stroke-width="16" fill="none" stroke-linecap="round"/>' +
      '<g class="aguja" style="transform:rotate(-90deg)" data-rot="' + anguloAguja(r).toFixed(1) + '"><line x1="110" y1="110" x2="110" y2="38" stroke="#F3F3F5" stroke-width="4" stroke-linecap="round"/></g>' +
      '<circle cx="110" cy="110" r="8" fill="#F3F3F5"/></svg></div>';
    html += '<div class="veredicto ' + cls + '">' + col.emoji + " " + esc(col.nombre) + "</div>";
    if (r.color === "objetivo") {
      html += '<p class="sub centro">' + esc(A.avisos.objetivo) + "</p>";
    } else {
      if (r.costoCliente != null) {
        html += '<p class="sub centro">' + (r.color === "espera" ? "Con los números de hoy, cada cliente te sale en " : "Cada cliente te cuesta ") + '<b class="blanco">' + esc(dinero(r.costoCliente)) + '</b> y te deja <b class="blanco">' + esc(dinero(r.ganancia)) + "</b>.</p>";
      }
      html += '<p class="centro">' + esc(col.texto) + "</p>";
      if (r.color === "espera") html += '<p class="small muted centro">Juzga tu anuncio cuando lleve 7 días sin cambios.</p>';
    }
    html += '<div class="kpis">' +
      kpi("💸 Gastaste", dinero(r.gasto)) +
      kpi(esMensajes(r) ? "💬 Mensajes" : "📋 Resultados", entero(r.resultados)) +
      kpi(esMensajes(r) ? "🏷️ Cada mensaje costó" : "🏷️ Cada resultado costó", dinero(r.cpr)) +
      (r.freq ? kpi("👀 Cada persona lo vio", decimal(r.freq) + (Math.round(r.freq * 10) === 10 ? " vez" : " veces")) : "") +
      (r.cpm != null ? kpi("📢 Cada mil vistas costaron", dinero(r.cpm)) : "") +
      kpi("🛒 Te compran", r.tasa ? (r.tasa * 10 < 1 ? "menos de 1" : decimal(r.tasa * 10)) + " de cada 10" : "–") +
      "</div>";
    if (r.cprCalculado) html += '<p class="small muted">El costo por mensaje lo calculó la app: gasto ÷ resultados.</p>';
    // Avisos
    r.avisos.forEach(function (k) {
      if (k === "objetivo") return;
      var em = { cansado: "😴", sinVentas: "💬", iphone: "📱" }[k];
      html += '<div class="nota">' + em + "<div>" + esc(A.avisos[k]) + "</div></div>";
      if (k === "sinVentas") html += '<button class="btn sec full" data-go="respuestas">Ir a Respuestas listas →</button>';
    });
    if (r.color === "verde") html += '<div class="nota">💡<div>No le muevas. Si lo cambias, empieza de cero.</div></div>';
    if (r.color === "rojo" || r.color === "objetivo") html += '<button class="btn wa full" data-action="roberto" data-msg="anuncio" data-c="' + c.id + '" data-r="' + r.id + '">' + esc(A.botonRoberto) + "</button>" +
      '<p class="small muted centro">Se abre WhatsApp con el mensaje escrito. Adjunta tu captura antes de mandarlo.</p>';
    html += '<div class="fila" style="margin-top:12px"><button class="btn sec" data-go="campanas">📈 Ver cómo va la campaña</button><button class="btn lin" data-action="an-nuevo">Revisar otro anuncio</button></div>';
    return html;
  }
  function kpi(l, v) { return '<div class="kpi"><small>' + l + "</small><b>" + esc(v) + "</b></div>"; }

  /* ---------- Mi negocio: Mis números ---------- */
  vistas.numeros = function () {
    var per = estado.periodo, r = rango(per), res = contar(r.ini, r.fin), c = res.c;
    var html = '<p class="sub">Salen solos de Mis prospectos. No tienes que llenar nada.</p>' +
      '<div class="periodo"><button class="paso' + (per === "semana" ? " on" : "") + '" data-action="periodo" data-p="semana">Esta semana</button>' +
      '<button class="paso' + (per === "mes" ? " on" : "") + '" data-action="periodo" data-p="mes">Este mes</button></div>' +
      '<p class="mono small muted">' + esc(corta(r.ini)) + " al " + esc(corta(r.fin)) + "</p>";
    if (!S.prospects.length) return html + vacioHtml("📊", T.vacioHoy, '<button class="btn" data-action="nuevo">＋ Anotar a alguien</button>');
    var max = Math.max(1, c.escribio, c.cotizo, c.cita, c.compro);
    var filas = [["escribio", "💬 Te escribieron"], ["cotizo", "🧾 Cotizaron"], ["cita", "📅 Tuvieron cita"], ["compro", "🎉 Compraron"]];
    html += '<div class="card embudo">' + filas.map(function (f) {
      return '<div class="paso-emb"><div class="lab"><span>' + f[1] + "</span><b>" + c[f[0]] + "</b></div>" + barra(c[f[0]] / max * 100) + "</div>";
    }).join("");
    var caido = pasoCaido(c);
    if (caido) {
      html += '<div class="alerta">⚠️ <span>Donde más se cae la gente: <b>' + esc(nombreTramo(caido)) + "</b>. De " + caido.base + " que " +
        (caido.de === "escribio" ? "escribieron" : caido.de === "cotizo" ? "cotizaron" : "tuvieron cita") + ", " + caido.llega + " " +
        (caido.a === "cotizo" ? "cotizaron" : caido.a === "cita" ? "tuvieron cita" : "compraron") + " (" + Math.round(caido.conv * 100) + "%).</span></div>" +
        '<button class="btn sec full" data-go="respuestas" style="margin-top:8px">Ver Respuestas listas →</button>';
    }
    html += "</div>";
    if (c.escribio < 3) html += '<div class="card borde"><p class="small">Con pocas personas anotadas, los números todavía no dicen mucho. Sigue anotando a todos los que te escriben.</p></div>';
    var tr = tramos(c).filter(function (t) { return t.base > 0; });
    if (tr.length) {
      html += '<div class="card"><h3>Paso a paso</h3>' + tr.map(function (t) {
        return '<div class="paso-emb"><div class="lab"><span>' + esc(nombreTramo(t)) + '</span><span class="mono">' + Math.round(t.conv * 100) + "%</span></div>" + barra(t.conv * 100, 0, "delgada") + "</div>";
      }).join("") + "</div>";
    }
    var perd = res.perdidos, totPerd = perd.escribio + perd.cotizo + perd.cita;
    if (totPerd) {
      html += '<div class="card"><h3>Dejaron de contestar</h3>' + ["escribio", "cotizo", "cita"].filter(function (k) { return perd[k]; }).map(function (k) {
        return '<div class="lab"><span>Después de: ' + NOMBRE_PASO[k] + '</span><span class="mono">' + perd[k] + "</span></div>";
      }).join("") + "</div>";
    }
    var pu = puenteNumeros();
    if (pu) {
      html += '<div class="card morado"><h3>' + esc(T.puenteTitulo) + "</h3><p>Llevas " + (C.SEMANAS_PUENTE || 3) + " semanas con la gente cayéndose en el mismo paso: " + esc(nombreTramo(pu)) + '.</p><button class="btn sec full" data-action="roberto" data-msg="puente-num">Escribirle a Roberto</button></div>';
    }
    return html;
  };

  /* ---------- Mi negocio: Semáforo ---------- */
  vistas.semaforo = function () {
    if (S.draft) return vistaPregunta();
    var u = ultimoSem();
    if (!u) {
      return '<div class="card destacado"><div class="semaf"><span class="f-r" data-luz></span><span class="f-a" data-luz></span><span class="f-v" data-luz></span></div>' +
        '<h3 style="text-align:center">Semáforo de Marketing</h3><p class="small centro">15 preguntas, 5 áreas. Toma unos 3 minutos.</p>' +
        '<div class="areas-lista">' + T.areas.map(function (a) { return '<span>' + T.emojiArea[a.id] + " " + esc(a.nombre) + "</span>"; }).join("") + "</div>" +
        '<button class="btn full" data-action="sem-empezar">Empezar</button><p class="small muted centro" style="margin-top:10px">No te pedimos ningún dato para verlo 🔒</p></div>' + leyenda(true);
    }
    return vistaResultado(u, true);
  };
  function leyenda(abierta) {
    return '<details class="card borde small leyenda"' + (abierta ? " open" : "") + "><summary>¿Qué significa cada color?</summary>" + ["rojo", "amarillo", "verde"].map(function (k) {
      var c = T.colores[k];
      return '<p><span class="mini"><span class="punto ' + k + '"></span></span> <b>' + c.nombre + " · " + c.accion + ":</b> " + esc(c.texto) + "</p>";
    }).join("") + "</details>";
  }

  function vistaPregunta() {
    var d = S.draft, qs = preguntasPlanas(), i = d.i, item = qs[i], a = item.area, q = item.q;
    var pct = Math.round(i / 15 * 100);
    var html = barra(pct, estado.progAntes) + '<div class="paso-top"><span class="small muted">Pregunta ' + (i + 1) + ' de 15</span><span class="small muted">⏱ ' + Math.max(1, Math.ceil((15 - i) * 12 / 60)) + " min</span></div>" +
      '<span class="chip">' + T.emojiArea[a.id] + " " + esc(a.nombre) + "</span>" +
      '<p class="preg">' + esc(q.q) + "</p>";
    estado.progAntes = pct;
    html += q.o.map(function (txt, v) {
      var sel = d.answers[q.n] === v && !(a.id === "anuncios" && d.noAds);
      return '<button class="op' + (sel ? " sel" : "") + '" data-action="sem-resp" data-v="' + v + '"><span class="em">' + T.emojiOpcion[v] + "</span>" + esc(txt) + '<span class="ok">✔</span></button>';
    }).join("");
    if (a.sinAnuncios) html += '<button class="op gris' + (d.noAds ? " sel" : "") + '" data-action="sem-noads"><span class="em">🚫</span>' + esc(a.sinAnuncios) + '<span class="ok">✔</span></button>';
    html += '<div class="fila nav-wiz">' + (i > 0 ? '<button class="btn sec" data-action="sem-atras">← Atrás</button>' : "") +
      '<button class="btn lin" data-action="sem-salir">Salir</button></div>' +
      '<p class="small muted centro">No te pedimos ningún dato para verlo 🔒</p>';
    return html;
  }

  function vistaResultado(sem, conHistorial) {
    var prev = null, idx = S.semaforos.indexOf(sem);
    if (idx > 0) prev = S.semaforos[idx - 1];
    var hayRojo = rojos(sem).length > 0, hayAmarillo = T.areas.some(function (a) { return color(sem.scores[a.id]) === "amarillo"; });
    var html = '<div class="semaf"><span class="f-r' + (hayRojo ? "" : " tenue") + '" data-luz></span><span class="f-a' + (hayAmarillo ? "" : " tenue") + '" data-luz></span><span class="f-v" data-luz></span></div>' +
      '<h2 class="centro">' + (estado.recien ? "¡Listo! 🎉" : "Tu Semáforo") + '</h2><p class="sub centro">' + (estado.recien ? "Así está tu marketing hoy" : esc(larga(sem.date))) + "</p>";
    estado.recien = false;
    html += '<div class="card">' + T.areas.map(function (a) {
      var pts = sem.scores[a.id], col = color(pts), c = T.colores[col];
      var antes = prev ? color(prev.scores[a.id]) : null;
      var k = { rojo: "r", amarillo: "a", verde: "v", gris: "g" }[col];
      return '<div class="area"><div class="em bg-' + k + '">' + T.emojiArea[a.id] + '</div><div class="info"><div class="nom"><b>' + esc(nombreArea(a)) + '</b><span class="' + k + '">' +
        esc(c.accion) + (pts == null ? "" : " · " + pts + "/6") + "</span></div>" +
        '<div class="prog"><i class="f-' + k + '" style="width:0" data-w="' + (pts == null ? 100 : Math.round(pts / 6 * 100)) + '"></i></div>' +
        (col === "gris" ? '<div class="small muted">' + esc(c.texto) + "</div>" : "") +
        (antes ? '<div class="small muted">Antes: ' + T.colores[antes].nombre.toLowerCase() + "</div>" : "") + "</div></div>";
    }).join("") + "</div>" + leyenda(false);

    var rs = rojos(sem), w = semanaDe(sem);
    if (rs.length) {
      html += '<div class="nota grande">🎯<div><b>Tu tarea de esta semana</b><br>' + esc(rs[0].tareas[Math.min(w, 2)]) + '<div class="small muted">' + esc(nombreArea(rs[0])) + " · semana " + (Math.min(w, 2) + 1) + "</div></div></div>";
    } else {
      html += '<div class="nota grande">🌟<div>No tienes áreas en rojo. Revisa las que salieron en amarillo y repite tu Semáforo el próximo mes.</div></div>';
    }
    html += '<div class="card"><h3>' + esc(T.finalPregunta) + '</h3><button class="btn wa full" data-action="roberto" data-msg="semaforo" data-sem="' + sem.id + '">💬 Escribirle a Roberto por WhatsApp</button></div>';

    var siguenRojo = prev ? rs.filter(function (a) { return color(prev.scores[a.id]) === "rojo"; }) : [];
    if (siguenRojo.length) {
      html += '<div class="card morado"><h3>' + esc(T.puenteTitulo) + "</h3><p>Sigues en rojo en " + esc(listaY(siguenRojo.map(nombreArea))) + '.</p><button class="btn sec full" data-action="roberto" data-msg="puente-sem" data-sem="' + sem.id + '">Escribirle a Roberto</button></div>';
    }
    if (rs.length) {
      html += "<h3>Tus tareas, una por semana</h3><div class='card'>" + rs.map(function (a) {
        return a.tareas.map(function (t, k) { return tareaHtml(sem, a, k, k === w); }).join("");
      }).join("") + "</div>";
    }
    if (!S.settings.owner) {
      html += '<div class="card borde"><p class="small">¿Quieres usar el resto de la app? Pon tu nombre, tu negocio y tu forma de pago para que tus respuestas salgan listas.</p><a class="btn sec full" href="#/ajustes">Configurar mi app</a></div>';
    }
    if (conHistorial) {
      html += '<button class="btn sec full" data-action="sem-empezar" style="margin-top:6px">Hacer mi Semáforo otra vez</button>';
      if (S.semaforos.length > 1) {
        html += "<h3>Historial</h3><div class='card'>" + S.semaforos.slice().reverse().map(function (s) {
          return '<div class="lab" style="padding:6px 0"><span class="mono small">' + esc(corta(s.date)) + " " + s.date.slice(0, 4) + '</span><span class="mini">' +
            T.areas.map(function (a) { var col = color(s.scores[a.id]); return '<span class="punto ' + col + '" title="' + esc(a.nombre) + '" role="img" aria-label="' + esc(a.nombre) + ": " + T.colores[col].nombre + '"></span>'; }).join("") + "</span></div>";
        }).join("") + '<p class="small muted">Orden: ' + esc(T.areas.map(nombreArea).join(", ")) + ".</p></div>";
      }
    }
    return html;
  }

  /* ---------- Ajustes ---------- */
  vistas.ajustes = function () {
    var st = S.settings, ng = S.negocio;
    return '<p class="sub">Esto se usa para llenar tus respuestas y revisar tus anuncios. Solo se guarda en este teléfono.</p>' +
      '<form data-form="ajustes"><label class="campo"><span>Tu nombre</span><input type="text" name="owner" value="' + esc(st.owner) + '" autocomplete="given-name" placeholder="Ej. Ana"></label>' +
      '<label class="campo"><span>Nombre de tu negocio</span><input type="text" name="business" value="' + esc(st.business) + '" placeholder="Ej. Pasteles Ana"></label>' +
      '<label class="campo"><span>Forma de pago</span><input type="text" name="payment" value="' + esc(st.payment) + '" placeholder="Ej. transferencia o depósito en OXXO"></label>' +
      '<label class="campo"><span>' + esc(A.preguntaTicket) + '</span><input type="text" inputmode="decimal" name="ticket" value="' + esc(ng.ticket == null ? "" : ng.ticket) + '" placeholder="Ej. 1,500"></label>' +
      '<label class="campo"><span>' + esc(A.preguntaGanancia) + '</span><input type="text" inputmode="decimal" name="ganancia" value="' + esc(ng.ganancia == null ? "" : ng.ganancia) + '" placeholder="Ej. 600"></label>' +
      '<button class="btn full" type="submit">Guardar</button></form>' +
      '<h3>Recordatorios</h3><div class="card"><p class="small">Cuando abres la app, te dice a quién le toca seguimiento. Si lo permites, el ícono de la app muestra cuántos pendientes tienes.</p>' +
      ("setAppBadge" in navigator ? '<label class="tarea"><input type="checkbox" data-action="badge"' + (S.prefs.badge ? " checked" : "") + '><span>Mostrar el número de pendientes en el ícono</span></label>' : '<p class="small muted">Este navegador no permite el número en el ícono. El aviso dentro de la app sí funciona.</p>') + "</div>" +
      '<h3>Respaldo</h3><div class="card"><p class="small">Tus datos viven solo en este teléfono: prospectos, semáforos, campañas, ideas hechas y carruseles. Guarda un respaldo de vez en cuando y antes de cambiar de teléfono.</p>' +
      '<div class="fila"><button class="btn sec" data-action="exportar">Guardar respaldo</button><button class="btn sec" data-action="importar">Recuperar respaldo</button></div></div>' +
      '<h3>Ayuda</h3><div class="card"><p class="small">¿Necesitas ayuda con tus ventas?</p><button class="btn wa full" data-action="roberto" data-msg="ayuda">Escribirle a Roberto</button></div>' +
      '<h3>Borrar todo</h3><div class="card borde"><p class="small">Borra todos tus datos de este teléfono.</p><button class="btn peligro full" data-action="borrar-todo">Borrar mis datos</button></div>' +
      firma();
  };

  /* ---------- Hojas (ventanas) ---------- */
  function abrirHoja(html) { $("#sheet-body").innerHTML = html; $("#sheet").hidden = false; var f = $("#sheet-body [data-autofocus]"); if (f) f.focus(); }
  function cerrarHoja() { $("#sheet").hidden = true; $("#sheet-body").innerHTML = ""; }

  function hojaNuevo() {
    abrirHoja('<h2>Anotar a alguien</h2><form data-form="nuevo">' +
      '<label class="campo"><span>Nombre</span><input type="text" name="name" required data-autofocus placeholder="Ej. Laura" autocomplete="off"></label>' +
      '<label class="campo"><span>WhatsApp (opcional)</span><input type="tel" name="phone" inputmode="tel" placeholder="10 dígitos" autocomplete="off"></label>' +
      '<label class="campo"><span>Qué quiere (opcional)</span><input type="text" name="wants" placeholder="Ej. pastel para 20 personas" autocomplete="off"></label>' +
      '<span class="campo muted small">En qué paso va</span><div class="pasos">' + T.pasos.map(function (s, i) {
        return '<label class="paso p-' + s.id + (i === 0 ? " on" : "") + '"><input type="radio" name="step" value="' + s.id + '"' + (i === 0 ? " checked" : "") + ' hidden>' + esc(s.nombre) + "</label>";
      }).join("") + "</div>" +
      '<div class="fila" style="margin-top:14px"><button class="btn lin" type="button" data-action="close-sheet">Cancelar</button><button class="btn" type="submit">Guardar</button></div></form>');
  }

  function hojaVer(id) {
    var p = prospecto(id); if (!p) return;
    var html = '<div class="hoja-cab"><span class="av av-' + colorPaso(p) + '">' + esc(iniciales(p.name)) + "</span><div><h2>" + esc(p.name) + "</h2>" +
      '<p class="mono small muted">Anotado el ' + esc(corta(p.created)) + "</p></div></div>" +
      '<span class="campo muted small">Paso</span><div class="pasos">' + T.pasos.map(function (s) {
        return '<button class="paso p-' + s.id + (!p.lost && p.step === s.id ? " on" : "") + '" data-action="paso" data-id="' + p.id + '" data-s="' + s.id + '">' + esc(s.nombre) + "</button>";
      }).join("") + '<button class="paso lost' + (p.lost ? " on" : "") + '" data-action="perdido" data-id="' + p.id + '">No contestó</button></div>';
    if (activo(p)) {
      html += '<span class="campo muted small">Próximo seguimiento' + (p.next ? ": <b class='blanco'>" + esc(relativa(p.next)) + "</b> (" + esc(tipoSeguimiento(p)) + ")" : ": sin fecha") + "</span>" +
        '<div class="pasos"><button class="paso" data-action="fecha" data-id="' + p.id + '" data-n="1">Mañana</button><button class="paso" data-action="fecha" data-id="' + p.id + '" data-n="2">En 2 días</button><button class="paso" data-action="fecha" data-id="' + p.id + '" data-n="5">En 5 días</button>' +
        (p.next ? '<button class="paso" data-action="fecha" data-id="' + p.id + '" data-n="x">Quitar</button>' : "") + "</div>" +
        '<label class="campo"><span>O elige el día</span><input type="date" data-action="fecha-libre" data-id="' + p.id + '" value="' + esc(p.next || "") + '" min="' + hoy() + '"></label>';
    }
    html += '<form data-form="editar" data-id="' + p.id + '">' +
      '<label class="campo"><span>Nombre</span><input type="text" name="name" required value="' + esc(p.name) + '"></label>' +
      '<label class="campo"><span>WhatsApp</span><input type="tel" name="phone" inputmode="tel" value="' + esc(p.phone) + '"></label>' +
      '<label class="campo"><span>Qué quiere</span><input type="text" name="wants" value="' + esc(p.wants) + '"></label>' +
      '<label class="campo"><span>Notas</span><textarea name="notes" placeholder="Lo que te dijo, para cuándo lo quiere...">' + esc(p.notes) + "</textarea></label>" +
      '<div class="fila"><button class="btn" type="submit">Guardar cambios</button><button class="btn wa" type="button" data-action="wa-ver" data-id="' + p.id + '">Abrir WhatsApp</button></div>' +
      '<div class="fila" style="margin-top:8px"><button class="btn sec" type="button" data-action="resp-de" data-id="' + p.id + '">Respuestas para ' + esc(p.name.split(" ")[0]) + '</button></div>' +
      '<div class="fila" style="margin-top:8px"><button class="btn peligro chico" type="button" data-action="eliminar" data-id="' + p.id + '">Eliminar</button><button class="btn lin chico" type="button" data-action="close-sheet">Cerrar</button></div></form>';
    abrirHoja(html);
  }

  function hojaRespuesta(rid) {
    var r = respuesta(rid), p = estado.respPara ? prospecto(estado.respPara) : null;
    var t = llenar(plantilla(rid), p);
    abrirHoja('<h2>' + esc(r.momento) + "</h2>" + (p ? '<p class="small muted">Para ' + esc(p.name) + (p.phone ? "" : " (sin número guardado)") + "</p>" : "") +
      '<label class="campo"><span>Ajusta lo que está entre corchetes antes de mandarlo</span><textarea id="resp-texto" rows="6">' + esc(t) + "</textarea></label>" +
      '<div class="fila"><button class="btn wa" data-action="resp-wa" data-r="' + rid + '">Copiar y abrir WhatsApp</button><button class="btn sec" data-action="resp-copiar">Solo copiar</button></div>' +
      '<details style="margin-top:14px"><summary class="small muted">Guardar como mi versión</summary><p class="small muted">Escribe tu versión con los corchetes que quieras que se llenen solos: [nombre], [tu nombre], [negocio], [forma de pago], [producto].</p>' +
      '<textarea id="resp-plantilla" rows="5">' + esc(plantilla(rid)) + '</textarea><div class="fila" style="margin-top:8px"><button class="btn chico" data-action="plantilla-guardar" data-r="' + rid + '">Guardar mi versión</button>' +
      (S.templates[rid] ? '<button class="btn lin chico" data-action="plantilla-original" data-r="' + rid + '">Volver al original</button>' : "") + "</div></details>" +
      '<div class="fila" style="margin-top:12px"><button class="btn lin" data-action="close-sheet">Cerrar</button></div>');
  }

  function hojaCampana(cid) {
    var c = campana(cid); if (!c) return;
    abrirHoja('<h2>📈 ' + esc(c.nombre) + "</h2>" + grafica(c) +
      "<h3>Revisiones</h3>" + c.revisiones.slice().reverse().map(function (r) {
        var col = A.colores[r.color];
        return '<button class="fila-item" data-action="rev-ver" data-c="' + c.id + '" data-r="' + r.id + '"><span class="em">' + col.emoji + '</span><span class="t"><b>' + esc(col.nombre) + "</b><small>" + esc(larga(r.date)) +
          (r.costoCliente != null ? " · un cliente: " + esc(dinero(r.costoCliente)) : "") + '</small></span><span class="flecha">›</span></button>';
      }).join("") +
      '<form data-form="camp-nombre" data-c="' + c.id + '" style="margin-top:14px"><label class="campo"><span>Nombre de la campaña</span><input type="text" name="v" value="' + esc(c.nombre) + '" required></label>' +
      '<div class="fila"><button class="btn sec" type="submit">Cambiar nombre</button><button class="btn peligro" type="button" data-action="camp-borrar" data-c="' + c.id + '">Eliminar campaña</button></div></form>' +
      '<div class="fila" style="margin-top:12px"><button class="btn lin" data-action="close-sheet">Cerrar</button></div>');
  }

  function hojaCarrusel(id) {
    var c = S.carruseles.find(function (x) { return x.id === id; }); if (!c) return;
    abrirHoja('<h2>' + tipoCar(c.tipo).emoji + " " + esc(tipoCar(c.tipo).nombre) + '</h2><p class="small muted">' + esc(larga(c.date)) + "</p>" +
      '<button class="btn full" data-action="car-copiar-id" data-id="' + c.id + '">' + ico("copiar") + " Copiar todo</button>" + carruselHtml(c) +
      '<div class="fila" style="margin-top:12px"><button class="btn peligro chico" data-action="car-borrar" data-id="' + c.id + '">Eliminar</button><button class="btn lin" data-action="close-sheet">Cerrar</button></div>');
  }

  function textoRoberto(tipo, el) {
    var semId = el.dataset.sem;
    var sem = semId ? S.semaforos.find(function (s) { return s.id === semId; }) : ultimoSem();
    if (tipo === "semaforo" && sem) {
      var rs = rojos(sem).map(nombreArea);
      return rs.length ? T.mensajeRoberto.replace("{areas}", listaY(rs)) : T.mensajeRobertoSinRojo;
    }
    if (tipo === "puente-sem" && sem) {
      var idx = S.semaforos.indexOf(sem), prev = S.semaforos[idx - 1];
      var siguen = rojos(sem).filter(function (a) { return prev && color(prev.scores[a.id]) === "rojo"; }).map(nombreArea);
      return T.mensajePuenteSemaforo.replace("{areas}", listaY(siguen));
    }
    if (tipo === "puente-num") { var pu = puenteNumeros(); return T.mensajePuenteNumeros.replace("{paso}", pu ? nombreTramo(pu) : ""); }
    if (tipo === "anuncio") {
      var c = campana(el.dataset.c), r = c && c.revisiones.find(function (x) { return x.id === el.dataset.r; });
      if (r && r.color === "objetivo") return A.mensajeObjetivo;
      if (r) return A.mensajeRojo.replace("{costo}", dinero(r.costoCliente)).replace("{ganancia}", dinero(r.ganancia));
    }
    if (tipo === "campana") { var c2 = campana(el.dataset.c); return A.mensajeCampana.replace("{nombre}", c2 ? c2.nombre : ""); }
    if (sem) { var r2 = rojos(sem).map(nombreArea); if (r2.length) return T.mensajeRoberto.replace("{areas}", listaY(r2)); }
    return T.mensajeRobertoSinRojo;
  }

  /* ---------- Respaldo ---------- */
  function exportar() {
    var datos = JSON.parse(JSON.stringify(S)); datos.draft = null; datos.anuncioDraft = null; datos.carruselDraft = null;
    datos.exportado = new Date().toISOString(); datos.app = C.APP_NAME;
    var blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
    var nombre = "respaldo-semaforo-" + hoy() + ".json";
    var file = null;
    try { file = new File([blob], nombre, { type: "application/json" }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
      navigator.share({ files: [file], title: nombre }).then(function () { toast("Respaldo listo"); }, function () { });
      return;
    }
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast("Respaldo guardado: " + nombre);
  }
  function validar(d) {
    return d && typeof d === "object" && Array.isArray(d.prospects) && Array.isArray(d.semaforos) && d.settings && typeof d.settings === "object";
  }
  function importar(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var d; try { d = JSON.parse(fr.result); } catch (e) { toast("Ese archivo no es un respaldo válido."); return; }
      if (!validar(d)) { toast("Ese archivo no es un respaldo de esta app."); return; }
      var camps = Array.isArray(d.campanas) ? d.campanas.length : 0, cars = Array.isArray(d.carruseles) ? d.carruseles.length : 0;
      if (!confirm("Esto reemplaza lo que tienes ahora en la app con el respaldo (" + d.prospects.length + " prospectos, " + d.semaforos.length + " semáforos, " + camps + " campañas, " + cars + " carruseles). ¿Seguimos?")) return;
      delete d.exportado; delete d.app;
      d.draft = null; d.anuncioDraft = null; d.carruselDraft = null;
      S = migrar(d);
      estado.anuncioVer = null;
      guardar(); toast("Respaldo recuperado"); render();
    };
    fr.readAsText(file);
  }

  /* ---------- Recordatorio en el ícono ---------- */
  function actualizarBadge() {
    var n = tocaHoy().length;
    var tab = document.querySelector('.tabs button[data-tab="hoy"]');
    if (tab) {
      var b = tab.querySelector(".badge");
      if (n) { if (!b) { b = document.createElement("span"); b.className = "badge"; tab.appendChild(b); } b.textContent = n; }
      else if (b) b.remove();
    }
    if (S.prefs.badge && "setAppBadge" in navigator) {
      try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(function () { }); } catch (e) { }
    }
  }

  /* ---------- Flujos ---------- */
  function empezarAnuncio(cid) {
    var base = [];
    if (S.negocio.ticket == null) base.push("ticket");
    if (S.negocio.ganancia == null) base.push("ganancia");
    if (!tasaCompra()) base.push("tasa");
    base = base.concat(["campana", "dias", "tipo", "gasto", "resultados", "cpr", "alcance", "impresiones", "iphone"]);
    S.anuncioDraft = { i: 0, base: base, v: {}, campanaId: cid || null, campanaNueva: "" };
    if (cid) S.anuncioDraft.i = base.indexOf("campana") + 1;
    estado.anuncioVer = null; estado.progAntes = 0;
    guardar(); ir("anuncio"); window.scrollTo(0, 0);
  }
  function avanzarAnuncio() {
    var d = S.anuncioDraft;
    d.i++;
    if (d.i >= pasosAnuncio(d).length) { terminarAnuncio(); return; }
    guardar(); render(); window.scrollTo(0, 0);
  }
  function terminarAnuncio() {
    var d = S.anuncioDraft, v = d.v, c;
    if (d.campanaId) c = campana(d.campanaId);
    if (!c) { c = { id: uid(), nombre: d.campanaNueva || "Mi campaña", creada: hoy(), revisiones: [] }; S.campanas.push(c); }
    var t = tasaCompra();
    var cpr = v.cpr, calc = false;
    if (cpr == null && v.gasto > 0 && v.resultados > 0) { cpr = v.gasto / v.resultados; calc = true; }
    var r = {
      id: uid(), date: hoy(), dias: v.dias, tipo: v.tipo, buscaMensajes: v.buscaMensajes || null,
      gasto: v.gasto, resultados: v.resultados, cpr: cpr, cprCalculado: calc || !!v.cprCalculado, alcance: v.alcance == null ? null : v.alcance, impresiones: v.impresiones == null ? null : v.impresiones,
      iphone: v.iphone, tasa: t ? t.tasa : null, tasaFuente: t ? t.fuente : null, ganancia: S.negocio.ganancia, ticket: S.negocio.ticket
    };
    Object.assign(r, evaluar(r, ultimaRev(c)));
    c.revisiones.push(r);
    S.anuncioDraft = null;
    estado.anuncioVer = { c: c.id, r: r.id };
    guardar(); render(); window.scrollTo(0, 0);
  }
  function empezarCarrusel(ideaN) {
    var i = ideaN ? idea(ideaN) : null;
    S.carruselDraft = { i: 0, tipo: i ? i.tipo : null, tema: i ? i.idea : "", quien: "", accion: null, resp: [], ideaN: i ? i.n : null, guardadoId: null };
    if (i) S.carruselDraft.i = 1;
    estado.progAntes = 0;
    guardar(); ir("carrusel"); window.scrollTo(0, 0);
  }
  function avanzarCarrusel() {
    var d = S.carruselDraft, pasos = pasosCar(d);
    d.i = Math.min(d.i + 1, pasos.length - 1);
    if (pasos[d.i] === "listo") {
      var copia = { id: d.guardadoId || uid(), date: hoy(), tipo: d.tipo, tema: d.tema, quien: d.quien, accion: d.accion, resp: d.resp.slice(), ideaN: d.ideaN };
      var k = S.carruseles.findIndex(function (x) { return x.id === copia.id; });
      if (k >= 0) S.carruseles[k] = copia; else S.carruseles.push(copia);
      d.guardadoId = copia.id;
    }
    guardar(); render(); window.scrollTo(0, 0);
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("click", function (ev) {
    var tb = ev.target.closest("[data-tab]");
    if (tb) {
      cerrarHoja();
      var tab = TABS.find(function (t) { return t.id === tb.dataset.tab; });
      var dest = estado.ultima[tab.id] || (tab.id === "negocio" && !S.semaforos.length ? "semaforo" : tab.sub[0][0]);
      ir(dest); return;
    }
    var go = ev.target.closest("[data-go]");
    if (go) { cerrarHoja(); ir(go.dataset.go); return; }
    var el = ev.target.closest("[data-action]");
    if (!el) return;
    var a = el.dataset.action, id = el.dataset.id, p = id ? prospecto(id) : null;
    switch (a) {
      case "close-sheet": cerrarHoja(); break;
      case "nuevo": hojaNuevo(); break;
      case "ver": hojaVer(id); break;
      case "filtro": estado.filtro = el.dataset.f; render(); break;
      case "periodo": estado.periodo = el.dataset.p; render(); break;
      case "paso":
        var era = p.step;
        cambiarPaso(p, el.dataset.s); registrar(); guardar(); hojaVer(id); render();
        if (el.dataset.s === "compro" && era !== "compro") { confeti(); toast("¡Venta! 🎉"); }
        else toast(el.dataset.s === "cotizo" ? "Te recuerdo darle seguimiento en 2 días" : "Listo");
        break;
      case "perdido": if (p.lost) { p.lost = false; p.lostStep = null; p.lostDate = null; } else marcarPerdido(p); guardar(); hojaVer(id); render(); break;
      case "fecha":
        if (el.dataset.n === "x") { p.next = null; p.nextKind = null; }
        else { p.next = sumar(hoy(), +el.dataset.n); p.nextKind = "manual"; }
        guardar(); hojaVer(id); render(); break;
      case "wa-ver": abrir(waUrl(p.phone, "")); break;
      case "resp-de": estado.respPara = id; cerrarHoja(); ir("respuestas"); break;
      case "eliminar":
        if (confirm("¿Eliminar a " + p.name + "? No se puede deshacer.")) { S.prospects = S.prospects.filter(function (x) { return x.id !== id; }); guardar(); cerrarHoja(); render(); }
        break;
      case "hoy-wa": registrar(); guardar(); abrir(waUrl(p.phone, mensajeSeguimiento(p))); render(); break;
      case "hoy-listo":
        if (p.nextKind === "seg1") { p.next = sumar(hoy(), 3); p.nextKind = "seg2"; toast("Listo. El segundo seguimiento te toca en 3 días."); }
        else if (p.nextKind === "seg2") { marcarPerdido(p); toast("Lo pasamos a No contestó. La puerta queda abierta."); }
        else { p.next = null; p.nextKind = null; toast("Listo. Ponle otra fecha si hace falta."); }
        registrar(); guardar(); render(); break;
      case "resp-abrir": hojaRespuesta(el.dataset.r); break;
      case "resp-copiar":
        copiar($("#resp-texto").value).then(function (ok) { toast(ok ? "Copiado" : "No se pudo copiar. Selecciona el texto y cópialo."); }); break;
      case "resp-wa":
        var txt = $("#resp-texto").value, pp = estado.respPara ? prospecto(estado.respPara) : null;
        registrar(); guardar();
        // Se abre WhatsApp en el mismo toque (iOS bloquea ventanas abiertas después de una espera).
        copiar(txt).then(function (ok) { toast(ok ? "Copiado. Abriendo WhatsApp" : "Abriendo WhatsApp"); });
        abrir(waUrl(pp ? pp.phone : "", txt)); break;
      case "plantilla-guardar":
        S.templates[el.dataset.r] = $("#resp-plantilla").value.trim() || respuesta(el.dataset.r).texto; guardar(); cerrarHoja(); render(); toast("Guardé tu versión"); break;
      case "plantilla-original": delete S.templates[el.dataset.r]; guardar(); cerrarHoja(); render(); toast("Volvió el texto original"); break;

      // Semáforo
      case "sem-empezar": S.draft = { i: 0, answers: {}, noAds: false }; estado.progAntes = 0; guardar(); ir("semaforo"); window.scrollTo(0, 0); break;
      case "sem-resp": case "sem-noads":
        if (estado.ocupado) break;
        estado.ocupado = true;
        document.querySelectorAll(".op").forEach(function (o) { o.classList.remove("sel"); });
        el.classList.add("sel");
        var val = +el.dataset.v, esNo = a === "sem-noads";
        setTimeout(function () { estado.ocupado = false; responder(esNo ? null : val, esNo); }, reducido ? 0 : 230);
        break;
      case "sem-atras": atras(); break;
      case "sem-salir": if (confirm("¿Salir del Semáforo? Se pierden las respuestas de esta vez.")) { S.draft = null; guardar(); render(); } break;
      case "tarea": break;

      // Roberto
      case "roberto": abrir(robertoUrl(textoRoberto(el.dataset.msg, el))); break;

      // Ajustes
      case "exportar": exportar(); break;
      case "importar": $("#import-file").click(); break;
      case "borrar-todo":
        if (confirm("¿Borrar todos tus datos de este teléfono? No se puede deshacer. Si quieres, primero guarda un respaldo.")) { S = vacio(); guardar(); toast("Datos borrados"); estado.anuncioVer = null; ir("inicio"); }
        break;

      // Ideas
      case "grupo-idea": estado.grupoIdea = el.dataset.g; render(); break;
      case "idea-hecha":
        var n = +el.dataset.n;
        if (S.ideasHechas[n]) { delete S.ideasHechas[n]; toast("La desmarqué"); }
        else { S.ideasHechas[n] = hoy(); toast("¡Bien! Idea #" + n + " hecha ✅"); }
        guardar(); render(); break;
      case "idea-carrusel": empezarCarrusel(+el.dataset.n); break;

      // Carrusel
      case "car-empezar": empezarCarrusel(null); break;
      case "car-tipo":
        S.carruselDraft.tipo = el.dataset.t; S.carruselDraft.resp = [];
        el.classList.add("sel"); setTimeout(avanzarCarrusel, reducido ? 0 : 180); break;
      case "car-accion":
        var dd = S.carruselDraft;
        if (dd.accion !== el.dataset.a) {
          // Si cambia la acción, la llamada final se vuelve a armar.
          var tt = tipoCar(dd.tipo); if (tt) dd.resp[tt.laminas.length - 1] = undefined;
        }
        dd.accion = el.dataset.a; el.classList.add("sel"); setTimeout(avanzarCarrusel, reducido ? 0 : 180); break;
      case "car-atras": var dc = S.carruselDraft; dc.i = Math.max(0, dc.i - 1); guardar(); render(); window.scrollTo(0, 0); break;
      case "car-salir": if (confirm("¿Salir? Lo que llevas de este carrusel se pierde.")) { S.carruselDraft = null; guardar(); render(); } break;
      case "car-copiar":
        copiar(textoCarrusel(S.carruselDraft)).then(function (ok) { toast(ok ? "Copiado: láminas y descripción" : "No se pudo copiar"); }); break;
      case "car-copiar-id":
        var cc = S.carruseles.find(function (x) { return x.id === id; });
        if (cc) copiar(textoCarrusel(cc)).then(function (ok) { toast(ok ? "Copiado: láminas y descripción" : "No se pudo copiar"); }); break;
      case "car-terminar": S.carruselDraft = null; guardar(); render(); toast("Guardado en Mis carruseles"); break;
      case "car-ver": hojaCarrusel(id); break;
      case "car-borrar":
        if (confirm("¿Eliminar este carrusel? No se puede deshacer.")) { S.carruseles = S.carruseles.filter(function (x) { return x.id !== id; }); guardar(); cerrarHoja(); render(); }
        break;

      // Anuncio
      case "an-empezar": empezarAnuncio(el.dataset.c || null); break;
      case "an-nuevo": estado.anuncioVer = null; empezarAnuncio(null); break;
      case "an-datos":
        S.anuncioDraft = { i: 0, base: ["ticket", "ganancia", "tasa"], v: {}, soloDatos: true }; estado.progAntes = 0; guardar(); render(); break;
      case "an-salir": if (confirm("¿Salir de la revisión? Lo que llevas se pierde.")) { S.anuncioDraft = null; guardar(); render(); } break;
      case "an-atras": var da = S.anuncioDraft; da.i = Math.max(0, da.i - 1); guardar(); render(); window.scrollTo(0, 0); break;
      case "an-tasa": S.negocio.tasa = +el.dataset.v; el.classList.add("sel"); setTimeout(siguienteAnuncio, reducido ? 0 : 180); break;
      case "an-camp": S.anuncioDraft.campanaId = el.dataset.c; S.anuncioDraft.campanaNueva = ""; el.classList.add("sel"); setTimeout(siguienteAnuncio, reducido ? 0 : 180); break;
      case "an-dias": S.anuncioDraft.v.dias = el.dataset.v; el.classList.add("sel"); setTimeout(siguienteAnuncio, reducido ? 0 : 180); break;
      case "an-tipo":
        var dv = S.anuncioDraft.v; dv.tipo = el.dataset.v; if (dv.tipo !== "resultados") dv.buscaMensajes = null;
        el.classList.add("sel"); setTimeout(siguienteAnuncio, reducido ? 0 : 180); break;
      case "an-busca": S.anuncioDraft.v.buscaMensajes = el.dataset.v; el.classList.add("sel"); setTimeout(siguienteAnuncio, reducido ? 0 : 180); break;
      case "an-iphone": S.anuncioDraft.v.iphone = el.dataset.v; el.classList.add("sel"); setTimeout(siguienteAnuncio, reducido ? 0 : 180); break;
      case "an-calc": var dk = S.anuncioDraft.v; dk.cpr = dk.gasto / dk.resultados; dk.cprCalculado = true; siguienteAnuncio(); break;
      case "an-saltar": var ds = S.anuncioDraft, ks = pasosAnuncio(ds)[ds.i]; ds.v[ks] = null; siguienteAnuncio(); break;
      case "camp-ver": hojaCampana(el.dataset.c); break;
      case "rev-ver": cerrarHoja(); estado.anuncioVer = { c: el.dataset.c, r: el.dataset.r }; S.anuncioDraft = null; ir("anuncio"); break;
      case "camp-borrar":
        var cb = campana(el.dataset.c);
        if (cb && confirm("¿Eliminar la campaña \"" + cb.nombre + "\" y sus " + cb.revisiones.length + " revisiones? No se puede deshacer.")) {
          S.campanas = S.campanas.filter(function (x) { return x.id !== cb.id; }); estado.anuncioVer = null; guardar(); cerrarHoja(); render();
        }
        break;
    }
  });
  function siguienteAnuncio() {
    var d = S.anuncioDraft; if (!d) return;
    if (d.soloDatos && d.i >= d.base.length - 1) { S.anuncioDraft = null; guardar(); render(); toast("Guardé tus datos"); return; }
    avanzarAnuncio();
  }

  document.addEventListener("change", function (ev) {
    var el = ev.target;
    if (el.name === "step") {
      el.closest(".pasos").querySelectorAll(".paso").forEach(function (l) { l.classList.toggle("on", l.contains(el)); });
    }
    var a = el.dataset && el.dataset.action;
    if (a === "tarea") {
      var sem = S.semaforos.find(function (s) { return s.id === el.dataset.sem; });
      if (sem) { sem.done = sem.done || {}; sem.done[el.dataset.k] = el.checked; guardar(); el.closest(".tarea").classList.toggle("hecha", el.checked); if (el.checked) toast("¡Tarea hecha! 💪"); }
    } else if (a === "resp-para") { estado.respPara = el.value; render(); }
    else if (a === "fecha-libre") {
      var p = prospecto(el.dataset.id); if (p && el.value) { p.next = el.value; p.nextKind = "manual"; guardar(); hojaVer(p.id); render(); }
    } else if (a === "badge") {
      S.prefs.badge = el.checked;
      if (el.checked && "Notification" in window && Notification.permission === "default") { Notification.requestPermission().then(function () { guardar(); }); }
      if (!el.checked && "clearAppBadge" in navigator) navigator.clearAppBadge().catch(function () { });
      guardar();
    } else if (el.id === "import-file" && el.files[0]) { importar(el.files[0]); el.value = ""; }
  });
  document.addEventListener("input", function (ev) {
    var a = ev.target.dataset.action;
    if (a === "buscar") {
      estado.busca = ev.target.value; var pos = ev.target.selectionStart; render();
      var i = $('[data-action="buscar"]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); }
    } else if (a === "contar-palabras") {
      var n = palabras(ev.target.value), max = K.carrusel.maxPalabras, c = $("#contador");
      if (c) { c.textContent = n + " / " + max + " palabras" + (n > max ? " · Quítale algunas" : ""); c.className = "contador small " + (n > max ? "r" : "muted"); }
    }
  });
  document.addEventListener("submit", function (ev) {
    var f = ev.target, tipo = f.dataset.form; if (!tipo) return;
    ev.preventDefault();
    var d = {}; new FormData(f).forEach(function (v, k) { d[k] = String(v); });
    if (tipo === "nuevo") {
      if (!d.name.trim()) return;
      var p = nuevoProspecto(d); registrar(); guardar(); cerrarHoja(); render();
      if (p.step === "compro") { confeti(); toast("¡Venta! 🎉 Anotado: " + p.name); }
      else toast("Anotado: " + p.name + (p.step === "cotizo" ? ". Seguimiento en 2 días." : ""));
    } else if (tipo === "editar") {
      var q = prospecto(f.dataset.id); if (!q || !d.name.trim()) return;
      q.name = d.name.trim(); q.phone = d.phone.trim(); q.wants = d.wants.trim(); q.notes = d.notes;
      guardar(); cerrarHoja(); render(); toast("Guardado");
    } else if (tipo === "ajustes") {
      S.settings.owner = d.owner.trim(); S.settings.business = d.business.trim(); S.settings.payment = d.payment.trim();
      var tk = leerNum(d.ticket), gn = leerNum(d.ganancia);
      S.negocio.ticket = d.ticket.trim() ? tk : null; S.negocio.ganancia = d.ganancia.trim() ? gn : null;
      guardar(); toast("Guardado");
    } else if (tipo === "an-num") {
      var k = f.dataset.k, n = leerNum(d.v);
      if (n == null) { toast("Escribe un número. Ej.: 1,200"); return; }
      if ((k === "ganancia" || k === "ticket") && n <= 0) { toast("Escribe una cantidad mayor a 0"); return; }
      if (k === "ticket" || k === "ganancia") S.negocio[k] = n;
      else { S.anuncioDraft.v[k] = n; if (k === "cpr") S.anuncioDraft.v.cprCalculado = false; }
      siguienteAnuncio();
    } else if (tipo === "an-camp-nueva") {
      var nom = (d.v || "").trim(), da = S.anuncioDraft;
      if (!nom && !da.campanaId) { toast("Ponle un nombre o elige una campaña"); return; }
      if (nom) { da.campanaNueva = nom; da.campanaId = null; }
      siguienteAnuncio();
    } else if (tipo === "car-campo") {
      var v = (d.v || "").trim(); if (!v) return;
      var dc = S.carruselDraft, cambio = dc[f.dataset.k] !== v;
      dc[f.dataset.k] = v;
      // Si cambia el tema o a quién, la portada se vuelve a armar.
      if (cambio && dc.resp) dc.resp[0] = undefined;
      avanzarCarrusel();
    } else if (tipo === "car-lamina") {
      var txt = (d.v || "").trim(), dl = S.carruselDraft, li = +f.dataset.l;
      var pre = llenarCar(tipoCar(dl.tipo).laminas[li].pre || "", dl).trim();
      // Que no se quede solo con el inicio sugerido ("Error 1:", "Paso 1:", etc.).
      if (!txt || (pre && txt === pre && /:$/.test(pre))) { toast("Completa esta lámina con una línea"); return; }
      dl.resp[li] = txt;
      avanzarCarrusel();
    } else if (tipo === "camp-nombre") {
      var cn = campana(f.dataset.c); if (cn && d.v.trim()) { cn.nombre = d.v.trim(); guardar(); hojaCampana(cn.id); render(); toast("Nombre cambiado"); }
    }
  });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !$("#sheet").hidden) cerrarHoja(); });

  function responder(v, noAds) {
    var d = S.draft; if (!d) return;
    var qs = preguntasPlanas(), item = qs[d.i];
    if (noAds) {
      d.noAds = true;
      // Salta el resto de las preguntas de anuncios.
      while (d.i < qs.length && qs[d.i].area.id === "anuncios") d.i++;
    } else {
      d.answers[item.q.n] = v;
      if (item.area.id === "anuncios") d.noAds = false;
      d.i++;
    }
    if (d.i >= qs.length) { terminar(); return; }
    guardar(); render(); window.scrollTo(0, 0);
  }
  function atras() {
    var d = S.draft, qs = preguntasPlanas();
    d.i--;
    if (d.noAds) while (d.i > 0 && qs[d.i].area.id === "anuncios" && qs[d.i].q.n !== 7) d.i--;
    if (d.i < 0) d.i = 0;
    guardar(); render();
  }
  function terminar() {
    var d = S.draft;
    var sem = { id: uid(), date: hoy(), answers: d.answers, noAds: d.noAds, scores: calcular(d.answers, d.noAds), done: {} };
    S.semaforos.push(sem); S.draft = null; estado.recien = true; estado.confeti = true; guardar(); render(); window.scrollTo(0, 0);
  }

  /* ---------- Arranque ---------- */
  cargar();
  document.title = C.APP_NAME;
  render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(function () { });
  }
})();
