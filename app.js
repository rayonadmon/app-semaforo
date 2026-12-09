/* App Semáforo · versión 1
 * Todo se guarda en este teléfono (localStorage). Sin servidor, sin cuentas, sin analítica.
 */
(function () {
  "use strict";
  var C = window.CONFIG, T = window.TEXTOS;
  var KEY = "appsemaforo:v1";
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
    return { version: 1, settings: { owner: "", business: "", payment: "" }, prospects: [], semaforos: [], templates: {}, prefs: { badge: false }, draft: null };
  }
  var S;
  function cargar() {
    try { S = JSON.parse(localStorage.getItem(KEY)) || vacio(); } catch (e) { S = vacio(); }
    var b = vacio();
    for (var k in b) if (!(k in S)) S[k] = b[k];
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
    if (p.nextKind === "seg2") return "Seguimiento 2";
    return "Quedaron de hablar";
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
    var n = C.SEMANAS_PUENTE || 3, ini = lunes(hoy()), clave = null;
    for (var i = 1; i <= n; i++) {
      var a = sumar(ini, -7 * i), b = sumar(a, 6);
      var r = contar(a, b);
      if (r.c.escribio < (C.MINIMO_SEMANA || 3)) return null;
      var p = pasoCaido(r.c);
      if (!p) return null;
      var k = p.de + ">" + p.a;
      if (clave === null) clave = k; else if (clave !== k) return null;
      var tramo = p;
    }
    return tramo || null;
  }

  /* ---------- Navegación ---------- */
  var ruta = "hoy", estado = { filtro: "activos", busca: "", periodo: "semana", respPara: "", semPaso: 0 };
  var vistas = {};
  function ir(r) { location.hash = "#/" + r; }
  function render() {
    var h = (location.hash || "").replace(/^#\/?/, "") || "";
    if (!h) h = S.semaforos.length || S.prospects.length ? "hoy" : "inicio";
    if (!vistas[h]) h = "hoy";
    ruta = h;
    document.querySelectorAll(".tabs button").forEach(function (b) {
      b.classList.toggle("on", b.dataset.go === h || (h === "inicio" && b.dataset.go === "semaforo"));
    });
    $("#view").innerHTML = vistas[h]();
    actualizarBadge();
  }
  window.addEventListener("hashchange", function () { render(); window.scrollTo(0, 0); });

  /* ---------- Vistas ---------- */
  vistas.inicio = function () {
    return '<h2>Hola.</h2><p class="sub">Esta app te ayuda a darle orden a tus ventas por WhatsApp: a quién escribirle hoy, qué contestar y en qué paso se te va la gente.</p>' +
      '<div class="card"><h3>Empieza con tu Semáforo</h3><p>15 preguntas sobre 5 áreas de tu marketing. Al final ves qué está en rojo, en amarillo y en verde, y tu primera tarea.</p>' +
      '<p class="muted small">No te pedimos ningún dato para verlo.</p><button class="btn full" data-action="sem-empezar">Hacer mi Semáforo</button></div>' +
      '<div class="card borde"><p>¿Ya lo hiciste o prefieres empezar por tus prospectos?</p><button class="btn sec full" data-go="prospectos">Ir a Mis prospectos</button></div>' +
      firma();
  };

  vistas.hoy = function () {
    var lista = tocaHoy(), h = hoy(), html = "";
    html += '<h2>Hoy toca</h2><p class="sub">' + esc(larga(h)) + "</p>";
    var u = ultimoSem();
    if (!u) html += '<div class="aviso">Aún no haces tu Semáforo. <a href="#/semaforo">Hazlo aquí</a>, son 15 preguntas.</div>';
    else if (dias(u.date, h) >= 30) html += '<div class="aviso">Ya pasó un mes desde tu último Semáforo. <a href="#/semaforo">Repítelo</a> para ver tu avance.</div>';

    if (!lista.length) {
      html += '<div class="card vacio"><p>Hoy no tienes seguimientos pendientes.</p><p class="small">Cuando cotices algo, la app te pone el seguimiento a los 2 y a los 5 días.</p></div>';
    } else {
      html += '<p class="mono small muted">' + lista.length + (lista.length === 1 ? " persona" : " personas") + "</p>";
      html += lista.map(function (p) {
        var atras = p.next < h;
        return '<div class="card"><div class="fila" style="justify-content:space-between;align-items:center"><div><b>' + esc(p.name) + "</b>" +
          (p.wants ? '<div class="small muted">' + esc(p.wants) + "</div>" : "") + '</div><span class="chip' + (atras ? " atrasado" : "") + '">' +
          esc(tipoSeguimiento(p)) + (atras ? " · " + esc(relativa(p.next)) : "") + "</span></div>" +
          (mensajeSeguimiento(p) ? '<p class="small" style="margin-top:8px">' + marcarHuecos(mensajeSeguimiento(p)) + "</p>" : "") +
          '<div class="fila" style="margin-top:10px"><button class="btn wa chico" data-action="hoy-wa" data-id="' + p.id + '">Abrir WhatsApp</button>' +
          '<button class="btn sec chico" data-action="hoy-listo" data-id="' + p.id + '">Ya le escribí</button>' +
          '<button class="btn lin chico" data-action="ver" data-id="' + p.id + '">Ver</button></div></div>';
      }).join("");
    }

    var proximos = S.prospects.filter(function (p) { return activo(p) && p.next && p.next > h; })
      .sort(function (a, b) { return a.next < b.next ? -1 : 1; }).slice(0, 5);
    if (proximos.length) {
      html += "<h3>Próximos días</h3><ul class='lista'>" + proximos.map(function (p) {
        return '<li class="item"><button class="abrir" data-action="ver" data-id="' + p.id + '"><div class="nom">' + esc(p.name) + '</div><div class="det">' + esc(tipoSeguimiento(p)) + "</div></button><span class='chip'>" + esc(relativa(p.next)) + "</span></li>";
      }).join("") + "</ul>";
    }

    if (u) {
      var rs = rojos(u), w = semanaDe(u);
      if (rs.length) {
        html += "<h3>Tu tarea de esta semana</h3><div class='card'>" + rs.map(function (a) {
          return tareaHtml(u, a, w);
        }).join("") + "</div>";
      }
    }
    html += '<button class="btn full" data-action="nuevo" style="margin-top:14px">＋ Anotar a alguien que me escribió</button>';
    return html;
  };

  function tareaHtml(sem, a, w) {
    var k = a.id + "-" + w, hecha = sem.done && sem.done[k];
    return '<label class="tarea' + (hecha ? " hecha" : "") + '"><input type="checkbox" data-action="tarea" data-sem="' + sem.id + '" data-k="' + k + '"' + (hecha ? " checked" : "") + '><span><span class="area-tag">' + esc(nombreArea(a)) + " · semana " + (w + 1) + "</span><br>" + esc(a.tareas[w]) + "</span></label>";
  }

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
    var html = '<h2>Mis prospectos</h2><p class="sub">Anota a cada persona que te escribe. Toma 5 segundos.</p>' +
      '<button class="btn full" data-action="nuevo">＋ Anotar a alguien</button>' +
      '<div class="filtros">' +
      filtroBtn("activos", "En proceso", cuenta(activo)) +
      filtroBtn("compraron", "Compraron", cuenta(function (p) { return p.step === "compro"; })) +
      filtroBtn("perdidos", "No contestaron", cuenta(function (p) { return p.lost; })) +
      filtroBtn("todos", "Todos", S.prospects.length) + "</div>";
    if (S.prospects.length > 6) html += '<input type="search" placeholder="Buscar por nombre" data-action="buscar" value="' + esc(estado.busca) + '" aria-label="Buscar">';
    if (!lista.length) html += '<div class="vacio">' + (S.prospects.length ? "No hay nadie en esta lista." : "Todavía no anotas a nadie. Empieza con la próxima persona que te escriba.") + "</div>";
    html += "<ul class='lista'>" + lista.map(function (p) {
      var estadoTxt = p.lost ? "No contestó (" + NOMBRE_PASO[p.lostStep] + ")" : NOMBRE_PASO[p.step];
      var sig = activo(p) && p.next ? (p.next <= hoy() ? "Toca hoy" : relativa(p.next)) : "";
      return '<li class="item"><button class="abrir" data-action="ver" data-id="' + p.id + '"><div class="nom">' + esc(p.name) + '</div><div class="det">' +
        esc(estadoTxt) + (p.wants ? " · " + esc(p.wants) : "") + "</div></button>" + (sig ? "<span class='chip'>" + esc(sig) + "</span>" : "") + "</li>";
    }).join("") + "</ul>";
    return html;
  };
  function filtroBtn(id, txt, n) {
    return '<button class="paso' + (estado.filtro === id ? " on" : "") + '" data-action="filtro" data-f="' + id + '">' + esc(txt) + ' <span class="mono">' + n + "</span></button>";
  }

  vistas.respuestas = function () {
    var st = S.settings, html = '<h2>Respuestas listas</h2><p class="sub">Toca una respuesta para copiarla y mandarla. Lo que está entre corchetes lo ajustas tú.</p>';
    if (!st.owner || !st.business) html += '<div class="aviso">Pon tu nombre y el de tu negocio una sola vez para que se llenen solos. <a href="#/ajustes">Configurar</a></div>';
    html += '<label class="campo"><span>¿Para quién es?</span><select data-action="resp-para"><option value="">Nadie en particular</option>' +
      S.prospects.filter(function (p) { return !p.lost; }).map(function (p) {
        return '<option value="' + p.id + '"' + (estado.respPara === p.id ? " selected" : "") + ">" + esc(p.name) + (p.wants ? " · " + esc(p.wants) : "") + "</option>";
      }).join("") + "</select></label>";
    html += '<details class="ruta card"><summary>La ruta de una venta por WhatsApp</summary><ol>' + T.ruta.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ol></details>";
    var p = estado.respPara ? prospecto(estado.respPara) : null;
    html += T.respuestas.map(function (r) {
      var t = llenar(plantilla(r.id), p);
      return '<div class="resp"><div class="mom">' + esc(r.momento) + (S.templates[r.id] ? '<span class="mio">mi versión</span>' : "") + '</div><div class="txt">' + marcarHuecos(t) + '</div>' +
        '<div class="tip"><b>Tip de Roberto:</b> ' + esc(r.tip) + "</div>" +
        '<div class="fila acciones"><button class="btn chico" data-action="resp-abrir" data-r="' + r.id + '">Usar</button></div></div>';
    }).join("");
    return html;
  };

  vistas.numeros = function () {
    var per = estado.periodo, r = rango(per), res = contar(r.ini, r.fin), c = res.c;
    var html = '<h2>Mis números</h2><p class="sub">Salen solos de Mis prospectos. No tienes que llenar nada.</p>' +
      '<div class="periodo"><button class="paso' + (per === "semana" ? " on" : "") + '" data-action="periodo" data-p="semana">Esta semana</button>' +
      '<button class="paso' + (per === "mes" ? " on" : "") + '" data-action="periodo" data-p="mes">Este mes</button></div>' +
      '<p class="mono small muted">' + esc(corta(r.ini)) + " al " + esc(corta(r.fin)) + "</p>";
    var max = Math.max(1, c.escribio, c.cotizo, c.cita, c.compro);
    var filas = [["escribio", "Escribieron"], ["cotizo", "Cotizaron"], ["cita", "Tuvieron cita"], ["compro", "Compraron"]];
    html += '<div class="card embudo">' + filas.map(function (f) {
      return '<div class="fila-emb"><div class="lbl"><span>' + f[1] + "</span><b>" + c[f[0]] + '</b></div><div class="barra"><i style="width:' + Math.round(c[f[0]] / max * 100) + '%"></i></div></div>';
    }).join("") + "</div>";

    var caido = pasoCaido(c);
    if (c.escribio < 3) {
      html += '<div class="card borde"><p>Con pocas personas anotadas, los números todavía no dicen mucho. Sigue anotando a todos los que te escriben.</p></div>';
    }
    if (caido) {
      html += '<div class="card caida"><h3>Donde más se cae la gente</h3><p><b>' + esc(nombreTramo(caido)) + '</b></p><p class="muted small">De ' + caido.base + " que " +
        (caido.de === "escribio" ? "escribieron" : caido.de === "cotizo" ? "cotizaron" : "tuvieron cita") + ", " + caido.llega + " " +
        (caido.a === "cotizo" ? "cotizaron" : caido.a === "cita" ? "tuvieron cita" : "compraron") + " (" + Math.round(caido.conv * 100) + "%).</p></div>";
    }
    var tr = tramos(c).filter(function (t) { return t.base > 0; });
    if (tr.length) {
      html += '<div class="card"><h3>Paso a paso</h3>' + tr.map(function (t) {
        return '<div class="lbl fila" style="justify-content:space-between"><span>' + esc(nombreTramo(t)) + '</span><span class="mono">' + Math.round(t.conv * 100) + "%</span></div>";
      }).join("") + "</div>";
    }
    var perd = res.perdidos, totPerd = perd.escribio + perd.cotizo + perd.cita;
    if (totPerd) {
      html += '<div class="card"><h3>Dejaron de contestar</h3>' + ["escribio", "cotizo", "cita"].filter(function (k) { return perd[k]; }).map(function (k) {
        return '<div class="lbl fila" style="justify-content:space-between"><span>Después de: ' + NOMBRE_PASO[k] + '</span><span class="mono">' + perd[k] + "</span></div>";
      }).join("") + "</div>";
    }
    var pu = puenteNumeros();
    if (pu) {
      html += '<div class="card morado"><h3>' + esc(T.puenteTitulo) + "</h3><p>Llevas " + (C.SEMANAS_PUENTE || 3) + " semanas con la gente cayéndose en el mismo paso: " + esc(nombreTramo(pu)) + '.</p><button class="btn sec full" data-action="roberto" data-msg="puente-num">Escribirle a Roberto</button></div>';
    }
    return html;
  };

  vistas.semaforo = function () {
    if (S.draft) return vistaPregunta();
    var u = ultimoSem();
    if (!u) {
      return '<h2>Semáforo de Marketing</h2><p class="sub">15 preguntas, 5 áreas. Toma unos 3 minutos.</p>' +
        '<div class="card">' + T.areas.map(function (a) { return "<p>· " + esc(a.nombre) + "</p>"; }).join("") + "</div>" + leyenda() +
        '<button class="btn full" data-action="sem-empezar">Empezar</button>';
    }
    return vistaResultado(u, true);
  };
  function leyenda() {
    return '<div class="card borde small">' + ["rojo", "amarillo", "verde"].map(function (k) {
      var c = T.colores[k];
      return '<p><span class="mini"><span class="punto ' + k + '"></span></span> <b>' + c.nombre + " · " + c.accion + ":</b> " + esc(c.texto) + "</p>";
    }).join("") + "</div>";
  }

  function vistaPregunta() {
    var d = S.draft, qs = preguntasPlanas(), i = d.i, item = qs[i], a = item.area, q = item.q;
    var html = '<div class="fila" style="justify-content:space-between;align-items:center"><span class="area-tag">' + esc(a.nombre) + '</span><span class="mono small muted">' + (i + 1) + " / 15</span></div>" +
      '<div class="progreso"><i style="width:' + Math.round(i / 15 * 100) + '%"></i></div>' +
      '<p class="preg">' + esc(q.q) + "</p>";
    html += q.o.map(function (txt, v) {
      return '<button class="opcion' + (d.answers[q.n] === v && !(a.id === "anuncios" && d.noAds) ? " on" : "") + '" data-action="sem-resp" data-v="' + v + '">' + esc(txt) + "</button>";
    }).join("");
    if (a.sinAnuncios) html += '<button class="opcion gris' + (d.noAds ? " on" : "") + '" data-action="sem-noads">' + esc(a.sinAnuncios) + "</button>";
    html += '<div class="fila" style="margin-top:18px">' + (i > 0 ? '<button class="btn sec" data-action="sem-atras">Atrás</button>' : "") +
      '<button class="btn lin" data-action="sem-salir">Salir</button></div>';
    return html;
  }

  function vistaResultado(sem, conHistorial) {
    var prev = null, idx = S.semaforos.indexOf(sem);
    if (idx > 0) prev = S.semaforos[idx - 1];
    var html = '<h2>Tu Semáforo</h2><p class="sub">' + esc(larga(sem.date)) + "</p><div class='luces'>";
    T.areas.forEach(function (a) {
      var pts = sem.scores[a.id], col = color(pts), c = T.colores[col];
      var antes = prev ? color(prev.scores[a.id]) : null;
      html += '<div class="luz"><span class="punto ' + col + '" role="img" aria-label="' + c.nombre + '"></span><div class="info"><div class="nom">' + esc(a.nombre) + '</div><div class="estado">' +
        c.nombre + " · " + c.accion + (col === "gris" ? ". " + esc(c.texto) : "") + (antes && prev ? " · antes: " + T.colores[antes].nombre.toLowerCase() : "") +
        '</div></div><span class="pts">' + (pts == null ? "–" : pts + "/6") + "</span></div>";
    });
    html += "</div>" + leyenda();

    var rs = rojos(sem), w = semanaDe(sem);
    if (rs.length) {
      html += '<div class="card morado"><span class="area-tag" style="color:var(--blanco)">Tu primera tarea</span><p style="font-size:18px;font-weight:600;margin-top:6px">' + esc(rs[0].tareas[0]) + '</p><p class="small">' + esc(nombreArea(rs[0])) + " · semana 1</p></div>";
      html += "<h3>Tus tareas, una por semana</h3><div class='card'>" + rs.map(function (a) {
        return a.tareas.map(function (t, k) {
          var key = a.id + "-" + k, hecha = sem.done && sem.done[key];
          return '<label class="tarea' + (hecha ? " hecha" : "") + (k === w ? " actual" : "") + '"><input type="checkbox" data-action="tarea" data-sem="' + sem.id + '" data-k="' + key + '"' + (hecha ? " checked" : "") + '><span><span class="area-tag">' + esc(nombreArea(a)) + " · semana " + (k + 1) + "</span><br>" + esc(t) + "</span></label>";
        }).join("");
      }).join("") + "</div>";
    } else {
      html += '<div class="card borde"><p>No tienes áreas en rojo. Revisa las que salieron en amarillo y repite tu Semáforo el próximo mes.</p></div>';
    }

    var siguenRojo = prev ? rs.filter(function (a) { return color(prev.scores[a.id]) === "rojo"; }) : [];
    if (siguenRojo.length) {
      html += '<div class="card morado"><h3>' + esc(T.puenteTitulo) + "</h3><p>Sigues en rojo en " + esc(listaY(siguenRojo.map(nombreArea))) + '.</p><button class="btn sec full" data-action="roberto" data-msg="puente-sem" data-sem="' + sem.id + '">Escribirle a Roberto</button></div>';
    }
    html += '<div class="card"><h3>' + esc(T.finalPregunta) + '</h3><button class="btn wa full" data-action="roberto" data-msg="semaforo" data-sem="' + sem.id + '">Escribirle a Roberto por WhatsApp</button></div>';

    if (!S.settings.owner) {
      html += '<div class="card borde"><p>¿Quieres usar el resto de la app? Pon tu nombre, tu negocio y tu forma de pago para que tus respuestas salgan listas.</p><a class="btn sec full" href="#/ajustes">Configurar mi app</a></div>';
    }

    if (conHistorial) {
      html += '<button class="btn sec full" data-action="sem-empezar" style="margin-top:6px">Hacer mi Semáforo otra vez</button>';
      if (S.semaforos.length > 1) {
        html += "<h3>Historial</h3><div class='card'>" + S.semaforos.slice().reverse().map(function (s) {
          return '<div class="fila" style="justify-content:space-between;align-items:center;padding:6px 0"><span class="mono small">' + esc(corta(s.date)) + " " + s.date.slice(0, 4) + '</span><span class="mini">' +
            T.areas.map(function (a) { var col = color(s.scores[a.id]); return '<span class="punto ' + col + '" title="' + esc(a.nombre) + '" role="img" aria-label="' + esc(a.nombre) + ": " + T.colores[col].nombre + '"></span>'; }).join("") + "</span></div>";
        }).join("") + '<p class="small muted">Orden: ' + esc(T.areas.map(nombreArea).join(", ")) + ".</p></div>";
      }
    }
    return html;
  }

  vistas.ajustes = function () {
    var st = S.settings;
    return '<h2>Ajustes</h2><p class="sub">Esto se usa para llenar tus respuestas. Solo se guarda en este teléfono.</p>' +
      '<form data-form="ajustes"><label class="campo"><span>Tu nombre</span><input type="text" name="owner" value="' + esc(st.owner) + '" autocomplete="given-name" placeholder="Ej. Ana"></label>' +
      '<label class="campo"><span>Nombre de tu negocio</span><input type="text" name="business" value="' + esc(st.business) + '" placeholder="Ej. Pasteles Ana"></label>' +
      '<label class="campo"><span>Forma de pago</span><input type="text" name="payment" value="' + esc(st.payment) + '" placeholder="Ej. transferencia o depósito en OXXO"></label>' +
      '<button class="btn full" type="submit">Guardar</button></form>' +
      '<h3>Recordatorios</h3><div class="card"><p class="small">Cuando abres la app, te dice a quién le toca seguimiento. Si lo permites, el ícono de la app muestra cuántos pendientes tienes.</p>' +
      ('setAppBadge' in navigator ? '<label class="tarea"><input type="checkbox" data-action="badge"' + (S.prefs.badge ? " checked" : "") + '><span>Mostrar el número de pendientes en el ícono</span></label>' : '<p class="small muted">Este navegador no permite el número en el ícono. El aviso dentro de la app sí funciona.</p>') + "</div>" +
      '<h3>Respaldo</h3><div class="card"><p class="small">Tus datos viven solo en este teléfono. Guarda un respaldo de vez en cuando y antes de cambiar de teléfono.</p>' +
      '<div class="fila"><button class="btn sec" data-action="exportar">Guardar respaldo</button><button class="btn sec" data-action="importar">Recuperar respaldo</button></div></div>' +
      '<h3>Ayuda</h3><div class="card"><p class="small">¿Necesitas ayuda con tus ventas?</p><button class="btn wa full" data-action="roberto" data-msg="ayuda">Escribirle a Roberto</button></div>' +
      '<h3>Borrar todo</h3><div class="card borde"><p class="small">Borra todos tus prospectos, semáforos y ajustes de este teléfono.</p><button class="btn peligro full" data-action="borrar-todo">Borrar mis datos</button></div>' +
      firma();
  };
  function firma() { return '<p class="firma">' + esc(C.APP_NAME) + " · ro.void · v1</p>"; }

  /* ---------- Hojas (ventanas) ---------- */
  function abrirHoja(html) { $("#sheet-body").innerHTML = html; $("#sheet").hidden = false; var f = $("#sheet-body input, #sheet-body textarea"); if (f && f.dataset.autofocus !== undefined) f.focus(); }
  function cerrarHoja() { $("#sheet").hidden = true; $("#sheet-body").innerHTML = ""; }

  function hojaNuevo() {
    abrirHoja('<h2>Anotar a alguien</h2><form data-form="nuevo">' +
      '<label class="campo"><span>Nombre</span><input type="text" name="name" required data-autofocus placeholder="Ej. Laura" autocomplete="off"></label>' +
      '<label class="campo"><span>WhatsApp (opcional)</span><input type="tel" name="phone" inputmode="tel" placeholder="10 dígitos" autocomplete="off"></label>' +
      '<label class="campo"><span>Qué quiere (opcional)</span><input type="text" name="wants" placeholder="Ej. pastel para 20 personas" autocomplete="off"></label>' +
      '<span class="campo muted small">En qué paso va</span><div class="pasos">' + T.pasos.map(function (s, i) {
        return '<label class="paso' + (i === 0 ? " on" : "") + '"><input type="radio" name="step" value="' + s.id + '"' + (i === 0 ? " checked" : "") + ' hidden>' + esc(s.nombre) + "</label>";
      }).join("") + "</div>" +
      '<div class="fila" style="margin-top:14px"><button class="btn lin" type="button" data-action="close-sheet">Cancelar</button><button class="btn" type="submit">Guardar</button></div></form>');
  }

  function hojaVer(id) {
    var p = prospecto(id); if (!p) return;
    var html = '<h2>' + esc(p.name) + "</h2>" +
      '<p class="mono small muted">Anotado el ' + esc(corta(p.created)) + "</p>" +
      '<span class="campo muted small">Paso</span><div class="pasos">' + T.pasos.map(function (s) {
        return '<button class="paso' + (!p.lost && p.step === s.id ? " on" : "") + '" data-action="paso" data-id="' + p.id + '" data-s="' + s.id + '">' + esc(s.nombre) + "</button>";
      }).join("") + '<button class="paso lost' + (p.lost ? " on" : "") + '" data-action="perdido" data-id="' + p.id + '">No contestó</button></div>';
    if (activo(p)) {
      html += '<span class="campo muted small">Próximo seguimiento' + (p.next ? ": <b style='color:var(--blanco)'>" + esc(relativa(p.next)) + "</b> (" + esc(tipoSeguimiento(p)) + ")" : ": sin fecha") + "</span>" +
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

  function textoRoberto(tipo, semId) {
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
    if (sem) { var r2 = rojos(sem).map(nombreArea); if (r2.length) return T.mensajeRoberto.replace("{areas}", listaY(r2)); }
    return T.mensajeRobertoSinRojo;
  }

  /* ---------- Respaldo ---------- */
  function exportar() {
    var datos = JSON.parse(JSON.stringify(S)); datos.draft = null;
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
      if (!confirm("Esto reemplaza lo que tienes ahora en la app con el respaldo (" + d.prospects.length + " prospectos, " + d.semaforos.length + " semáforos). ¿Seguimos?")) return;
      var b = vacio();
      S = { version: 1, settings: Object.assign(b.settings, d.settings), prospects: d.prospects, semaforos: d.semaforos, templates: d.templates || {}, prefs: Object.assign(b.prefs, d.prefs || {}), draft: null };
      guardar(); toast("Respaldo recuperado"); render();
    };
    fr.readAsText(file);
  }

  /* ---------- Recordatorio en el ícono ---------- */
  function actualizarBadge() {
    var n = tocaHoy().length;
    var tab = document.querySelector('.tabs button[data-go="hoy"]');
    if (tab) {
      var b = tab.querySelector(".badge");
      if (n) { if (!b) { b = document.createElement("span"); b.className = "badge"; tab.appendChild(b); } b.textContent = n; }
      else if (b) b.remove();
    }
    if (S.prefs.badge && "setAppBadge" in navigator) {
      try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(function () { }); } catch (e) { }
    }
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("click", function (ev) {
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
      case "paso": cambiarPaso(p, el.dataset.s); guardar(); hojaVer(id); render();
        toast(el.dataset.s === "cotizo" ? "Te recuerdo darle seguimiento en 2 días" : "Listo"); break;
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
      case "hoy-wa": abrir(waUrl(p.phone, mensajeSeguimiento(p))); break;
      case "hoy-listo":
        if (p.nextKind === "seg1") { p.next = sumar(hoy(), 3); p.nextKind = "seg2"; toast("Listo. El segundo seguimiento te toca en 3 días."); }
        else if (p.nextKind === "seg2") { marcarPerdido(p); toast("Lo pasamos a No contestó. La puerta queda abierta."); }
        else { p.next = null; p.nextKind = null; toast("Listo. Ponle otra fecha si hace falta."); }
        guardar(); render(); break;
      case "resp-abrir": hojaRespuesta(el.dataset.r); break;
      case "resp-copiar":
        copiar($("#resp-texto").value).then(function (ok) { toast(ok ? "Copiado" : "No se pudo copiar. Selecciona el texto y cópialo."); }); break;
      case "resp-wa":
        var txt = $("#resp-texto").value, pp = estado.respPara ? prospecto(estado.respPara) : null;
        // Se abre WhatsApp en el mismo toque (iOS bloquea ventanas abiertas después de una espera).
        copiar(txt).then(function (ok) { toast(ok ? "Copiado. Abriendo WhatsApp" : "Abriendo WhatsApp"); });
        abrir(waUrl(pp ? pp.phone : "", txt)); break;
      case "plantilla-guardar":
        S.templates[el.dataset.r] = $("#resp-plantilla").value.trim() || respuesta(el.dataset.r).texto; guardar(); cerrarHoja(); render(); toast("Guardé tu versión"); break;
      case "plantilla-original": delete S.templates[el.dataset.r]; guardar(); cerrarHoja(); render(); toast("Volvió el texto original"); break;
      case "sem-empezar": S.draft = { i: 0, answers: {}, noAds: false }; guardar(); if (ruta !== "semaforo") ir("semaforo"); else render(); window.scrollTo(0, 0); break;
      case "sem-resp": responder(+el.dataset.v, false); break;
      case "sem-noads": responder(null, true); break;
      case "sem-atras": atras(); break;
      case "sem-salir": if (confirm("¿Salir del Semáforo? Se pierden las respuestas de esta vez.")) { S.draft = null; guardar(); render(); } break;
      case "roberto": abrir(robertoUrl(textoRoberto(el.dataset.msg, el.dataset.sem))); break;
      case "exportar": exportar(); break;
      case "importar": $("#import-file").click(); break;
      case "borrar-todo":
        if (confirm("¿Borrar todos tus datos de este teléfono? No se puede deshacer. Si quieres, primero guarda un respaldo.")) { S = vacio(); guardar(); toast("Datos borrados"); ir("inicio"); }
        break;
    }
  });
  document.addEventListener("change", function (ev) {
    var el = ev.target;
    if (el.name === "step") {
      el.closest(".pasos").querySelectorAll(".paso").forEach(function (l) { l.classList.toggle("on", l.contains(el)); });
    }
    var a = el.dataset && el.dataset.action;
    if (a === "tarea") {
      var sem = S.semaforos.find(function (s) { return s.id === el.dataset.sem; });
      if (sem) { sem.done = sem.done || {}; sem.done[el.dataset.k] = el.checked; guardar(); el.closest(".tarea").classList.toggle("hecha", el.checked); }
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
    if (ev.target.dataset.action === "buscar") {
      estado.busca = ev.target.value; var pos = ev.target.selectionStart; render();
      var i = $('[data-action="buscar"]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); }
    }
  });
  document.addEventListener("submit", function (ev) {
    var f = ev.target, tipo = f.dataset.form; if (!tipo) return;
    ev.preventDefault();
    var d = {}; new FormData(f).forEach(function (v, k) { d[k] = String(v); });
    if (tipo === "nuevo") {
      if (!d.name.trim()) return;
      var p = nuevoProspecto(d); guardar(); cerrarHoja(); render();
      toast("Anotado: " + p.name + (p.step === "cotizo" ? ". Seguimiento en 2 días." : ""));
    } else if (tipo === "editar") {
      var q = prospecto(f.dataset.id); if (!q || !d.name.trim()) return;
      q.name = d.name.trim(); q.phone = d.phone.trim(); q.wants = d.wants.trim(); q.notes = d.notes;
      guardar(); cerrarHoja(); render(); toast("Guardado");
    } else if (tipo === "ajustes") {
      S.settings.owner = d.owner.trim(); S.settings.business = d.business.trim(); S.settings.payment = d.payment.trim();
      guardar(); toast("Guardado");
    }
  });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !$("#sheet").hidden) cerrarHoja(); });

  function responder(v, noAds) {
    var d = S.draft, qs = preguntasPlanas(), item = qs[d.i];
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
    S.semaforos.push(sem); S.draft = null; guardar(); render(); window.scrollTo(0, 0);
  }

  /* ---------- Arranque ---------- */
  cargar();
  document.title = C.APP_NAME;
  $("#app-title").textContent = C.APP_NAME;
  render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(function () { });
  }
})();
