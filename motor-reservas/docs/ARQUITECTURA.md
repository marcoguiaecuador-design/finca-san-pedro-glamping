# Backend y operación del piloto v2

## Implementado localmente

```mermaid
flowchart LR
  H[Huésped: fechas y composición] --> Q[Motor de precios compartido]
  Q --> API[API local Node.js]
  API --> DB[(SQLite persistente)]
  DB --> B[Bandeja de administración]
  DB --> O[Cola de avisos]
  O --> W[Worker SMTP pendiente de configurar]
  W --> E[Correo principal y copia]
  B --> V[Corroborar datos y anticipo]
  V --> T[Confirmación en una transacción]
  T --> DB
```

La API y navegador usan el mismo motor `assets/booking.js`: no hay dos implementaciones de la fórmula. El cliente calcula para mostrar, pero el servidor calcula nuevamente y guarda una cotización propia. Nunca acepta el precio que envíe el navegador. El catálogo/tarifa se lee en el servidor desde su archivo de configuración; el estado operativo actual vive en la base.

Componentes: Node.js 24 con SQLite integrado, archivos HTML/CSS/JS sin npm, con listado y detalle en páginas separadas, worker Python estándar para SMTP. `node:sqlite` está disponible en el entorno, pero su condición de API experimental en Node 24 es una limitación del piloto: evaluar/controlar versión y migración antes del uso público. No hay licencia de PMS ni una suscripción contratada; hosting, correo, dominio y respaldos pueden generar costos.

## Tablas que usa realmente

`backend/store.cjs` crea el esquema SQLite:

- `units`: estado operativo persistente por unidad física.
- `quotes`: búsqueda, distribución, desglose, versión y vencimiento de 15 minutos.
- `requests`: contacto mínimo, cotización asociada, estado e idempotencia.
- `blocks`: reservas externas, confirmaciones y mantenimiento con llegada/salida y liberación lógica.
- `audit`: cambios administrativos y solicitudes, sin endpoint de borrado.
- `outbox`: aviso persistido junto a la consulta, estado, intentos y error de envío.

`backend/schema.sql` se conserva únicamente como referencia inicial de una futura migración PostgreSQL. No es el esquema del piloto ni una migración lista para ejecutar sobre SQLite.

## Disponibilidad y solapamientos

El inventario se deriva de estado operativo y bloqueos activos que intersectan `[llegada,salida)`. Con seis unidades verificadas, la suma nominal es 20 personas; una unidad ocupada resta su capacidad a esa fecha. No se publican datos del titular en la consulta pública de disponibilidad.

El propietario comunicó reserva del Domo 31/12/2026–01/01/2027. Está en la base privada de esta instalación. Ninguna noche del 01/01 queda ocupada por esa reserva. Aun así, antes de vender debe estar resuelta la limpieza entre salida y llegada.

Las escrituras usan `BEGIN IMMEDIATE` y los triggers SQLite rechazan cualquier INSERT o UPDATE que solape noches de la misma unidad. La prueba con dos conexiones independientes demuestra una aceptación y un rechazo al competir por la misma noche. Cuando se confirma un grupo, se valida precio, composición y cada unidad; si hay conflicto se revierte todo. No se permite confirmar las primeras habitaciones y fallar después dejando una reserva parcial.

Las solicitudes no bloquean inventario: varias personas pueden consultar el mismo cupo. Solo la confirmación de administración o una reserva externa corroborada ocupa noches. Esto evita que consultas sin anticipo consuman cupo indefinidamente. Si se añaden holds más adelante, tendrán vencimiento, expiración explícita y la misma protección transaccional. No se han implementado holds ni un temporizador de escasez.

## Flujo público y administrativo

