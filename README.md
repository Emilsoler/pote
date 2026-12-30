# POTE

App de autos de Bell Ville: agencias, financiación de la Mutual, seguros, talleres y demás servicios.

## Qué hay acá

- `supabase/migrations/`: la base de datos (tablas y reglas de quién ve qué). Ya están aplicadas al proyecto de Supabase «pote».
- `supabase/pruebas/`: pruebas de las reglas en una base local.
- `docs/`: la app (la maqueta POTE nuevo conectada). Agencias, autos y condiciones salen de Supabase (`docs/nube.js`); si la nube no contesta, usa los datos de prueba.
- `supabase/semilla_prueba.sql`: 5 agencias reales del cotizador (solo nombre y logo) con autos inventados. Se borran antes de lanzar.
- `pruebas/probar_datos.mjs`: prueba de la capa de datos con la nube simulada.
- `PLAN-etapa2.md`: el plan para pasar de la maqueta a la app de verdad.

## Cotizaciones de seguros (empieza con Sancor; la meta es 5 compañías o más)

- `supabase/functions/sancor-cotizar/`: la función que le pide la cotización a Sancor. La página le pregunta a ella, y ella a Sancor (las llaves nunca llegan a la página).
- `supabase/migrations/003_cotizaciones_seguro.sql`: la tabla donde queda anotada cada cotización (sin nombre ni teléfono).
- `docs/cotizaciones.js` y la pantalla «Cotizaciones» (`#cotizaciones`) en `docs/seguros.js`: pide a todas las compañías a la vez. Por ahora solo Sancor; para sumar otra, se copia su función en Supabase y se agrega una línea en `COMPANIAS`.
- Mientras falte alguna llave, la función contesta con **precios de prueba** y la pantalla lo dice bien grande.
- Las llaves se cargan en Supabase → proyecto «pote» → Edge Functions → Secrets: `SANCOR_CLIENT_ID` (la Clave de la app), `SANCOR_CLIENT_SECRET` (el Secreto), `SANCOR_WS_USER` y `SANCOR_WS_PASSWORD` (el usuario de WS del productor) y `SANCOR_BASE_URL` (la dirección de las APIs, sale del portal).
- Lo marcado `TODO` en `sancor.ts` se completa con la documentación del Portal de Desarrolladores de Sancor.
- Prueba sin red: `node pruebas/probar_sancor.mjs`.

## Reglas

- Nunca se suben al repositorio contraseñas, claves secretas ni datos de clientes.
- La clave «publishable» de Supabase sí puede ir en la app: es como la dirección del local, no la llave de la caja.
