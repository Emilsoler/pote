# POTE

App de autos de Bell Ville: agencias, financiación de la Mutual, seguros, talleres y demás servicios.

## Qué hay acá

- `supabase/migrations/`: la base de datos (tablas y reglas de quién ve qué). Ya están aplicadas al proyecto de Supabase «pote».
- `supabase/pruebas/`: pruebas de las reglas en una base local.
- `docs/`: la app (la maqueta POTE nuevo conectada). Agencias, autos y condiciones salen de Supabase (`docs/nube.js`); si la nube no contesta, usa los datos de prueba.
- `supabase/semilla_prueba.sql`: 5 agencias reales del cotizador (solo nombre y logo) con autos inventados. Se borran antes de lanzar.
- `pruebas/probar_datos.mjs`: prueba de la capa de datos con la nube simulada.
- `PLAN-etapa2.md`: el plan para pasar de la maqueta a la app de verdad.

## Reglas

- Nunca se suben al repositorio contraseñas, claves secretas ni datos de clientes.
- La clave «publishable» de Supabase sí puede ir en la app: es como la dirección del local, no la llave de la caja.
