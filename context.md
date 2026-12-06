# LTJ APP — Contexto del Proyecto

## 1. Descripción del negocio
Empresa de transporte de carga por carretera que opera actualmente con **2 camiones de 1,8 toneladas**, prestando servicios a distintas empresas del rubro de la construcción.

Al finalizar cada viaje solicitado, se entrega una **boleta / report** que respalda el servicio realizado. Al cierre de cada mes, se consolida la información por obra para emitir el **Estado de Pago** en formato Excel y gestionar la cobranza (incluyendo recepción de **HES** y control de plazos de pago).

---

## 2. Problemas principales a resolver
1. **Tracking de pagos, HES y morosidad:**
   - Saber exactamente cuánto tiempo lleva pendiente cada obra desde la emisión/envío del Estado de Pago.
   - Visualizar rápidamente qué obras están pendientes de HES o pendientes de pago.
   - Recibir **alertas** cuando se acerque o venza el plazo de pago pactado con cada obra (ej. 30 días, 45 días, u otro plazo específico).
2. **Automatización del cierre de mes:**
   - Eliminar el proceso manual de revisar talonarios físicos el último día del mes y armar hojas de cálculo una por una.
   - Generar automáticamente los archivos Excel de **Estado de Pago** por cada obra con un clic.

---

## 3. Entidades y reglas del dominio
- **Constructora (`1 : N` con Obra):** Empresa cliente principal.
- **Obra:** Proyecto específico de una constructora.
  - Tiene **1 o más representantes** encargados de recibir el Estado de Pago.
  - Define su propio **plazo de pago** en días (ej. <30, 30, 45 días).
- **Camión:** Vehículos de la flota (actualmente 2 camiones de 1,8 toneladas).
- **Conductor:** Choferes asignados a los viajes/camiones.
- **Viaje / Boleta (Report):**
  - Número de boleta / report
  - Fecha del viaje
  - Inicio de ruta (origen)
  - Destino
  - Valor del viaje
  - Asociación a Obra, Camión y Conductor
- **Estado de Pago (EDP):**
  - Consolidado mensual (Excel) por Obra con el listado de reports del período.
  - Registro de fecha de envío, número/estado de **HES**, fecha estimada de pago y estado (pendiente, con HES, pagado, vencido).

---

## 4. Decisiones de plataforma y UX
- **Tipo de plataforma:** **Web App Mobile-First / PWA** (instalable en Android como aplicación y totalmente usable en PC).
  - **Perfil operativo (socio):** Uso principal desde **Android** para registro rápido, consulta de estado y recepción de alertas.
  - **Perfil administrativo:** Uso principal desde **PC** para mantenedores, cierre de mes, descarga/envío de Estados de Pago en Excel y control de cobranza.
- **Dispositivos objetivo actuales:** Android (ambos socios) + PC de escritorio/notebook.

---

## 5. Stack tecnológico
*Por definir* (ej. frontend React/Next.js o Vite PWA, backend/BD tipo Supabase/PostgreSQL o Node + SQLite/Postgres, exportación `.xlsx`).

---

## 6. Convenciones del repositorio
- Rama principal: `main`
- Autenticación Git: HTTPS (Git Credential Manager)
