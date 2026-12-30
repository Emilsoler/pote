// POTE · Función de Supabase «sancor-cotizar». La página le pide la cotización y ella se la pide a Sancor,
// como el mozo que va a la cocina. Las llaves están en los secretos de Supabase, nunca en el repositorio.
// Se publica sin exigir sesión (verify_jwt = false): los compradores cotizan sin cuenta; el freno está en atender.ts.
import { atender } from './atender.ts';

Deno.serve((req) => atender(req, Deno.env.toObject()));
