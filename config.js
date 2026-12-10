/*
 * CONFIGURACIÓN DE LA APP
 * Cambia aquí el número de WhatsApp de Roberto y el nombre de la app.
 * (Si cambias APP_NAME, cambia también "name" y "short_name" en manifest.webmanifest
 *  y sube la versión de CACHE en sw.js para que los teléfonos tomen el cambio.)
 */
window.CONFIG = {
  // Nombre público de la app. Provisional.
  APP_NAME: "App Semáforo",

  // WhatsApp de Roberto: solo dígitos, con lada de país. Ejemplo: "525652679043" (52 + 10 dígitos).
  // Mientras diga "INSERIR", el botón abre WhatsApp sin destinatario (con el mensaje escrito).
  ROBERTO_WHATSAPP: "525652679043",

  // Cuántas semanas seguidas con el mismo paso caído activan el aviso "¿Lo revisamos juntos?".
  // [A VALIDAR por el dueño]
  SEMANAS_PUENTE: 3,

  // Mínimo de personas que escribieron en una semana para tomarla en cuenta en ese aviso.
  MINIMO_SEMANA: 3
};
