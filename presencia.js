const element = id => document.getElementById(id);
const storageKey = 'fuenlabrada-presencia-prueba-v1';
const management = new URLSearchParams(location.search).has('gestion');
const localPreview = new URLSearchParams(location.search).has('prueba') ||
  location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);

const tabs = document.querySelectorAll('[data-panel]');
const canvas = element('signature');
const ink = canvas.getContext('2d');
const historyPanel = element('history-panel');
let activePanel;
let pointer = null;
let signed = false;

if (!localPreview) {
  document.querySelector('main > p').textContent = 'El registro todavía no está habilitado.';
} else {
  element('preview-nav').hidden = false;
  historyPanel.hidden = !management;
  selectPanel(management ? 'Interior' : 'Internos');
}

function clearSignature() {
  ink.clearRect(0, 0, canvas.width, canvas.height);
  pointer = null;
  signed = false;
}

function selectPanel(panel) {
  activePanel = panel;
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.panel === panel));
  element('terminal').hidden = panel === 'Interior';
  element('management').hidden = panel !== 'Interior';
  const internal = panel === 'Internos';
  element('internal').hidden = element('internal').disabled = !internal;
  element('external').hidden = element('external').disabled = internal;
  element('signature-panel').hidden = internal;
  element('message').textContent = '';
  clearSignature();
  render();
}

for (const tab of tabs) tab.addEventListener('click', () => selectPanel(tab.dataset.panel));

function signaturePoint(event) {
  const box = canvas.getBoundingClientRect();
  return [(event.clientX - box.left) * canvas.width / box.width,
    (event.clientY - box.top) * canvas.height / box.height];
}

canvas.addEventListener('pointerdown', event => {
  if (pointer !== null || event.button !== 0) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  ink.beginPath();
  ink.moveTo(...signaturePoint(event));
});
canvas.addEventListener('pointermove', event => {
  if (event.pointerId !== pointer) return;
  ink.lineWidth = 2.5;
  ink.lineCap = 'round';
  ink.lineTo(...signaturePoint(event));
  ink.stroke();
  signed = true;
});
for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(eventName, event => {
    if (event.pointerId === pointer) pointer = null;
  });
}
element('clear-signature').addEventListener('click', clearSignature);

function readRecords() {
  return JSON.parse(localStorage.getItem(storageKey) || '[]');
}

function dateOf(timestamp) {
  return timestamp ? new Date(timestamp).toLocaleDateString('es-ES', {timeZone: 'Europe/Madrid'}) : '';
}

function timeOf(timestamp) {
  return timestamp ? new Date(timestamp).toLocaleTimeString('es-ES', {timeZone: 'Europe/Madrid'}) : '';
}

function render() {
  if (!localPreview || activePanel !== 'Interior') return;
  const records = readRecords();
  showList('present', records.filter(row => !row.exit && !row.correction).map(row => row.name + ' · ' + row.type));
  showList('history', records.slice().reverse().map(row => {
    const exit = row.exit ? timeOf(row.exit) : row.correction ? 'Salida omitida · anotada ' + dateOf(row.correction) + ' ' + timeOf(row.correction) : 'Salida pendiente';
    return [row.name, row.type, dateOf(row.entry), timeOf(row.entry), exit].join(' · ');
  }));
}

function showList(id, entries) {
  element(id).replaceChildren(...(entries.length ? entries : ['Sin registros']).map(value => {
    const item = document.createElement('li');
    item.textContent = value;
    return item;
  }));
}

element('movement').addEventListener('submit', event => {
  event.preventDefault();
  if (!localPreview || activePanel === 'Interior') return;
  const type = activePanel;
  const internal = type === 'Internos';
  const name = element(internal ? 'staff' : 'visitor').value.trim();
  const company = internal ? name.split(' ').pop() : element('company').value.trim();
  const escort = internal ? '' : element('escort').value.trim();
  const entry = event.submitter.value === 'entrada';
  const message = element('message');
  if (!name || (!internal && entry && !company)) {
    message.textContent = 'Introduce el nombre y, al entrar, la empresa.';
    return;
  }
  if (!internal && !signed) {
    message.textContent = 'Firma en el recuadro antes de guardar.';
    return;
  }
  const signature = internal ? '' : canvas.toDataURL();
  const records = readRecords();
  const pending = records.filter(row => row.type === type && row.name.toLowerCase() === name.toLowerCase() &&
    !row.exit && !row.correction);
  if (pending.length > 1 || (pending.length === 1 && !entry && company && pending[0].company !== company)) {
    message.textContent = 'Hay que verificar la ficha antes de registrar el movimiento.';
    return;
  }
  const current = pending[0];
  const now = new Date().toISOString();
  if (entry && current) {
    if (dateOf(current.entry) === dateOf(now) || !internal) {
      message.textContent = 'Ya hay una entrada abierta.';
      return;
    }
    if (!confirm('Quedó una salida pendiente. Se anotará al confirmar tu entrada.')) return;
    current.correction = now;
  }
  if (entry) {
    records.push({type, name, company, escort, entry: now, entrySignature: signature});
  } else if (current) {
    current.exit = now;
    current.exitSignature = signature;
  } else {
    message.textContent = 'No hay una entrada abierta para este nombre.';
    return;
  }
  localStorage.setItem(storageKey, JSON.stringify(records));
  message.textContent = (entry ? 'Entrada' : 'Salida') + ' registrada en la prueba a las ' + timeOf(now);
  if (!internal) {
    event.target.reset();
    clearSignature();
  }
});

element('export').addEventListener('click', () => {
  if (!localPreview || !management) return;
  const records = readRecords();
  const book = XLSX.utils.book_new();
  const internals = [['Día', 'Nombre', 'DNI', 'Empresa', 'A quién visita', 'Hora entrada', 'Firma', 'Hora salida', 'Firma', 'Recibido Tríptico']];
  const externals = [['Distintivo', 'Fecha', 'Nombre', 'Nº identificación', 'Empresa', 'Matrícula', 'Acompañante', 'Hora entrada', 'Firma', 'Hora salida', 'Firma']];
  for (const row of records) {
    const date = dateOf(row.entry);
    const start = timeOf(row.entry);
    const end = timeOf(row.exit);
    if (row.type === 'Internos') internals.push([date, row.name, '', row.company, '', start, '', end, '', '']);
    else externals.push(['', date, row.name, '', row.company, '', row.escort, start, row.entrySignature ? 'Firmado' : '', end, row.exitSignature ? 'Firmado' : '']);
  }
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(internals), '1316.02 Internos');
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(externals), '1316.01 Externos');
  XLSX.writeFile(book, 'Presencia_Fuenlabrada_PRUEBA.xlsx');
});

window.addEventListener('storage', event => {
  if (event.key === storageKey) render();
});