1. El huésped consulta fechas y composición. Cada ficha compatible cotiza la misma composición del buscador. Si se necesitan varias habitaciones, se propone distribución completa al menor importe, sin repetir unidades ni pedir al huésped repartos por persona.
2. El servidor guarda una cotización válida por 15 minutos. Permanece sin compromiso ni bloqueo.
3. El huésped autoriza el contacto y solicita revisión. Contacto, referencia de tarifa y aviso se guardan juntos. Una clave de idempotencia evita duplicados en reintentos de la misma solicitud.
4. Administración ve la solicitud. El worker envía correo al principal y copia una vez configurado; si falla, queda visible y se puede reintentar.
5. Administración verifica persona de contacto, composición, camas/preferencias, condiciones, disponibilidad y anticipo aplicable; marca la corroboración.
6. Al confirmar, el servidor recalcula con tarifa vigente, comprueba que versión/total no hayan cambiado y vuelve a consultar inventario dentro de la transacción. Una cotización con más de 15 minutos puede confirmarse únicamente tras esa revalidación de igual tarifa; un cambio de importe/version exige nueva aceptación.
7. La reserva queda `confirmed` y ocupa todas sus habitaciones. El personal comunica al huésped la confirmación por un canal acordado. No se envía confirmación automática ni se presume pago a partir de la consulta.
8. Cancelar solicitud libera todas sus asignaciones, conserva la solicitud y añade auditoría. Un bloqueo externo se libera individualmente con confirmación.

El registro de un pago sigue siendo una verificación humana fuera del piloto. No existe conciliación bancaria, pasarela, factura ni libro de caja implementado. La marca de corroboración no sustituye esos registros contables.

## API implementada

| Método y ruta | Acceso | Resultado |
|---|---|---|
| GET `/api/catalog` | Público local | Catálogo y unidades sin cupo para fechas/composición |
| POST `/api/quotes` | Público local | Distribución y precio calculados por servidor |
| POST `/api/requests` | Público local | Consulta persistida, sin bloqueo; exige UUID de idempotencia |
| GET `/api/admin/inbox` | Clave de administración | Consultas, calendario, avisos y auditoría |
| POST `/api/admin/blocks` | Administración | Reserva externa o mantenimiento con fechas |
| POST `/api/admin/release-block` | Administración | Liberación lógica de bloqueo externo |
| POST `/api/admin/unit-status` | Administración | Cambio operativo persistente |
| POST `/api/admin/confirm` | Administración | Confirmación completa tras corroboración |
| POST `/api/admin/cancel-request` | Administración | Cancelación y liberación completa |

Conflictos de disponibilidad y tarifa devuelven 409. Datos inválidos, 400. Administración sin clave, 401. Host/origen ajenos, 403. Ninguna ruta sirve `backend`, bases, documentos o `.env`; solo HTML permitido y recursos de `assets`. La clave de administración no se guarda en localStorage/cookies ni en el código del cliente.

## Avisos y recuperación

La bandeja interna ya funciona, con actualización cada 30 segundos durante una sesión abierta. El servicio de correo está preparado y **no activado**: falta configurar credenciales y programar el worker en el servidor donde se despliegue.

Destinatario `fincasanpedroglamping@gmail.com`; copia `tripstravelecuador@gmail.com`, autorizados por el propietario. El aviso incluye identificador, fechas, composición, unidades y total; no incluye documentos ni datos bancarios. El worker usa STARTTLS con validación de certificado, reintenta hasta cinco veces y conserva el resultado. No imprime credenciales ni respuestas SMTP sensibles. Usa Message-ID estable; una caída después de aceptación SMTP puede producir un aviso duplicado en el reintento. No promete entrega exactamente una vez ni lectura.

## Cómo operar y actualizar

El panel permite registrar un bloqueo con unidad, llegada, salida, tipo y referencia, y cambiar estado operativo. No hace falta editar HTML para actualizar cupo. Las tarifas/capacidades se cambian por el momento en `config.js` del servidor, con nueva `priceVersion`, revisión y reinicio. Editar el archivo público del navegador no cambia una cotización ya guardada ni la API que siga ejecutándose.

