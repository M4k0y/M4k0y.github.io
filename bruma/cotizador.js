const form = document.querySelector('#cotizador');
form.querySelector('[type=submit]').disabled = false;
const aviso = document.querySelector('#aviso');
const desglose = document.querySelector('#desglose');
const detalle = document.querySelector('#detalle');
const total = document.querySelector('#total');

const tarifas = new Map([
  ['mantenimiento', [2900, 65]],
  ['fondo', [4500, 95]],
  ['mudanza', [4800, 110]],
]);
const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const precio = centimos => euros.format(centimos / 100);

function limpiarResultado(mensaje) {
  desglose.hidden = true;
  detalle.replaceChildren();
  total.textContent = '';
  aviso.textContent = mensaje;
}

form.addEventListener('input', () => {
  if (!desglose.hidden) limpiarResultado('Has cambiado los datos. Vuelve a calcular el precio.');
});

form.addEventListener('reset', () => {
  limpiarResultado('Calcula el precio para ver el desglose.');
});

form.addEventListener('submit', evento => {
  evento.preventDefault();
  if (!form.reportValidity()) return;

  const datos = new FormData(form);
  const tarifa = tarifas.get(datos.get('servicio'));
  const metros = Number(datos.get('superficie'));
  const banos = Number(datos.get('banos'));
  if (!tarifa || !Number.isInteger(banos) || banos < 1 || banos > 5) {
    limpiarResultado('Revisa el servicio y el número de baños.');
    return;
  }

  const [base, porMetro] = tarifa;
  const partidas = [
    ['Tarifa base', base],
    ['Superficie · ' + metros + ' m²', metros * porMetro],
    ['Baños adicionales · ' + (banos - 1), (banos - 1) * 950],
    ['Interior del horno', datos.has('horno') ? 1800 : 0],
  ];
  const filas = partidas.map(([etiqueta, importe]) => {
    const fila = document.createElement('div');
    const nombre = document.createElement('dt');
    const valor = document.createElement('dd');
    nombre.textContent = etiqueta;
    valor.textContent = precio(importe);
    fila.append(nombre, valor);
    return fila;
  });

  detalle.replaceChildren(...filas);
  total.textContent = precio(partidas.reduce((suma, [, importe]) => suma + importe, 0));
  desglose.hidden = false;
  aviso.textContent = 'Total estimado: ' + total.textContent;
});

