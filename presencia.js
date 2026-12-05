const element = id => document.getElementById(id);
function companyName(company) {
  if (company === 'CM') return 'S.E. DE CARBUROS METALICOS S.A.';
  if (company === 'CVA') return 'Carburos Via Augusta Logistics, S.L.';
  return company;
}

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
  element('person-title').textContent = internal ? 'Personal habitual' : 'Visitas y contratistas';
  element('internal-company-label').hidden = !internal;
  element('external-company-label').hidden = internal;
  element('escort-label').hidden = internal;
  if (panel !== 'Interior') loadPeople();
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
  return JSON.parse(localStorage.getItem(storageKey) || '[]').map(row =>
    row.type === 'Internos' ? {...row, company: companyName(row.company)} : row);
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

let addingPerson = false;
let people = [];

function loadPeople(selected = '') {
  const internal = activePanel === 'Internos';
  const examples = internal ? [
    {name: 'Persona de prueba CM', company: companyName('CM')},
    {name: 'Persona de prueba CVA', company: companyName('CVA')}
  ] : [];
  const records = readRecords().filter(row => row.type === activePanel);
  const unique = new Map();
  for (const row of [...examples, ...records]) {
    const key = JSON.stringify([row.name.toLowerCase(), row.company.toLowerCase()]);
    unique.set(key, row);
  }
  const companyFilter = internal ? element('internal-company').value : '';
  people = [...unique.values()]
    .filter(row => !companyFilter || row.company === companyFilter)
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const options = people.map((row, i) => new Option(row.name + ' · ' + row.company, String(i)));
  element('person').replaceChildren(new Option('Selecciona una persona', ''), ...options);
  element('person').value = selected;
  addingPerson = false;
  updatePersonFields();
}

function updatePersonFields() {
  const newPerson = addingPerson;
  element('add-person').setAttribute('aria-expanded', String(newPerson));
  element('add-person').textContent = newPerson ? 'Cancelar alta' : '＋ Dar de alta';
  element('person').disabled = newPerson;
  element('new-person').hidden = !newPerson;
  element('movement').querySelector('[value="salida"]').disabled = newPerson;
  element('new-name').value = '';
  element('company').value = '';
  element('escort').value = '';
  clearSignature();
}

element('internal-company').addEventListener('change', () => {
  if (!addingPerson) loadPeople();
});

element('person').addEventListener('change', updatePersonFields);
element('add-person').addEventListener('click', () => {
  addingPerson = !addingPerson;
  element('message').textContent = '';
  updatePersonFields();
  if (addingPerson) element('new-name').focus();
});

element('movement').addEventListener('submit', event => {
  event.preventDefault();
  if (!localPreview || activePanel === 'Interior') return;
  const type = activePanel;
  const internal = type === 'Internos';
  const value = element('person').value;
  const isNew = addingPerson;
  const person = value === '' || isNew ? null : people[Number(value)];
  const name = isNew ? element('new-name').value.trim() : person?.name;
  const company = isNew ? element(internal ? 'internal-company' : 'company').value.trim() : person?.company;
  const escort = internal ? '' : element('escort').value.trim();
  const entry = event.submitter.value === 'entrada';
  const message = element('message');
  if (!name || !company) {
    message.textContent = isNew ? 'Completa el nombre y selecciona una empresa.' : 'Selecciona una persona.';
    return;
  }
  if (!internal && !signed) {
    message.textContent = 'Firma en el recuadro antes de guardar.';
    return;
  }
  const signature = internal ? '' : canvas.toDataURL();
  const records = readRecords();
  const pending = records.filter(row => row.type === type && row.name.toLowerCase() === name.toLowerCase() && row.company.toLowerCase() === company.toLowerCase() &&
    !row.exit && !row.correction);
  if (pending.length > 1) {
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
  loadPeople();
  const index = people.findIndex(row => row.name.toLowerCase() === name.toLowerCase() &&
    row.company.toLowerCase() === company.toLowerCase());
  if (index >= 0) element('person').value = String(index);
  updatePersonFields();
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

if (!localPreview) {
  document.querySelector('header > p').textContent = 'El registro todavía no está habilitado.';
} else {
  element('preview-nav').hidden = false;
  historyPanel.hidden = !management;
  selectPanel(management ? 'Interior' : 'Internos');
}
