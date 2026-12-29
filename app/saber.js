// Lo que POTE sabe. Datos con fecha: revisarlos cada tanto (los fijan el Registro, Rentas y las petroleras).
export const REVISADO = '23/12/2026';

/** Precios relevados en Córdoba capital el 16/12/2026 (Hoy Día Córdoba). */
export const COMBUSTIBLE = [
  { n: 'GNC', u: 'm³', precio: 805, va: (c) => /gnc/i.test(c) }, { n: 'gasoil', u: 'litro', precio: 2449, va: (c) => /di[eé]sel|gasoil/i.test(c) }, { n: 'nafta súper', u: 'litro', precio: 2179, va: () => true },
];
/** Kilómetros por litro, promedios generales por tipo de auto. */
export const CONSUMO = { hatchback: 13, sedan: 13, suv: 11, pickup: 10, utilitario: 12, moto: 30, maquinaria: 5 };

/** Transferir un auto usado en Córdoba, 2026. Arancel: 1 % con mínimo de 32 módulos. Sellos: Ley 11.090, art. 45. */
export const TRANSFERIR = { arancel: 0.01, minimo: 32880, sellos: 0.015, desde: 2001, dias: 10 };

export const REVISAR = [
  ['dominio', 'Informe de dominio', 'Muestra prendas, embargos, inhibiciones y denuncias de robo. Pedilo antes de dejar una seña.'],
  ['numeros', 'Números de motor y chasis', 'Tienen que coincidir con el título y la cédula.'],
  ['deudas', 'Patente y multas', 'Pedí que te muestren las deudas al día.'],
  ['service', 'Services y kilómetros', 'Que las facturas y los stickers cuenten la misma historia que el tablero.'],
  ['frio', 'Arrancalo en frío', 'Pedí que no lo calienten antes. Escuchá ruidos y mirá el humo del escape.'],
  ['chapa', 'Chapa y pintura con luz de día', 'Diferencias de tono o separaciones desparejas suelen ser un choque arreglado.'],
  ['cubiertas', 'Cubiertas', 'Desgaste parejo y menos de seis años. Si gastan de un solo lado, hay algo en el tren delantero.'],
  ['manejo', 'Manejalo', 'Frená fuerte en un lugar seguro, girá todo el volante y pasá por un pozo.'],
  ['mecanico', 'Que lo vea tu mecánico', 'Una revisión sale mucho menos que un motor.'],
];

// ── Seguros ─────────────────────────────────────────────────────────────────
export const COBERTURAS = {
  rc: { n: 'Responsabilidad civil', p: 'Lo que le hacés a otros. Es la obligatoria.' },
  tc: { n: 'Terceros completo', p: 'Suma robo, incendio y destrucción total de tu auto.' },
  tr: { n: 'Todo riesgo', p: 'Suma los choques tuyos. Con franquicia, una parte la pagás vos.' },
};
export const CUBRE = [['Daños a otras personas y a sus cosas', 1, 1, 1], ['Robo o hurto del auto entero', 0, 1, 1], ['Robo de partes (ruedas, por ejemplo)', 0, 2, 2], ['Incendio', 0, 1, 1], ['Destrucción total en un choque', 0, 1, 1], ['Granizo, cristales y cerraduras', 0, 2, 2], ['Arreglar tu auto si chocás', 0, 0, 1]];
export const CHOQUE = [
  ['Frená y poné las balizas', 'Quedate en el lugar. Si podés, señalizá con el triángulo y ponete el chaleco antes de bajar.'],
  ['¿Hay alguien herido?', 'Si hay heridos, llamá al 107 y no los muevas.'],
  ['Pasen los datos', 'Nombre, DNI, teléfono, patente y aseguradora del otro. Dale los tuyos: es obligatorio.'],
  ['Sacá fotos', 'De los dos autos, las patentes, los golpes, la calle entera, los carteles y las marcas de la frenada.'],
  ['Buscá testigos', 'Nombre y teléfono de quien lo haya visto. También si hay cámaras cerca.'],
  ['No firmes nada ni te hagas cargo ahí', 'De quién fue la culpa lo ven después las aseguradoras.'],
];

