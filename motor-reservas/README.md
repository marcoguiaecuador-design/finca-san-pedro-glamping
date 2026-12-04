# Reservas Finca San Pedro · piloto local v2

Cotización automática por edades y varias habitaciones, calendario persistente, solicitudes y revisión administrativa. No publicado ni conectado a GitHub, OTA o procesadores de pago.

## Dos formas de abrir

### Vista HTML / GitHub Pages: demo de precios

Abrir `index.html` conservando `assets` a su lado. Cotiza con las reglas aprobadas, pero no consulta inventario ni guarda solicitudes: solo prepara un borrador de WhatsApp. El aviso demo permanece visible. GitHub Pages no ejecuta el backend.

### Piloto con base de datos y administración

Requiere Node.js 24 con `node:sqlite`. Sin paquetes npm. Desde la carpeta `motor-reservas`:

```bash
read -rsp 'Crea una clave local de administración (24 caracteres o más): ' FSP_ADMIN_TOKEN
export FSP_ADMIN_TOKEN
node backend/server.cjs
```

Abrir `http://127.0.0.1:8765` y `http://127.0.0.1:8765/admin.html`. La clave se usa solo en memoria y no se guarda en el navegador. Para salir, usar «Salir y olvidar clave». El servidor escucha únicamente en localhost y acepta ese Host/origen. No exponerlo públicamente ni cambiarlo a `0.0.0.0` sin completar la adaptación de seguridad descrita en arquitectura.

La copia maestra vigente de Drive ya coincide con el catálogo (operativas y 20 personas); no se ha importado su agenda completa. Antes de usar el piloto en operación, conciliar e importar todas las reservas activas.

La base por defecto está en `backend/data/reservas.sqlite`. Permanece al cerrar/reabrir el servidor. Puede cambiarse con `FSP_DB_PATH` a una ruta privada persistente. No borrar este directorio ni subirlo a GitHub. Las reservas no viven en el HTML ni en localStorage.

**En esta instalación local** ya se registró, sin datos del huésped, la reserva externa del Domo del **31/12/2026 al 01/01/2027** comunicada por el propietario. El ZIP y GitHub excluyen la base privada: al trasladar el proyecto hay que transferir la base de forma privada o registrar nuevamente las reservas existentes desde administración. Un nuevo servidor con base vacía no representa el inventario real de la finca.

## Cotizador y reglas confirmadas

El propietario confirmó el 03/12/2026:

- Seis unidades: Domo 4 personas; Estándar 1 y 2, 2 cada una; Junior 2; Master 5; Deluxe 5. Master y Domo operativos. Capacidad nominal total: 20.
- Bases netas/noche para dos personas, Plan 1 / Plan 2: Domo $170 / $220; Estándar $70 / $105; Junior $115 / $150; Master $140 / $185; Deluxe $90 / $125.
- Adicional adulto/noche Plan 1 / Plan 2: Domo $40 / $55; Master $30 / $45; Deluxe $25 / $40. No hay adicionales en Estándar/Junior.
- Bebés de 0–5 años sin cargo y contando en capacidad; niños de 6–12 al 50% del adicional al exceder las plazas incluidas. Desde 13 años: tarifa de adulto. Todos requieren supervisión adecuada; la distribución tarifaria no verifica tutores legales.
- La última instrucción del propietario sustituye la interpretación anterior de tarifas netas: bases y adicionales del catálogo son importes con IVA 15% y servicio 5% incluidos. No se añade 20% a esos valores. El total por habitación y estadía se cierra al múltiplo de $10 más cercano; empates hacia arriba. Después se suman habitaciones. El anticipo sigue siendo 50% o 100%, sin alterar porcentajes para hacerlo múltiplo de diez. El desglose interno separa los conceptos desde el precio final y conserva centavos, con reconciliación exacta. No constituye facturación fiscal.

Las dos plazas incluidas se asignan primero a adultos y luego a niños; bebés no consumen plazas tarifarias, pero sí aforo. No se descuentan plazas sin usar. Las bases y adicionales de ambos planes proceden de `Hospedaje` del tarifario oficial; no se mezclan las otras bases de la hoja de incremento Rack. Plan 2 añade cena con entrada, plato fuerte, postre y bebida al hospedaje, desayuno y actividades coordinadas.

Precios comerciales de referencia para dos personas, una noche (IVA y servicio incluidos):

| Alojamiento | Plan 1 | Plan 2 |
|---|---:|---:|
| Domo | $170 | $220 |
| Estándar 1 / Estándar 2 | $70 | $110 |
| Junior | $120 | $150 |
| Master | $140 | $190 |
| Deluxe | $90 | $130 |

Las bases fuente $105/$115/$125/$185 se conservan en el catálogo para trazabilidad; los totales finales de la tabla reflejan el cierre en decenas solicitado. Con adicionales, niños y varias noches se calcula el importe completo antes de cerrarlo por habitación/estadía. No se debe sumar nuevamente IVA o servicio a esta tabla. Las cotizaciones de WhatsApp generadas por la web comparten el motor; las respuestas manuales y otros sitios deben usar esta misma regla. No se modificaron canales externos ni el tarifario en Drive.

