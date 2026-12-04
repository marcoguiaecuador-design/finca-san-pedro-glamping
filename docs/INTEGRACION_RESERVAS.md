# Portada y motor de reservas

La portada existente permanece en `docs/index.html`. El buscador se añade en `docs/reservas/index.html` y el detalle elegido en `docs/reservas/estadia.html`. Se conservan la galería, experiencias, gastronomía, eventos, contacto y pre-check-in de la portada. Los botones de hospedaje abren el buscador; los de eventos y experiencias conservan WhatsApp. El logo del motor permite volver al inicio.

## Etapa disponible con GitHub Pages: consulta por WhatsApp

1. El visitante elige fechas, plan y huéspedes; consulta precios y selecciona una habitación o una propuesta completa.
2. Revisa fotos, total, anticipo, políticas y datos de contacto. La web prepara un mensaje con fechas, composición, alojamientos, plan, total, anticipo, saldo y método preferido.
3. El cliente abre WhatsApp y **pulsa Enviar** al +593 98 772 9387. Abrir el enlace no significa que lo haya enviado. No se guarda una solicitud automáticamente en el servidor ni se envía correo.
4. Administración recibe el mensaje en WhatsApp, corrobora cupo, condiciones y anticipo, y envía manualmente un enlace/QR por el importe aplicable o los datos de transferencia. Verifica el ingreso antes de confirmar por escrito.
5. Registra la reserva confirmada en la agenda maestra. La disponibilidad en Pages sigue siendo **por confirmar**: no consulta una agenda compartida, no bloquea cupo y no cobra. Evitar recibir pagos si no se ha asegurado y revalidado el alojamiento para esas fechas.

Los precios de referencia de la portada y los mensajes preparados usan `motor-reservas/assets/config.js` y el mismo motor. Las tarifas incluyen IVA 15% y servicio 5%; no se vuelven a sumar. Los ajustes comerciales se aplican internamente. No se modifica el tarifario oficial externo.

## Etapa con backend: bandeja y calendario privados

Ya se incluye un piloto local en `motor-reservas/backend`, con SQLite persistente y acceso en `http://127.0.0.1:8765/admin.html` cuando el servidor está encendido. No está desplegado en Internet ni conectado a Pages. Desde ese panel se ven solicitudes pendientes, confirmadas y canceladas, reservas/bloqueos y auditoría. Permite registrar reservas externas y mantenimiento.

Flujo previsto: solicitud guardada → revisión de administración → retención temporal del cupo → instrucciones de pago → ingreso corroborado → confirmación. El panel permite retener 60 minutos; el backend admite 30/60/120. Una retención no cobra ni confirma. Al vencer se libera el cupo; se debe renovar antes de aceptar un pago tardío. Confirmar convierte el bloqueo en permanente, con validación de todas las unidades y protección contra solapamientos. Cancelar libera todas las habitaciones de la solicitud.

El aviso de solicitudes está preparado para `fincasanpedroglamping@gmail.com` con copia a `tripstravelecuador@gmail.com`, pero permanece en cola hasta configurar el envío SMTP y su proceso de ejecución. No se han enviado avisos reales. SMTP aceptado no garantiza entrega en la bandeja del destinatario.

Para usarlo desde celular y computadora hay que desplegar un backend con HTTPS y almacenamiento persistente, configurar acceso individual de administración, conectar las rutas públicas al frontend y activar el envío de correo. GitHub Pages aloja archivos estáticos; no ejecuta este servidor ni una base de datos. El piloto conserva restricciones de localhost a propósito: no basta con subirlo a Pages o cambiar el puerto. No se ha contratado alojamiento ni creado una cuenta de servicio. Conviene revisar primero si Andes PMS puede aportar la agenda y autenticación para evitar dos sistemas.

## Fuentes y publicación

La fuente del motor está fuera de `docs/`: `motor-reservas/`. Después de cambios, ejecutar:

```sh
node scripts/build-reservas.cjs
node motor-reservas/tests/booking.test.cjs
node motor-reservas/tests/public-ui.test.cjs
node motor-reservas/tests/backend.test.cjs
node motor-reservas/tests/http.test.cjs
node scripts/test-integracion.cjs
```

El build copia únicamente las dos páginas públicas y sus recursos; configura entrega por WhatsApp y el enlace de regreso. `docs/reservas` no contiene panel administrativo, base, backend ni credenciales. Mantener el origen de Pages en `main` y `/docs`, sin sustituir la portada. No usar el workflow del motor aislado para desplegar esta integración. Los archivos operativos y las reservas reales quedan fuera del artefacto público.

Esta propuesta se prepara sobre la versión del repositorio indicada en `.source-main` del paquete local. La publicación requiere integrar el cambio en la rama que utiliza Pages; una rama de trabajo o PR no activa por sí misma el sitio publicado.
