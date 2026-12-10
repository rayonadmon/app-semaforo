/*
 * TEXTOS APROBADOS (Ficha del Producto, 2026-12-09). No reescribir sin ok del dueño.
 * Versión 1.1: textos de Hoy toca, Revisa tu anuncio y Cómo van mis campañas al final de este archivo.
 * Las 60 ideas y los carruseles están en ideas.js.
 * Lo marcado [Aprobado por el dueño 2026-12-09] lo escribió el Dev y espera el ok del dueño: no se muestra esa marca en pantalla.
 */
window.TEXTOS = {
  colores: {
    rojo: { nombre: "Rojo", accion: "Detener", texto: "algo de lo que haces hoy te está costando clientes o dinero." },
    amarillo: { nombre: "Amarillo", accion: "Corregir", texto: "funciona a medias." },
    verde: { nombre: "Verde", accion: "Mantener", texto: "va bien; no lo toques sin razón." },
    gris: { nombre: "Gris", accion: "Sin datos", texto: "Antes de invertir, revisa tu oferta y tu atención." }
  },

  areas: [
    {
      id: "contenido", nombre: "Contenido",
      preguntas: [
        { n: 1, q: "¿Sabes a quién le hablas cuando publicas?", o: ["No lo tengo claro", "Más o menos", "Lo puedo decir en una frase"] },
        { n: 2, q: "¿Cómo decides qué publicar?", o: ["Cuando me acuerdo", "Tengo ideas, pero sin plan", "Tengo un calendario"] },
        { n: 3, q: "¿Tu contenido te trae mensajes de gente interesada?", o: ["Casi nunca", "A veces", "Con frecuencia"] }
      ],
      tareas: [
        "Escribe en una frase a quién le hablas y qué problema le resuelves",
        "Revisa tus últimos 9 posts: ¿cuáles trajeron mensajes?",
        "Arma 4 publicaciones de la semana sobre las preguntas que más te hacen"
      ]
    },
    {
      id: "oferta", nombre: "Oferta",
      preguntas: [
        { n: 4, q: "¿Puedes decir en una frase qué vendes y a quién?", o: ["No", "Me cuesta", "Sí"] },
        { n: 5, q: "¿Sabes por qué te compran tus mejores clientes?", o: ["No", "Lo intuyo", "Sí, se los he preguntado"] },
        { n: 6, q: "Cuando te dicen \"está caro\", ¿qué haces?", o: ["Bajo el precio", "Explico como puedo", "Tengo clara mi respuesta"] }
      ],
      tareas: [
        "Pregúntale a 3 clientes por qué te compraron",
        "Escribe qué vendes, a quién y qué cambia para él, en 2 líneas",
        "Escribe tu respuesta a \"está caro\", sin bajar el precio"
      ]
    },
    {
      id: "anuncios", nombre: "Anuncios", sinAnuncios: "No invierto en anuncios",
      preguntas: [
        { n: 7, q: "¿Sabes cuánto te cuesta conseguir un cliente con anuncios?", o: ["No", "Más o menos", "Sí, lo calculo"] },
        { n: 8, q: "¿Cómo sabes si un anuncio funcionó?", o: ["Por likes y alcance", "Por mensajes", "Por citas o ventas"] },
        { n: 9, q: "¿Cómo se decide qué anunciar?", o: ["Se promociona lo que sea", "Lo decide alguien sin revisar", "Con un objetivo, y se revisa"] }
      ],
      tareas: [
        "Divide lo que gastaste el mes pasado entre los clientes que compraron",
        "Pausa lo que solo trae likes",
        "Define qué quieres que pase con cada anuncio: mensaje, cita o venta"
      ]
    },
    {
      id: "whatsapp", nombre: "Atención por WhatsApp", corto: "WhatsApp",
      preguntas: [
        { n: 10, q: "¿En cuánto tiempo respondes un mensaje nuevo?", o: ["Más de un día", "Unas horas", "Menos de 1 hora"] },
        { n: 11, q: "¿Cómo respondes?", o: ["Contesto lo que me preguntan", "Tengo respuestas guardadas", "Tengo un proceso que lleva a la cita o venta"] },
        { n: 12, q: "¿Le das seguimiento a quien dejó de contestar?", o: ["Nunca", "A veces", "Siempre, con un orden"] }
      ],
      tareas: [
        "Mide cuánto tardas en responder durante 5 días",
        "Escribe tus 3 respuestas más usadas",
        "Haz una lista de quién no contestó y escríbele otra vez"
      ]
    },
    {
      id: "numeros", nombre: "Números",
      preguntas: [
        { n: 13, q: "¿Anotas cada semana cuántos mensajes, cotizaciones y ventas tienes?", o: ["No", "A veces", "Sí"] },
        { n: 14, q: "¿Sabes en qué paso se te pierde la gente?", o: ["No", "Lo sospecho", "Sí, lo veo en mis números"] },
        { n: 15, q: "¿Entiendes los reportes de tu agencia o de Meta?", o: ["No los veo o no los entiendo", "Más o menos", "Sí, y sé qué preguntar"] }
      ],
      tareas: [
        "Anota esta semana mensajes, cotizaciones, citas y ventas",
        "Compara: ¿dónde se cae más gente?",
        "Hazle 3 preguntas a tu agencia sobre su último reporte"
      ]
    }
  ],

  // Final del Semáforo
  finalPregunta: "¿Quieres revisarlo con Roberto?",
  // Mensaje aprobado. {areas} se reemplaza por las áreas en rojo.
  mensajeRoberto: "Hola Roberto, hice el Semáforo. Me salió rojo en {areas}. Quiero revisarlo contigo.",
  // [Aprobado por el dueño 2026-12-09] Variante cuando no hay áreas en rojo (el mensaje aprobado sin la frase del rojo).
  mensajeRobertoSinRojo: "Hola Roberto, hice el Semáforo. Quiero revisarlo contigo.",
  // Puente a Punto Ciego
  puenteTitulo: "¿Lo revisamos juntos? → Punto Ciego",
  // [Aprobado por el dueño 2026-12-09] Mensaje del puente desde Mis números (texto nuevo, no está en la ficha).
  mensajePuenteNumeros: "Hola Roberto, en mi app se me cae la gente en el mismo paso ({paso}) desde hace varias semanas. ¿Lo revisamos juntos?",
  // [Aprobado por el dueño 2026-12-09] Mensaje del puente cuando un área sigue en rojo (texto nuevo, no está en la ficha).
  mensajePuenteSemaforo: "Hola Roberto, hice el Semáforo otra vez y sigo en rojo en {areas}. ¿Lo revisamos juntos?",

  // Ruta de una venta por WhatsApp
  ruta: [
    "Responde rápido y preséntate. Quien espera, le escribe a otro.",
    "Pregunta antes de dar el precio. Un precio solo, sin contexto, siempre parece caro.",
    "Da el precio con lo que incluye.",
    "Propón el siguiente paso, con un día o una acción concreta.",
    "Da seguimiento dos veces. Después, deja la puerta abierta."
  ],

  respuestas: [
    { id: "r1", momento: "1. Primer mensaje", texto: "¡Hola [nombre]! Gracias por escribir, soy [tu nombre] de [negocio]. Para ayudarte mejor, ¿me cuentas qué estás buscando?", tip: "Tu primera respuesta es para entender a la persona. El precio va después." },
    { id: "r2", momento: "2. \"¿Precio?\"", texto: "¡Claro! Para darte el precio correcto, ¿me dices [el dato que necesitas: para cuándo, cuántos, qué medida]?", tip: "Con una pregunta sabes qué ofrecerle y la conversación sigue." },
    { id: "r3", momento: "3. Dar el precio", texto: "[Producto] queda en $[precio]. Incluye [lo que incluye]. [Lo que te hace diferente]. ¿Te lo aparto para [día]?", tip: "Siempre termina con una pregunta que lleve al siguiente paso." },
    { id: "r4", momento: "4. \"Está caro\"", texto: "Te entiendo, es una decisión importante. ¿Lo estás comparando con otra opción o es más tema de presupuesto ahorita?", tip: "No bajes el precio a la primera. Primero averigua qué hay detrás." },
    { id: "r4a", momento: "4a. Si lo compara", texto: "Va. Lo que cambia con nosotros es [diferencia concreta]. Si quieres, te explico en qué se nota.", tip: "Habla de lo tuyo, sin criticar a la competencia." },
    { id: "r4b", momento: "4b. Si es presupuesto", texto: "Tengo [opción más sencilla / pagos en partes] por si te acomoda mejor. ¿Te paso los detalles?", tip: "Ofrece otra opción antes que un descuento." },
    { id: "r5", momento: "5. \"Lo pienso\"", texto: "Claro, tómate tu tiempo. ¿Hay algo que te haga dudar? A veces es algo que te puedo resolver ahorita.", tip: "\"Lo pienso\" casi siempre trae una duda escondida. Pregunta por ella." },
    { id: "r6", momento: "6. \"Luego te aviso\"", texto: "Perfecto. ¿Te parece si te escribo el [día] para ver cómo vas?", tip: "Deja una fecha. La app te lo recuerda ese día." },
    { id: "r7", momento: "7. Seguimiento 1 (2 días)", texto: "Hola [nombre], ¿pudiste revisar lo de [producto]? Si te quedó alguna duda, aquí ando.", tip: "Corto y sin presión." },
    { id: "r8", momento: "8. Seguimiento 2 (5 días)", texto: "Hola [nombre], te escribo una última vez sobre [producto]. Si ya no te interesa, sin problema, solo dime. Si sí, te ayudo a apartarlo.", tip: "Darle permiso de decir que no hace que mucha gente conteste." },
    { id: "r9", momento: "9. Ya decidió", texto: "¡Va! Para apartarlo es [forma de pago]. En cuanto me confirmes, te mando [siguiente paso].", tip: "Que pagarte sea fácil. Cada paso extra es una excusa para irse." },
    { id: "r10", momento: "10. Después de la compra", texto: "Gracias por tu compra, [nombre]. Cualquier cosa con [producto], escríbeme aquí. Y si te gustó, me ayudarías mucho recomendándome.", tip: "La venta siguiente empieza aquí." },
    { id: "r11", momento: "11. Fuera de horario", texto: "Hola, gracias por escribir a [negocio]. Te contesto mañana a primera hora. Si me dejas qué buscas, te respondo con todo listo.", tip: "Va como respuesta automática de WhatsApp Business." }
  ],

  pasos: [
    { id: "escribio", nombre: "Escribió" },
    { id: "cotizo", nombre: "Cotizó" },
    { id: "cita", nombre: "Cita" },
    { id: "compro", nombre: "Compró" }
  ],

  /* =================== VERSIÓN 1.1 (aprobada el 2026-12-09) =================== */

  // Pantalla vacía de Hoy toca (aprobada).
  vacioHoy: "Anota a la primera persona que te escriba hoy 👇",
  // [Aprobado por el dueño 2026-12-09] Textos de la racha (el de "días seguidos dando seguimiento" sale de la muestra aprobada).
  racha: { titulo: "días seguidos dando seguimiento", cero: "Escríbele hoy a alguien y empieza tu racha." },

  // Emojis de las áreas y de las respuestas del Semáforo (de la muestra aprobada).
  emojiArea: { contenido: "📱", oferta: "🏷️", anuncios: "📣", whatsapp: "💬", numeros: "📊" },
  emojiOpcion: ["😬", "🤔", "💪"],

  anuncio: {
    // "Una sola vez" (aprobadas).
    preguntaTicket: "¿Cuánto cobras en promedio por venta?",
    preguntaGanancia: "¿Cuánto te queda de ganancia en cada venta, más o menos?",
    // [Aprobado por el dueño 2026-12-09] Pregunta cuando Mis números todavía no tiene datos suficientes.
    preguntaTasa: "De cada 10 personas que te escriben, ¿cuántas te compran?",

    // Los 5 números y cómo pueden aparecer en la captura (aprobado; dossier sección 2b).
    // [A VALIDAR] nombres de la pantalla de resultados de una promoción hecha desde la app de Instagram; falta una captura real.
    numeros: {
      gasto: { pregunta: "¿Cuánto gastaste?", nombres: ["Importe gastado", "Monto gastado", "Gasto"] },
      resultados: { pregunta: "¿Cuántos resultados dice?", nombres: ["Conversaciones con mensajes iniciadas", "Resultados"] },
      cpr: { pregunta: "¿Cuánto te costó cada resultado?", nombres: ["Costo por: Conversación con mensajes iniciada", "Costo por resultado", "Costo por conversación con mensajes iniciada"] },
      alcance: { pregunta: "¿A cuántas personas les llegó?", nombres: ["Alcance", "Espectadores", "Cuentas alcanzadas"] },
      impresiones: { pregunta: "¿Cuántas veces se mostró?", nombres: ["Impresiones", "Reproducciones", "Visualizaciones"] }
    },

    // Los 4 colores (aprobados).
    colores: {
      espera: { emoji: "⚪", nombre: "Espera", texto: "Todavía es pronto para juzgarlo. No lo cambies, porque empieza de cero." },
      verde: { emoji: "🟢", nombre: "Va bien", texto: "Este anuncio se paga solo. Mantenlo y no le muevas." },
      amarillo: { emoji: "🟡", nombre: "Revisa", texto: "Ganas poco con cada cliente. Revisa la imagen y el texto, o qué pasa en tu WhatsApp." },
      rojo: { emoji: "🔴", nombre: "Detente", texto: "Estás pagando por vender. Antes de meterle más dinero, revisa esto con alguien." },
      // [Aprobado por el dueño 2026-12-09] Estado propio cuando el objetivo no busca mensajes (la ficha lo trae como aviso, no como color).
      objetivo: { emoji: "🔴", nombre: "Objetivo equivocado", texto: "" }
    },
    botonRoberto: "📸 Mándale tu captura a Roberto",

    // Avisos extra (aprobados).
    avisos: {
      cansado: "La gente ya lo vio muchas veces. Cambia la imagen.",
      sinVentas: "El anuncio está haciendo su trabajo. Lo que falla es después: revisa tus respuestas y tus seguimientos.",
      objetivo: "Elegiste un objetivo que no busca mensajes. Si quieres que te escriban, elige el de mensajes.",
      iphone: "Si cargas saldo desde la app en iPhone, Apple puede cobrarte hasta 30 % extra. Mejor hazlo desde la computadora."
    },

    // Qué dice la captura junto al número de resultados. Si no es mensajes, es "objetivo equivocado" (aprobado).
    tiposResultado: [
      { id: "mensajes", nombre: "Conversaciones con mensajes iniciadas" },
      { id: "interaccion", nombre: "Interacción con publicaciones" },
      { id: "clics", nombre: "Clics en el enlace" },
      { id: "resultados", nombre: "Solo dice «Resultados»" },
      { id: "otro", nombre: "Otra cosa" }
    ],

    // [Aprobado por el dueño 2026-12-09] Mensajes nuevos para Roberto (no están en la ficha).
    mensajeRojo: "Hola Roberto, revisé mi anuncio en la app y me salió en rojo: cada cliente me cuesta {costo} y me deja {ganancia}. Te mando mi captura.",
    mensajeObjetivo: "Hola Roberto, revisé mi anuncio en la app y me dice que elegí un objetivo que no busca mensajes. Te mando mi captura.",
    mensajeCampana: "Hola Roberto, mi campaña \"{nombre}\" lleva 2 semanas en rojo en la app. Te mando mi captura. ¿La revisamos?"
  },

  campanas: {
    // Avisos (aprobados).
    dosSemanasRojo: "Esta campaña lleva 2 semanas en rojo",
    cansada: "Ya cansó: cambia la imagen"
  }
};