Ejemplos de una noche: familia de 2 adultos, 1 niño y 1 bebé en Deluxe: Plan 1 $100 / Plan 2 $150. Seis adultos: Plan 1 $210. Veinte adultos: Plan 1 $910. La distribución automática puede elegir una combinación distinta si hay reservas o bloqueos.

El buscador superior concentra fechas, plan, adultos, niños, bebés y un botón de consulta. Cada ficha compatible muestra su precio total automáticamente y enlaza a `estadia.html`, donde solo aparece la selección elegida (una unidad o el grupo), con fotos, detalles y «Reservar». Se puede cambiar de plan también en esa página. No hay controles de composición por habitación ni cobros automáticos.

Se incorporaron imágenes del portafolio de servicios de 2025 para Domo y Estándar 1/2. Junior conserva sus dos fotos verificadas. Deluxe muestra la versión completa de su foto disponible, sin duplicarla como si fuera otro ángulo. No se inventaron imágenes. Para ampliar las galerías de Deluxe y Master faltan fotografías actuales identificadas por unidad. Grupos institucionales reciben una base sin descuento automático; camas separadas, distribución y necesidades particulares se coordinan con administración. No se incluyen servicios no descritos ni recargos estacionales sin regla aprobada.

El anticipo conserva la política: 0–7 días, 100%; 8–14 días, 50% y saldo hasta 72 horas antes del check-in (14h00); 15 días o más, 50% y saldo a coordinar. Se redondea el anticipo al dólar más cercano y el saldo es la diferencia exacta: total $110 → anticipo $55 y saldo $55. No se aplica 100% a todas las reservas. Las fechas del buscador quedan vacías inicialmente para que el huésped elija su viaje, sin asumir una llegada inmediata.

## Cómo actualizar disponibilidad

1. Entrar en `admin.html` con el piloto funcionando.
2. En «Registrar reserva externa o bloqueo», elegir unidad, llegada, salida, tipo y referencia interna.
3. Guardar: el calendario descuenta esas noches de inmediato. Si se solapan con otro bloqueo, rechaza el cambio.
4. Para mantenimiento de fechas concretas, registrar bloqueo; para cierre indefinido, cambiar estado operativo. Las reservas existentes se conservan y deben revisarse si cambió la operación.
5. Para liberar, usar «Liberar bloqueo» con confirmación. Una solicitud web confirmada se cancela completa para liberar todas sus habitaciones.

El intervalo es `[llegada,salida)`: una reserva del 31/12 al 01/01 no ocupa la noche del 01/01. Limpiar y coordinar nueva llegada es tarea de operación. Las reservas de WhatsApp/Booking deben registrarse en este mismo calendario; aún no hay sincronización OTA.

## Solicitudes y avisos

Con backend, «Registrar solicitud de revisión» guarda contacto mínimo, distribución, tarifa calculada por servidor y aviso en cola, todo en una transacción. No bloquea inventario ni confirma. Administración ve nuevas consultas en la bandeja (actualización cada 30 segundos y botón manual), corrobora condiciones/anticipo y confirma. Se revalida cupo y precio; se confirman todas las unidades o ninguna. Los reintentos no crean solicitudes duplicadas si usan la misma clave de idempotencia.

Destinatario autorizado: `fincasanpedroglamping@gmail.com`; copia: `tripstravelecuador@gmail.com`.

El correo **aún no está activado**: faltan credenciales SMTP y un worker ejecutándose. No se envió ningún correo durante el desarrollo. Consultar `backend/.env.example` (no se carga automáticamente; configurar variables de entorno). Una vez configurado, el comando de envío es:

```bash
python3 backend/send-notifications.py --send
```

En el despliegue, ejecutar ese worker periódicamente mediante el servicio del servidor. Reintenta hasta cinco veces, conserva errores y muestra estado en bandeja. SMTP aceptado no garantiza llegada a bandeja de entrada ni lectura. Puede haber duplicados si el proceso cae después de que SMTP acepta el mensaje; el identificador se mantiene para detectarlos. La confirmación final al huésped es manual; no hay cobro, comprobante ni factura automática.

## Pruebas

```bash
node tests/booking.test.cjs
node tests/backend.test.cjs
node tests/http.test.cjs
```

Crear un respaldo consistente en una ubicación privada nueva con `node backend/backup.cjs /ruta/privada/respaldo-nuevo.sqlite`. No copiar solo el archivo principal si el servidor está usando WAL.

Verifican 22 casos: familias, grupos, límites, impuestos, reparto, persistencia tras reapertura, idempotencia, expiración, autorización, privacidad, manipulación de total, confirmación completa y dos conexiones simultáneas compitiendo por una unidad. Los tests no envían emails y usan bases temporales. La interfaz fue comprobada con datos ficticios en un servidor de prueba separado de la base privada.