// ── Talleres ────────────────────────────────────────────────────────────────
// u: 3 no lo muevas · 2 al taller en estos días · 1 podés esperar. r: rubro que lo resuelve.
export const ZONAS = { frenos: ['Frenos', 'disco'], motor: ['Motor', 'engranaje'], tablero: ['Luces del tablero', 'luz'], ruedas: ['Ruedas y dirección', 'volante'], ruidos: ['Ruidos', 'ruido'], perdidas: ['Manchas y olores', 'gota'] };
export const SINTOMAS = [
  ['pedal', 'frenos', 'El pedal se va al fondo o está blando', 3, 'Pérdida de líquido de frenos o aire en el circuito.', 'No lo manejes: podés quedarte sin frenos. Pedí auxilio.', 'mecanica', 'esponjoso no frena'],
  ['chilla', 'frenos', 'Chilla o raspa al frenar', 2, 'Pastillas gastadas. Si raspa con ruido a metal, ya están comiendo el disco.', 'Andá despacio y con distancia hasta que lo vean.', 'mecanica', 'ruido freno chirria pastillas'],
  ['vibrafreno', 'frenos', 'Vibra cuando freno', 2, 'Discos deformados o gastados desparejo.', 'Evitá las frenadas largas en bajada.', 'mecanica', 'tiembla discos'],
  ['temperatura', 'motor', 'Levanta temperatura', 3, 'Falta de agua, electroventilador, bomba de agua o termostato.', 'Pará en un lugar seguro y apagá el motor. No abras la tapa del radiador en caliente: quema.', 'mecanica', 'calienta recalienta hierve vapor aguja'],
  ['noarranca', 'motor', 'No arranca: hace clic o no hace nada', 2, 'Batería descargada, bornes flojos o el burro de arranque.', 'Mirá que los bornes estén firmes. Puede salir con un puente de batería.', 'mecanica', 'muerto bateria burro'],
  ['noprende', 'motor', 'Da arranque pero no prende', 2, 'No le llega nafta o no hay chispa: bomba, filtro, bujías o un sensor.', 'No insistas más de unos segundos por vez, para no agotar la batería.', 'mecanica', 'gira burro nafta'],
  ['tironea', 'motor', 'Tironea o perdió fuerza', 2, 'Bujías, filtros tapados, inyectores sucios o un sensor.', 'Podés andar tranquilo unos días, sin exigirlo.', 'mecanica', 'lento falla ratea'],
  ['humo', 'motor', 'Larga humo por el escape', 2, 'Azul: quema aceite. Negro: gasta nafta de más. Blanco y espeso todo el tiempo: puede ser la junta de tapa.', 'Mirá el nivel de aceite y de agua. Si es blanco y además calienta, no lo uses.', 'mecanica', 'blanco azul negro caño'],
  ['aceite', 'tablero', 'Luz roja de aceite', 3, 'El motor se quedó sin presión de aceite.', 'Apagalo ya: en minutos se puede fundir. Revisá el nivel y pedí auxilio.', 'mecanica', 'aceitera presion'],
  ['check', 'tablero', 'Luz de motor (check engine)', 2, 'El auto detectó una falla en la inyección o las emisiones. Se lee con un escáner.', 'Si está fija, podés andar unos días. Si titila, no lo exijas y llevalo cuanto antes.', 'mecanica', 'amarilla motorcito escaner inyeccion'],
  ['luzbateria', 'tablero', 'Luz de batería', 2, 'No está cargando: alternador o correa.', 'Apagá radio, aire y luces que no necesites, y andá directo al taller: te queda poca batería.', 'mecanica', 'alternador carga'],
  ['abs', 'tablero', 'Luz de ABS o de airbag', 2, 'Un sensor o una conexión. El freno común anda, pero sin el sistema antibloqueo.', 'Manejá con más distancia hasta que lo revisen.', 'mecanica', 'freno sensor bolsa'],
  ['tira', 'ruedas', 'Se va para un costado', 2, 'Presión despareja, alineación o una goma deformada.', 'Medí la presión de las cuatro. Si sigue, pedí alineación.', 'gomeria', 'tira desvia derecha izquierda alinear'],
  ['vibra', 'ruedas', 'Vibra el volante a cierta velocidad', 1, 'Ruedas desbalanceadas o una llanta golpeada.', 'No es urgente, pero gasta las cubiertas y el tren delantero.', 'gomeria', 'balanceo tiembla ruta'],
  ['pinchada', 'ruedas', 'Se pinchó o pierde aire', 2, 'Un clavo, la válvula o la llanta.', 'No sigas con la goma baja: rompe la cubierta y la llanta. Poné el auxilio o pedí ayuda.', 'gomeria', 'goma rueda desinflada'],
  ['dura', 'ruedas', 'La dirección se puso dura', 2, 'Falta de líquido, la correa o la bomba de dirección.', 'Si fue de golpe, pará en un lugar seguro: puede haberse cortado la correa.', 'mecanica', 'volante pesado'],
  ['golpe', 'ruidos', 'Golpe seco en los pozos', 2, 'Amortiguadores, bujes o extremos del tren delantero.', 'Podés andar, despacio en los pozos.', 'mecanica', 'suspension tren delantero toc'],
  ['correa', 'ruidos', 'Chillido al arrancar o acelerar', 2, 'La correa de accesorios, gastada o floja.', 'Cambiala pronto: si se corta, te quedás sin carga y a veces sin dirección.', 'mecanica', 'silbido correa'],
  ['escape', 'ruidos', 'Ruido fuerte, como de carrera', 2, 'El escape está roto o suelto.', 'No viajes con las ventanillas cerradas: pueden entrar gases.', 'mecanica', 'cano escape ronco'],
  ['mancha', 'perdidas', 'Deja una mancha abajo', 2, 'Agua clara: es el aire acondicionado, normal. Verde o rosa: refrigerante. Marrón o negra: aceite. Rojiza: dirección o caja.', 'Controlá los niveles antes de salir.', 'mecanica', 'pierde liquido charco'],
  ['nafta', 'perdidas', 'Olor a nafta', 3, 'Una pérdida en el circuito de combustible.', 'No lo prendas ni fumes cerca. Ventilá y pedí que lo vean donde está.', 'mecanica', 'combustible huele'],
  ['quemado', 'perdidas', 'Olor a quemado', 3, 'Embrague, frenos trabados o un cable recalentado.', 'Pará y apagá el motor. Si ves humo en el capó, alejate y no lo abras.', 'mecanica', 'embrague goma cable'],
];
export const URGENCIA = { 3: ['No lo muevas', 'roja'], 2: ['Al taller en estos días', 'amarilla'], 1: ['Podés esperar', 'calma'] };

