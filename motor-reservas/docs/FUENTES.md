# Revisión de fuentes · 3 de diciembre de 2026

## Plan de Negocios 2026–2028

Versión 2.0, corte 14 de julio de 2026. [Documento en Drive](https://docs.google.com/document/d/1KT2WR0l-HPiJKPsc7VnJFj_DgP2gT-P5iN7qF-KIs6g/edit). Lectura realizada; la última modificación indicada por Drive es 26 de agosto de 2026. Copia local: `/home/marquinho/Documentos/Finca San Pedro Glamping/PLAN DE NEGOCIOS.md`.

Fuente de bases netas, IVA de referencia 15%, estados del Domo/Master, anticipos, cancelaciones y propósito de hospitalidad regenerativa. La copia local original registraba STD-02 y JUN-01 con 5 personas; el documento Drive registra 2 para ambas. No se usa la suma de capacidad como aforo comercial.

## Tarifas Rack 2026 — fuente oficial aportada por el propietario

[Libro oficial](https://docs.google.com/spreadsheets/d/1z3G1HbcDWuiH_jnxIdWVhjv29mCRRiukW-NexGcQwhY/edit). Consultado por conector y lectura acotada `Hospedaje!A1:F18`; metadatos de Drive: modificación 9 de septiembre de 2026.

| Categoría / unidad | Plan 1 | Plan 2 | Capacidad Rack | Área | Adicional Plan 1 / 2 |
|---|---:|---:|---:|---:|---|
| Estándar / STD-01, STD-02 | $70 | $105 | 2 cada una | 16 m² | N/A |
| Deluxe / DEL-01 | $90 | $125 | 5 | 25 m² | $25 / $40 |
| Junior / JUN-01 | $115 | $150 | 2 | 42 m² | N/A |
| Master / MAS-01 | $140 | $185 | 5 | 36 m² | $30 / $45 |
| Domo / DOMO-01 | $170 | $220 | 4 | 64 m² | $40 / $55 |

`Hospedaje` no explicita en su encabezado si incluye impuestos ni el número base de huéspedes. `Incremento tarifas rack ` sí declara base 2 pax, con otras cifras:

| Categoría | Neto | Servicio 10% | IVA 15% | Final publicado |
|---|---:|---:|---:|---:|
| Estándar | $64 | $6,40 | $9,60 | $80 |
| Con Tina | $80 | $8 | $12 | $100 |
| Suite Jacuzzi | $112 | $11,20 | $16,80 | $140 |
| Domo | $152 | $15,20 | $22,80 | $190 |

La suma es neto + 10% del neto + 15% del neto, pero no se da por validada la regla fiscal ni el mapeo de Suite Jacuzzi a Junior/Master. Hay una discrepancia comercial frente a la tabla de planes. No se seleccionó automáticamente la tabla Rack de incremento como tarifa vigente.

Decisión inicial del prototipo v1 (sustituida por confirmación del propietario indicada al final): Plan 1 + IVA y suplementos manuales. En v2 se calculan Plan 1, adicionales por edad, servicio 10% e IVA 15%, con base neta para dos personas confirmada expresamente. Plan 2 y experiencias permanecen fuera del cotizador.

Horarios en `Politicas Operativas`: check-in 14h00, check-out 12h00. Jacuzzi bajo reserva, cabalgatas sujetas a clima, mascotas por consultar. No se prometen jacuzzi privado, cena ni cabalgatas en todas las categorías.

## Fuente maestra

La [URL maestra del plan](https://docs.google.com/spreadsheets/d/1OYqF4aMkp8EUFKRIdfUI72JXwd8eEUDjsEnjGybfClA/edit) devolvió 404 con el conector disponible. No se concluye que el archivo no exista: puede ser un problema de acceso o una referencia antigua.

Sí fue accesible el archivo local `/home/marquinho/Documentos/Finca San Pedro Glamping/Análisis Datos Financieros 2025 - 2026/Sistema Maestro de Reservas y Operación _ Finca San Pedro.xlsx`, pestaña `Unidades`, A1:L7. Confirmó bases, estados, seis códigos y las capacidades originales 4/2/5/5/5/5. No se importaron reservas ni información financiera a la web. Esa copia no acredita disponibilidad actual.

El propietario confirmó el 3 de diciembre que ambas Estándar tienen 2 personas. Se corrigieron el plan local (STD-02 y suma nominal de 26 a 23) y la copia maestra `Unidades!E4`, manteniendo respaldo y sin cambiar Junior. Esa instrucción resuelve la capacidad de STD-02 por encima del dato histórico. La confirmación posterior del propietario resuelve también JUN-01 con 2; se corrigió en las fuentes editables locales.

## Recursos locales y contexto adicional

Logo y fotos desde `/home/marquinho/Documentos/Finca San Pedro Glamping/assets/images/`; descripciones contrastadas con su `index.html`. Se copiaron únicamente recursos públicos de alojamiento.

Se revisó el índice de la [carpeta de proyecto aportada](https://drive.google.com/drive/folders/1rS-oZIZW_5zEyXq-c0GPV5z4MgnpAB4S); no se afirma haber auditado todos sus documentos. El documento «IA Finca San Pedro repositorio» y la web local coinciden en WhatsApp +593 98 772 9387. Confirmarlo antes del lanzamiento.

## Pendientes identificados en v1 (resoluciones indicadas al final)

- Elegir entre esquema Rack de incremento y Plan 1/2; definir IVA, servicio y bases con contabilidad.
- Confirmar suplementos por ocupación/edad, inclusiones y políticas estacionales.
- Resolver capacidad de Junior y verificar físicamente áreas, camas y servicios.
- Cerrar novedades Domo/Master y sincronizar inventario con todos los canales.

## Decisiones posteriores confirmadas por el propietario · 03/12/2026

Esta actualización sustituye las decisiones provisionales de capacidad, operación y cálculo descritas arriba:

- Master: mantenimiento finalizado y operativa. Domo: operativo para nuevas reservas.
- Ambas Estándar con 2 personas cada una. Junior también con 2, según confirmación expresa. Capacidad nominal sumada: 20.
- Tarifas de Hospedaje Plan 1 netas para 2 personas; adicionales Deluxe $25, Master $30, Domo $40. Servicio 10% e IVA 15%, ambos sobre el neto más adicionales.
- Bebés 0–5 sin suplemento, contando en capacidad. Niños 6–12 al 50% del adicional cuando corresponda.
- Avisos a fincasanpedroglamping@gmail.com y copia a tripstravelecuador@gmail.com. Solo bandeja/cola local activas; SMTP pendiente de configurar.
- Reserva existente comunicada para DOMO-01 del 31/12/2026 al 01/01/2027, registrada en la base privada local. No se exporta esa base al ZIP ni a GitHub.

Se actualizaron el Plan de Negocios de Drive mediante edición acotada y lectura de comprobación, el plan local y la pestaña Unidades del maestro local (F2/F6 estados, E5 capacidad Junior, L2/L6 notas). Se conservaron respaldos y otras celdas/partes del XLSX. Las cifras históricas «total con IVA» del plan/maestro no incorporan servicio; no se alteraron registros financieros históricos. El cotizador v2 desglosa el servicio.

La hoja Rack se consultó como fuente; no se modificó ni se convirtió. Los documentos de contexto e históricos no se reescriben como si hubieran reflejado el estado operativo de diciembre en julio.

## Maestro vigente de Drive localizado posteriormente

Se localizó y leyó de forma acotada la pestaña Unidades de la [copia maestra actual en Drive](https://docs.google.com/spreadsheets/d/1h0-9DEsf2U_2gWCZ0ZfOmzPsxxj8v312/edit), archivo Excel con última modificación indicada el 02/12/2026. Ya registra Domo y Master operativos y capacidades 4/2/2/2/5/5. Por ello **no fue necesario modificar sus bytes ni sus reservas**. Esta fuente vigente confirma el catálogo v2 y sustituye la referencia antigua inaccesible del plan para futuras conciliaciones.

Se inspeccionaron únicamente los encabezados y seis filas de unidades; no se importó su agenda completa ni se presupone que la base local contenga todas las reservas de esa hoja. La disponibilidad pública real requiere esa migración conciliada antes del lanzamiento.


## Consulta pública simplificada y condiciones de llegada

Por instrucción del propietario se retiraron los ejemplos de composición y los controles de huéspedes por habitación. El cálculo se aplica a todas las fichas desde los datos del único buscador superior; para grupos, el reparto es automático.

El propietario precisó que el acceso desde la Panamericana es por camino empedrado y que se trata de una finca real en funcionamiento. Esta descripción prevalece sobre menciones antiguas a vía de tierra. No se inventaron distancias, tiempos, obligación de 4×4 ni garantía de acceso asfaltado. La web local aportada y el Plan de Negocios fundamentan horarios, escaleras en la mayoría de unidades, clima frío, coordinación de chimenea/jacuzzi, mascotas por consulta y anticipos/cancelaciones. Se advierte sobre labores, animales y sonidos propios de una finca, sin prometer silencio absoluto, accesibilidad universal ni equipamiento idéntico.


## Actualización comercial v3 · instrucción posterior del propietario

Se habilitan ambos planes con bases y adicionales de la tabla Hospedaje registrada arriba. El servicio de la web cambia de 10% a 5% por instrucción explícita, conservando IVA 15% incluido. Esta decisión sustituye la regla de servicio 10% del prototipo anterior, sin reescribir el tarifario oficial ni registros históricos. Los precios finales y anticipos se redondean al dólar; el saldo completa el total. Se conserva el anticipo 50%/100% según anticipación, con saldo 72 horas antes para 8–14 días.

PayPhone Personal será manual y sin API: cada enlace/QR se genera para una reserva y su anticipo tras revisión. La investigación de diferidos se apoya en el [artículo oficial de PayPhone](https://help.payphone.app/hc/es/articles/31454433855899-Diferidos-con-intereses), consultado el 03/12/2026. La elegibilidad corresponde al cobro y tarjeta, no se garantiza ni se simula en el motor.

### Revisión comercial solicitada el 03/12/2026

Precios ocultos hasta consultar; filtrado estricto por capacidad (bebés incluidos); grupos mediante propuesta completa. Cálculo y ajustes internos sin referencias públicas al redondeo. Medios de pago comerciales sin proveedor ni API. Se mantienen los anticipos y la escala de cancelación previamente acordados, aclarando su aplicación a tarjetas sin crear una prohibición general de devoluciones.

### Sustitución de la interpretación de precios — 03/12/2026

El propietario confirmó expresamente **$220 finales en Domo Plan 2, con IVA y servicio incluidos**, y pidió aplicar el mismo criterio a todas las habitaciones. Esta instrucción comercial sustituye las referencias históricas a bases netas y cargos añadidos en este documento. Se conservan los números fuente de base/adicional y se interpretan como incluidos. Cierre comercial por habitación/estadía al múltiplo de $10 más cercano (empates hacia arriba); no se añaden nuevamente IVA 15% y servicio 5%. Versión `hospedaje-final-incluido-decenas-v4-2026-12-03`. No se modificaron las fuentes oficiales ni canales externos.

Fotografías adicionales extraídas del PDF local `Portafolio de Servicios FSG 2025.pdf`, páginas 6–7: detalle cama Domo, ventana Estándar 1 y dormitorio Estándar 2. La imagen adicional rotulada solamente «Suite» no se publicó porque no se puede atribuir con certeza a Master o Junior. Se revisó visualmente la atribución del portafolio. En Deluxe se usa la fotografía completa ya disponible sin fingir nuevos ángulos. La galería Suite requiere contraste con fotos actuales por unidad para mayor precisión. No se encontraron imágenes adicionales accesibles en las consultas realizadas a Drive.