## GitHub Pages y despliegue posterior

El contenido de esta carpeta es la raíz de la futura entrega. `.github/workflows/pages.yml` se ejecuta solo manualmente. Publica exclusivamente `index.html`, `estadia.html` y `assets`: no sube administración, base, backend, credenciales ni documentación. En Settings → Pages elegir GitHub Actions, y ejecutar el workflow solamente cuando se autorice publicar. Si se copia como subcarpeta de otro repositorio, ajustar rutas del workflow.

Para inventario compartido entre administración y visitantes hace falta un backend en un servicio siempre encendido y almacenamiento persistente. Pages por sí solo seguirá siendo demo. Preferir reutilizar Andes PMS tras revisar su API; si se usa este piloto como base, completar autenticación individual, HTTPS, respaldos/restauración, alertas y despliegue descritos en [arquitectura](docs/ARQUITECTURA.md). No se contrató hosting ni se cambió dominio/DNS.

## Archivos importantes

- `assets/config.js`: reglas públicas confirmadas y catálogo. No incluir secretos ni datos reales de reservas.
- `assets/booking.js`: único motor de precios/distribución, compartido por navegador y servidor.
- `backend/store.cjs`: persistencia SQLite, control de solapamientos y auditoría.
- `backend/server.cjs`: API y servidor local; sirve solo rutas públicas permitidas.
- `admin.html`: panel del piloto.
- `backend/send-notifications.py`: cola SMTP separada.
- [Fuentes y decisiones](docs/FUENTES.md), [arquitectura](docs/ARQUITECTURA.md).

Fotos y logo se conservan de la web aportada por el propietario. Ambas Estándar comparten foto de categoría. No se incluyeron datos financieros ni hojas maestras privadas en el paquete.

## PayPhone Personal, sin API

La web prepara la solicitud y comunica total, anticipo y saldo. Administración corrobora cupo y condiciones, genera en PayPhone Personal un enlace o QR por cada reserva y por el importe del anticipo aplicable, y lo comparte por el contacto acordado. No se usa un enlace genérico ni se genera un enlace ficticio. No se recopilan tarjetas ni CVV. No se ha activado integración Business/API. La verificación del pago y la confirmación al huésped son manuales. El 5% de servicio configurado es una regla comercial de la finca; no se presenta como una comisión calculada por PayPhone.

Según el [centro de ayuda oficial de PayPhone](https://help.payphone.app/hc/es/articles/31454433855899-Diferidos-con-intereses), los diferidos con intereses pueden aparecer a 3/6/9/12 meses desde $50 en tarjetas de crédito ecuatorianas elegibles. El banco determina intereses y elegibilidad; TAP Personal no admite diferidos. El importe mínimo aplica al cobro del enlace, no al total de estadía. Esta información queda como referencia interna: la página comercial solo indica los medios de pago, sin mencionar proveedor, API ni diferidos. No se cambia el anticipo para alcanzar ese mínimo.

## Revisión comercial de la consulta

Las fichas no muestran precios antes de consultar fechas y huéspedes. Editar la búsqueda oculta la cotización anterior. Para una sola habitación se muestran únicamente unidades disponibles cuya capacidad cubra a todos los huéspedes, incluidos bebés. Si ninguna unidad disponible aloja al grupo completo, se muestran exclusivamente los alojamientos de una propuesta conjunta completa; nunca una oferta parcial.

La web conserva el aviso de demostración cuando no existe un calendario conectado. Presenta efectivo, transferencia y tarjetas mediante enlace o QR, sin detalles de herramientas internas. Las condiciones de cancelación son visibles y su aceptación expresa es obligatoria antes de solicitar la reserva; se aplican también a pagos con tarjeta, respetando las devoluciones previstas. No se activaron pagos ni avisos de correo.

Verificación de interfaz: `node tests/public-ui.test.cjs` cubre inicio sin precios, pareja, 3/4/5 personas, bebés, grupos y eliminación de lenguaje operativo.

## FAQs y elección directa

Acceso rural, finca en funcionamiento, clima/escaleras/servicios, llegada/salida/inclusiones, anticipo/confirmación, cancelaciones, reprogramaciones, precios y disponibilidad están agrupados en nueve desplegables. Los enlaces directos abren la respuesta correspondiente. Cada habitación elegible tiene «Elegir esta habitación» y conserva «Ver fotos y detalles». En grupos, el botón elige la propuesta completa, sin ofrecer una parte como si cubriera a todos.

## Retención temporal de cupo para pago

El panel permite retener la solicitud por 60 minutos después de revisar datos y tarifa. El backend admite 30/60/120 minutos. La retención bloquea todas las unidades o ninguna; al vencer se libera, al confirmar se conserva como reserva permanente y al cancelar se libera por completo. No modifica el anticipo ni cobra ni envía confirmación. Revalidar y renovar antes de aceptar pagos tardíos. La limpieza de vencimientos es transaccional y se ejecuta al consultar disponibilidad o administración.