No hay sincronización con la hoja maestra, Booking o Airbnb: decidir una fecha de migración, importar y conciliar todas las reservas activas y obligar a registrar cada canal en la misma fuente. Las hojas maestras locales se corrigieron como documentación de capacidad/estado. Se verificó después que el maestro vigente de Drive ya coincide en capacidades y estados, sin modificarlo; no se importó su agenda completa y no es una API viva. No operar este piloto como segunda agenda independiente en producción.

## Copias de seguridad

SQLite debe respaldarse mediante su API de backup, no copiando solo el archivo principal mientras hay transacciones WAL activas. `backend/backup.cjs` crea una copia consistente y verifica integridad. Guardar copias privadas fuera del directorio servido, idealmente también fuera del equipo/servidor; no se configuró almacenamiento externo. Se probó abrir una copia y recuperar reservas/bloqueos.

Para restaurar: detener servidor y worker, conservar la base anterior, abrir/verificar el respaldo y definir `FSP_DB_PATH` hacia la copia restaurada antes de arrancar. Una copia que aún no pasó restauración y conciliación no se da por válida para operación.

## Antes de uso público

El servidor se limita intencionalmente a localhost y una clave compartida para el piloto. No constituye un backend de producción expuesto a Internet. Completar:

- Identidad individual, sesiones, roles y auditoría por persona; recuperación de acceso y límites de intentos persistentes. La clave compartida solo identifica «administración».
- Hosting siempre encendido, almacenamiento persistente, HTTPS, origen/Host y cabeceras de proxy configurados correctamente. La API local no admite directamente el origen de GitHub Pages.
- Retención de datos, respaldos automáticos y restauración ensayada, monitoreo y alertas de cola fallida, limpieza de cotizaciones huérfanas, límites públicos distribuidos si se despliega en varias instancias.
- Integración con el backend de Andes PMS si su arquitectura lo permite. Si hay varias instancias, usar PostgreSQL con una restricción de exclusión de rangos y adaptar el esquema completo, no SQLite en discos separados.
- Migración de reservas/estados, comprobación física de capacidades/camas, pruebas con el equipo y conciliación financiera.

No se cambió DNS, se contrató hosting, se publicó el frontend ni se enviaron correos.

Referencias técnicas oficiales: [Node.js SQLite](https://nodejs.org/docs/latest-v24.x/api/sqlite.html), [transacciones SQLite](https://www.sqlite.org/lang_transaction.html), [rangos y exclusión PostgreSQL](https://www.postgresql.org/docs/current/rangetypes.html), [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Revisión de planes, importes y detalle v3

`search.plan` selecciona Plan 1 o Plan 2 y se valida contra una lista cerrada. El mismo motor cliente/servidor aplica las bases y adicionales propios de cada plan. Servicio vigente: 5%; IVA 15% incluido. La versión de precios cambió: cotizaciones anteriores requieren recálculo y nueva aceptación.

Se preservan importes internos en centavos; el precio final se redondea a dólares por habitación/estadía. `display` contiene componentes enteros reconciliados con una línea de redondeo. El anticipo es 50% o 100% según anticipación, redondeado al dólar, y `balance = total - deposit`. Para reservas de 8–14 días se indica la fecha y hora límite de saldo, 72 horas antes del check-in. No se añade IVA ni servicio después del precio anunciado.

El listado enlaza a `estadia.html` con fechas, composición, plan y unidades, sin nombres/contactos en URL. El detalle valida la selección y vuelve a consultar/cotizar en el backend; no confía en importes del enlace. Solo esa página inicia la solicitud. Plan, total, anticipo y saldo quedan en la instantánea guardada y son visibles para administración.

PayPhone Personal se gestiona manualmente: personal genera y comparte enlace/QR por reserva después de corroboración. No hay API, webhooks, QR ficticios ni confirmación por redirección o captura. No se presuponen diferidos; el proveedor y el banco muestran elegibilidad.