/** Valores generales; manda el manual del auto. [clave, qué, cada km, cada meses, rubro] */
export const PLAN = [['aceite', 'Aceite y filtro', 10000, 12, 'service'], ['rotacion', 'Rotar, alinear y balancear', 10000, 12, 'gomeria'], ['aire', 'Filtro de aire y de habitáculo', 20000, 24, 'service'], ['frenos', 'Líquido de frenos', 40000, 24, 'mecanica'], ['bujias', 'Bujías', 40000, 48, 'mecanica'], ['refrigerante', 'Refrigerante', 50000, 36, 'mecanica'], ['distribucion', 'Correa de distribución', 60000, 60, 'mecanica']];

// ── Gestoría ────────────────────────────────────────────────────────────────
export const PAPELES = {
  compra: [
    ['informe', 'Informe de dominio', 'Pedilo antes de poner plata: muestra prendas, embargos e inhibiciones.'],
    ['dni', 'Tu DNI y CUIT, CUIL o CDI', ''], ['f08c', 'Firmar el formulario 08', 'La firma se certifica en el Registro o con escribano.'],
    ['poliza', 'Seguro a tu nombre', 'Desde el momento en que te lo llevás, no desde la transferencia.'],
    ['aranceles', 'Plata para arancel y sellos', 'Se pagan en el Registro. Mirá cuánto en «¿Cuánto sale?».'], ['presentar', 'Presentarlo en el Registro', 'Tenés 10 días desde la firma para pedir la inscripción.'],
  ],
  vende: [
    ['titulo', 'Título del auto', 'En papel o digital.'], ['cedulas', 'Todas las cédulas', 'También las que tengan otras personas.'], ['dniv', 'Tu DNI', ''],
    ['conyuge', 'Firma del cónyuge', 'Hace falta si el auto es ganancial.'], ['f08v', 'Firmar el formulario 08', 'La firma se certifica en el Registro o con escribano.'],
    ['deudas', 'Patente y multas al día', 'Si hay deuda, el trámite se puede trabar o te retienen los papeles.'], ['prenda', 'Si tenía prenda, la cancelación', 'Pedísela a quien te dio el crédito.'],
    ['denuncia', 'Si no transfieren, denuncia de venta', 'Te cubre por lo que pase con el auto después de entregarlo.'],
  ],
  juntos: [['verificacion', 'Verificación policial', 'Para autos inscriptos desde 2001. Se hace en una planta habilitada.'], ['acuerdo', 'Quién paga qué, por escrito', 'Ninguna ley lo reparte: arréglenlo antes.']],
};
export const TRAMITES = {
  transferencia: { t: 'Transferencia', p: 'Poner a tu nombre un auto usado, o sacarlo del tuyo.', ic: 'papelok', link: '' },
  informe: { t: 'Informe de dominio', p: 'La radiografía legal del auto: dueño, prendas, embargos, inhibiciones y denuncias de robo.', ic: 'informe', link: 'https://www.argentina.gob.ar/servicio/solicitar-un-informe-de-dominio-del-automotor', tip: 'También lo podés pedir vos por internet. Llega por correo, en general a las 24 horas.' },
  denuncia: { t: 'Denuncia de venta', p: 'Si vendiste y no lo transfirieron, avisás al Registro que el auto ya no lo tenés vos.', ic: 'ojo', link: 'https://www.argentina.gob.ar/servicio/denunciar-la-venta-de-un-automotor', tip: 'La hace solo el titular o su apoderado. Se empieza por internet.' },
  prenda: { t: 'Cancelar una prenda', p: 'Terminaste de pagar el crédito: falta sacar la prenda del Registro.', ic: 'llave', tip: 'Necesitás la cancelación firmada por quien te prestó.' },
  cedula: { t: 'Duplicado de cédula o título', p: 'Si lo perdiste o te lo robaron.', ic: 'gestoria' },
  patente: { t: 'Deudas de patente y multas', p: 'Que averigüen qué debe el auto y cómo se paga.', ic: 'recibo' },
};
export const GLOSARIO = [['Prenda', 'El auto garantiza una deuda. Si no la pagan, el acreedor puede ir por el auto, aunque ya sea tuyo.'], ['Embargo', 'Un juez lo ató a un juicio. Se puede vender, pero el embargo sigue al auto.'], ['Inhibición', 'Pesa sobre la persona: el dueño no puede transferir nada hasta que la levanten.'], ['Denuncia de venta', 'El dueño anterior avisó que lo vendió. Hay que transferirlo para usarlo tranquilo.']];
