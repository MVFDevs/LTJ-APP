# PWA móvil + desktop

> Un solo código responsive, instalable en Android y en PC. No es una app nativa ni requiere tiendas.
> Stack: Vite + React + `vite-plugin-pwa` (Workbox) + Supabase.

---

## 1. Objetivo

- **Móvil (Android, uso en terreno):** registrar reports rápido, ver alertas, borradores offline.
- **Desktop (administración):** cierre de mes, EDP, pagos parciales, auditoría y PDF.
- **Misma app, mismo deploy:** `app.leontribujuda.cl` en Cloudflare Pages.
- **Instalable** desde el navegador en ambos dispositivos, con ventana propia (`standalone`).

---

## 2. Manifest

```json
{
  "name": "LTJ APP — León Tribu Judá",
  "short_name": "LTJ APP",
  "description": "Gestión de transporte, reports y estados de pago",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#0B0F14",
  "theme_color": "#0B0F14",
  "lang": "es-CL",
  "orientation": "any",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "shortcuts": [
    { "name": "Nuevo Report", "url": "/reports/nuevo" },
    { "name": "Estados de Pago", "url": "/pagos" }
  ]
}
```

- Iconos: 192, 512 y maskable 512; `apple-touch-icon` 180 para iOS.
- `theme_color` y `background_color` alineados al tema oscuro `#0B0F14`.

---

## 3. Service worker

Configuración con `vite-plugin-pwa`:

- `registerType: 'prompt'`: mostrar "Nueva versión disponible" y actualizar solo cuando el usuario acepte.
- **Precache:** app shell, fuentes, iconos y página offline.
- **Runtime caching:**
  - Assets estáticos: `StaleWhileRevalidate`.
  - Imágenes: `CacheFirst` con expiración.
  - **Supabase Auth/REST/Storage: `NetworkOnly`.** No cachear tokens ni respuestas sensibles en el service worker.
  - Navegación: `NetworkFirst` con fallback a `index.html` y página offline.
- **No cachear** `POST/PATCH/DELETE`.
- Limpiar caches antiguas en `activate`.

La capa offline de datos vive en **IndexedDB (Dexie + TanStack Query)**, no en el service worker.

---

## 4. Responsive

| Breakpoint | Layout |
|---|---|
| `< 768 px` | Bottom nav, cards, formularios a una columna, touch targets ≥ 48 px |
| `768–1023 px` | Bottom nav o rail compacto; cards; tablas con scroll horizontal |
| `≥ 1024 px` | Sidebar 240 px, contenido hasta 1200 px, tablas y dashboard en dos columnas |

- Respetar `env(safe-area-inset-*)` en móvil.
- Desktop: hover, atajos de teclado y tablas densas.
- Móvil: nada depende de hover; botones y campos de 48 px mínimo.

---

## 5. Instalación

- **Android Chrome:** `beforeinstallprompt` → botón "Instalar LTJ APP"; fallback con instrucciones del menú.
- **Desktop Chrome/Edge:** icono de instalar en la barra de direcciones; botón propio en la app.
- **iOS Safari:** "Agregar a pantalla de inicio"; no hay `beforeinstallprompt` y las notificaciones push son limitadas. No es un objetivo del MVP.
- Detectar modo instalado con `matchMedia('(display-mode: standalone)')`.

---

## 6. Offline

- Borradores de formularios en IndexedDB con debounce.
- Cola `outbox` con `client_id` UUID e idempotencia.
- Sincronización al evento `online`, al volver a foco y con reintento manual.
- Banner "Sin conexión" y "datos sin actualizar".
- La sesión de Auth no bloquea el borrador; al reconectar se refresca el token antes de sincronizar.

Detalle en `docs/stack.md` §7.

---

## 7. Pruebas

- **Lighthouse:** PWA instalable, manifest e iconos válidos.
- **Playwright:** 390 × 844 (móvil) y 1440 × 900 (desktop); flujo de instalación y offline.
- **Manual Android:** instalar, modo avión, crear borrador, reconectar, verificar sincronización.
- **Manual desktop:** instalar en Chrome/Edge, abrir en ventana propia, generar un PDF.
- Verificar que el service worker **no** cachee llamadas a Supabase.
- Probar actualización de versión: el prompt aparece y no rompe la sesión.

---

## 8. Límites conocidos

- iOS: instalación manual y push limitado; el MVP apunta a Android + desktop.
- El navegador puede desalojar IndexedDB bajo presión de almacenamiento; opcional `navigator.storage.persist()`.
- HTTPS es obligatorio para service worker e instalación (Cloudflare lo entrega).
- No se cachean datos sensibles de Supabase en el service worker.
