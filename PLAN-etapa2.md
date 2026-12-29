# POTE · Etapa 2: de maqueta a app con base de datos (plan, 29/12/2026)

Punto de partida: la maqueta "POTE nuevo" (artifact) guarda todo en el teléfono (localStorage, archivo datos.js) con datos inventados (demo.js). El modelo de datos de la maqueta ya separa agencias, autos, comercios, pedidos con tipo y pasos, y condiciones de financiación de la Mutual: la base lo copia.

## Recomendación
- Proyecto NUEVO de Supabase "pote", separado de "gestor-juicios" (no mezclar datos de juicios con datos públicos de compradores). Región São Paulo, como el gestor.
- Código en un repositorio nuevo de GitHub (Emilsoler/pote) y publicado en un sitio gratuito; dominio propio cuando la SAS lo registre.
- Compradores navegan sin cuenta; crean cuenta (link al mail) solo para consultar, apartar u ofertar. Agencias y comercios entran con link al mail; el admin los da de alta y los activa.
- Avisos: primero mail + link de WhatsApp (gratis); WhatsApp automático (API de Meta, con costo) más adelante.

## Tablas (borrador probado: supabase/001_base_pote.sql)
negocios, perfiles, autos, fotos, preguntas, pedidos, mensajes, condiciones_financiacion, opiniones, aceptaciones, solicitudes_legales, avisos + depósito "fotos".

## Orden
1. Crear proyecto y aplicar las tablas (necesita el sí de Emi).
2. Vidriera conectada: la maqueta lee agencias, autos, fotos y condiciones de la base. Meta del informe: dos celulares ven el mismo auto.
3. Cuentas y panel de agencia: entrar, cargar/editar autos, subir fotos, bajar precio, pausar, vendido.
4. Pedidos: consultas, visitas, apartado 48 h (pg_cron), ofertas por el usado, crédito a la Mutual, seguros y talleres (primera tanda).
5. Avisos por mail a la agencia.
6. Legal: botón de arrepentimiento, botón de baja, aviso de privacidad, aceptación de términos (los textos salen de la etapa 1).
7. Sacar "Prueba" y datos inventados; publicar.

## Hecho (29/12/2026)
- Proyecto Supabase "pote" creado (plan gratis, São Paulo) con las tablas 001 y 002.
- Repositorio privado Emilsoler/pote.

## Pendiente de Emi

- Condiciones reales de la Mutual (tasa, plazos, % financiable, gastos): las de la maqueta son inventadas.
