# Showroom digital JOIN

Sitio estático (HTML, CSS y JavaScript sin compilación). Se publica tal cual en Vercel, Netlify o cualquier hosting.

## Estructura

```
index.html               página
css/styles.css           estilos de marca (Carbono, Crudo, Hormigón, Ultramar)
js/config.js             WhatsApp, email, clave de Google Maps, formulario y medición
js/app.js                lógica del showroom
data/proyectos.json      lista de proyectos JOIN
data/<proyecto>/proyecto.json   textos, vistas, transiciones, 360°, amenities, avance, pagos
data/<proyecto>/unidades.json   tipologías y unidades (estado, precio, 360° por unidad)
assets/img/              renders fijos
assets/video/<proyecto>/ videos de transición
```

## Probar en la computadora

Los datos se cargan con `fetch`, así que no alcanza con abrir `index.html` con doble clic:

```
python3 -m http.server 8000
```

y abrir http://localhost:8000

## Cargar datos reales

- **Unidades:** editar `data/gascon/unidades.json`. `estado` puede ser `disponible`, `reservada` o `vendida`. Para usar la planta real de una tipología, poné la ruta de una imagen en `plano` (por ejemplo `assets/img/planta-2amb.png`); si queda vacía se dibuja el esquema de `ambientesPlano`.
- **Precios:** `mostrarPrecios: false` en `proyecto.json` muestra "Consultar" y oculta el simulador.
- **Simulador:** `pagos.anticipoMinimo`, `pagos.cuotasMaximas` y `pagos.nota`.
- **360°:** pegá la URL de embed de Kuula (u otro visor) en `tour360` del proyecto o de cada unidad.
- **Brochure:** ruta del PDF en `brochure`.

## Portada y galería

La portada muestra una imagen fija del edificio (`imagenPortada` en proyecto.json). Debajo de la tira de proyectos hay una galería de todo el ancho con las imágenes de `vistas`; cada una se abre en grande al tocarla.

## Transiciones en video (en pausa)

El visor con transiciones se reemplazó por la portada fija y la galería (dic 2026). El texto siguiente queda como referencia si se vuelve a usar.


Cada vista de `vistas` es un render fijo. Al pasar de una vista a otra se reproduce el video `transiciones["origen>destino"]` y al terminar queda el render de destino. Sin video, se hace un fundido.

Pedido para el estudio de renders:
- 4 a 8 posiciones de cámara alrededor del edificio (más alguna aérea o interior).
- Un render fijo por posición, 2560 px de ancho, JPG o WebP.
- Un clip por cada par de vistas vecinas y en los dos sentidos, de 3 a 5 segundos, 1920×1080 o 2560×1440, H.264 MP4 sin audio.
- **El primer y el último cuadro de cada clip tienen que ser idénticos al render fijo** de su vista, si no se nota el salto.

Los dos videos actuales en `assets/video/gascon/` son de muestra (zoom y fundido sobre imágenes conceptuales).

Para videos pesados conviene un servicio de streaming (Bunny Stream o Cloudflare Stream) y poner la URL MP4 directa en `transiciones`.

## Google Maps

Sin clave se muestra un mapa simple de Google. Con clave (`mapsKey` en `js/config.js`) se usa un mapa con colores de marca, marcador con el isotipo y botón de Street View.
Crear la clave en Google Cloud Console, activar **Maps JavaScript API** y restringirla al dominio del showroom. Verificar `ubicacion.lat/lng` en `proyecto.json` (hoy son aproximadas).

## Formulario de consultas

Con `formEndpoint` vacío, el formulario abre WhatsApp con la consulta escrita. Para recibirlas por mail o en una planilla, crear un endpoint (Formspree, Google Apps Script o el CRM) y poner su URL: se envía un POST JSON con `nombre`, `email`, `telefono`, `unidad`, `mensaje`, `proyecto` y `origen`.

## Publicar en Vercel

1. Subir esta carpeta a un repositorio de GitHub.
2. En vercel.com: Add New → Project → importar el repositorio. Framework: "Other". Sin comando de build.
3. En Settings → Domains agregar, por ejemplo, `showroom.joindevelopers.com` y crear el registro CNAME que indica Vercel en el DNS del dominio.

Cada cambio que se sube al repositorio se publica solo.

## Medición

`gaId` (Google Analytics 4) y `metaPixelId` en `js/config.js`. Se registran: ver unidad, contacto por WhatsApp, consulta enviada, recorrido 360° y Street View.
