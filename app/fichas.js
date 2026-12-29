// Ficha técnica de cada versión. Los datos salen del folleto oficial de la marca; lo que el folleto no dice, no se muestra.
// Cuando haya conexión con una base (InfoAuto u otra), `fichaDe` es el único lugar que hay que cambiar.
import { plano } from './util.js';
const SI = true, NO = false;
const FICHAS = [
  { marca: 'peugeot', modelo: '208', version: 'active 1.6', desde: 2026, hasta: 2026, fuente: 'folleto oficial de Peugeot Argentina, enero de 2026',
    top: [['115', 'cv'], ['311', 'litros de baúl'], ['190', 'km/h máxima']],
    grupos: { Motor: [['Potencia', '115 cv a 6.000 rpm'], ['Torque', '150 Nm a 4.000 rpm'], ['Cilindrada', '1.587 cm³'], ['Caja', 'Manual de 5 marchas'], ['Velocidad máxima', '190 km/h'], ['Combustible', 'Nafta']],
      Medidas: [['Baúl', '311 litros'], ['Tanque', '47 litros'], ['Cubiertas', '185/65 R15']],
      Seguridad: [['Airbags frontales y laterales', SI], ['Airbags de cortina', NO], ['Control de estabilidad', SI], ['Frenos ABS', SI], ['Anclajes Isofix', SI], ['Cámara trasera', NO], ['Sensores traseros', NO]],
      Confort: [['Control de crucero', SI], ['Climatizador', 'Manual'], ['Garantía', '3 años o 100.000 km']] } },
  { marca: 'peugeot', modelo: '2008', version: 'active t200', desde: 2024, hasta: 2026, fuente: 'folleto oficial de Peugeot Argentina, edición 2024',
    top: [['120', 'cv'], ['419', 'litros de baúl'], ['190', 'km/h máxima']],
    grupos: { Motor: [['Potencia', '120 cv a 5.750 rpm'], ['Torque', '200 Nm a 1.750 rpm'], ['Cilindrada', '999 cm³, turbo'], ['Caja', 'Automática CVT de 7 marchas'], ['Velocidad máxima', '190 km/h'], ['Combustible', 'Nafta']],
      Medidas: [['Baúl', '419 litros'], ['Tanque', '47 litros'], ['Cubiertas', '215/60 R17']],
      Seguridad: [['Airbags frontales y laterales', SI], ['Airbags de cortina', NO], ['Anclajes Isofix', SI], ['Cámara trasera', SI], ['Sensores traseros', SI]],
      Confort: [['Pantalla', 'Táctil de 10 pulgadas'], ['Android Auto y CarPlay', SI], ['Climatizador', 'Automático'], ['Garantía', '3 años o 100.000 km']] } },
  { marca: 'fiat', modelo: 'argo', version: 'drive 1.3', desde: 2026, hasta: 2026, fuente: 'folleto oficial de Fiat Argentina, con valores aproximados',
    top: [['99', 'cv'], ['300', 'litros de baúl'], ['6,1', 'litros cada 100 km']],
    grupos: { Motor: [['Potencia', '99 cv a 6.000 rpm'], ['Torque', '13 kgm a 4.000 rpm'], ['Cilindrada', '1.332 cm³'], ['Caja', 'Manual de 5 marchas'], ['De 0 a 100 km/h', '11,5 segundos'], ['Consumo en ciudad', '8,1 litros cada 100 km'], ['Consumo en ruta', '5 litros cada 100 km']],
      Medidas: [['Largo', '4,03 m'], ['Ancho con espejos', '1,96 m'], ['Alto', '1,51 m'], ['Baúl', '300 litros'], ['Tanque', '47 litros'], ['Peso', '1.115 kg'], ['Cubiertas', '185/60 R15']],
      Seguridad: [['Airbags frontales', SI], ['Control de estabilidad', SI], ['Frenos ABS', SI], ['Ayuda para arrancar en subida', SI], ['Anclajes Isofix', SI], ['Cámara trasera', SI], ['Sensores traseros', SI]],
      Confort: [['Pantalla', 'Táctil de 7 pulgadas'], ['Android Auto y CarPlay', SI], ['Control de crucero', SI], ['Climatizador', 'Manual'], ['Levantavidrios eléctricos', SI]] } },
];
export const fichaDe = (v) => FICHAS.find((f) => plano(v.marca) === f.marca && plano(v.modelo) === f.modelo && plano(v.version || '').startsWith(f.version) && v.anio >= f.desde && v.anio <= f.hasta && (f.modelo === '2008' || v.caja === 'Manual')) || null;
