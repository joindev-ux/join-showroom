// Configuración del showroom. Completar antes de publicar.
window.JOIN_CONFIG = {
  // WhatsApp comercial, solo números con código de país.
  whatsapp: "5491170831012",
  email: "mariano@joindevelopers.com",
  // Clave de Google Maps JavaScript API (restringida al dominio). Vacía = mapa simple sin clave.
  // Clave guardada: AIzaSyCiI8tnobO4hRTEqbMyUztgHQY-5ZUN50s (volver a ponerla cuando el proyecto de Google tenga habilitada "Maps JavaScript API").
  mapsKey: "",
  // URL que recibe el formulario por POST (Formspree, Google Apps Script, CRM). Vacía = abre WhatsApp.
  formEndpoint: "",
  // Medición opcional.
  gaId: "",          // ej. G-XXXXXXX
  metaPixelId: "",   // ej. 1234567890
  // Proyecto que se abre por defecto.
  inicio: {
    imagen: "assets/img/inicio.jpg",
    titular: "El futuro es urbano.",
    datos: [["Elegí dónde", "CABA"], ["Elegí cuándo", "Entrega"], ["+ de 100", "Unidades disponibles"]]
  },
  proyectoInicial: "gascon"
};
