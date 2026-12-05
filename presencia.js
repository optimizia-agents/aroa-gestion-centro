const element = id => document.getElementById(id);
function companyName(company) {
  if (company === 'CM') return 'S.E. DE CARBUROS METALICOS S.A.';
  if (company === 'CVA') return 'Carburos Via Augusta Logistics, S.L.';
  return company;
}

const management = window.parent !== window;
let sharedRecords = [];
let directoryNames = [];
let saving = false;
let refreshInProgress = false;
let lastSync = null;

function requestPresence(operation, movement) {
  return new Promise((resolve, reject) => {
    const request = crypto.randomUUID();
    const listener = event => {
      if (event.origin !== location.origin || event.source !== parent || event.data?.presenceReply !== request) return;
      clearTimeout(timer);
      removeEventListener('message', listener);
      if (event.data.error) return reject(new Error(event.data.error));
      sharedRecords = event.data.records;
      lastSync = new Date();
      renderSyncStatus(false);
      directoryNames = event.data.names;
      element('providers').replaceChildren(...event.data.providers.map(name => new Option(name, name)));
      resolve(event.data.savedAt);
    };
    const timer = setTimeout(() => {
      removeEventListener('message', listener);
      reject(new Error('Firebase no ha confirmado el registro. Comprueba el historial antes de reintentar.'));
    }, 20000);
    addEventListener('message', listener);
    parent.postMessage({request, operation, movement}, location.origin);
  });
}

const tabs = document.querySelectorAll('[data-panel]');
const canvas = element('signature');
const ink = canvas.getContext('2d');
const historyPanel = element('history-panel');
let activePanel;
let movementChoice = '';
let pointer = null;
let signed = false;
let confirmationTimer;

function clearSignature() {
  ink.clearRect(0, 0, canvas.width, canvas.height);
  pointer = null;
  signed = false;
}

function renderSyncStatus(stale) {
  const status = element('presence-sync');
  status.dataset.stale = String(stale);
  const updated = lastSync ? 'Última actualización: ' + timeOf(lastSync) : 'Sin datos confirmados';
  status.textContent = stale ? 'Sin sincronizar · ' + updated : updated;
}

async function refreshPresence() {
  if (refreshInProgress || saving || document.hidden || !['Interior', 'Historial'].includes(activePanel)) return;
  refreshInProgress = true;
  const previous = JSON.stringify(sharedRecords);
  try {
    await requestPresence('load');
    if (JSON.stringify(sharedRecords) !== previous) render();
  } catch {
    renderSyncStatus(true);
  } finally {
    refreshInProgress = false;
  }
}

function showEntryTypes(show) {
  element('entry-types').hidden = !show;
  element('start-entry').setAttribute('aria-expanded', String(show));
}

element('start-entry').addEventListener('click', () => showEntryTypes(element('entry-types').hidden));
for (const button of document.querySelectorAll('[data-start-entry]')) {
  button.addEventListener('click', () => {
    selectPanel(button.dataset.startEntry);
    chooseMovement('entrada');
  });
}

function selectPanel(panel) {
  clearTimeout(confirmationTimer);
  element('confirmation').hidden = true;
  element('preview-nav').hidden = false;
  activePanel = panel;
  showEntryTypes(false);
  chooseMovement('');
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.panel === panel));
  const managementPanel = panel === 'Interior' || panel === 'Historial';
  element('terminal').hidden = managementPanel;
  element('management').hidden = !managementPanel;
  element('present-panel').hidden = panel !== 'Interior';
  historyPanel.hidden = panel !== 'Historial';
  const internal = panel === 'Internos';
  element('person-title').textContent = internal ? 'Personal habitual' : 'Visitas y contratistas';
  element('internal-company-label').hidden = !internal;
  element('external-company-label').hidden = internal;
  element('escort-label').hidden = internal;
  element('badge-label').hidden = internal;
  element('vehicle-label').hidden = internal;
  element('host-label').hidden = !internal;
  element('leaflet-label').hidden = !internal;
  element('identification-label').textContent = internal ? 'DNI' : 'DNI o pasaporte';
  element('internal-company').value = '';
  element('signature-panel').hidden = false;
  element('message').textContent = '';
  clearSignature();
  render();
}

function chooseMovement(choice) {
  movementChoice = choice;
  element('choose-entry').setAttribute('aria-pressed', String(choice === 'entrada'));
  element('choose-exit').setAttribute('aria-pressed', String(choice === 'salida'));
  element('movement').hidden = !choice;
  element('message').textContent = '';
  if (choice) loadPeople();
}

element('choose-entry').addEventListener('click', () => chooseMovement('entrada'));
element('choose-exit').addEventListener('click', () => chooseMovement('salida'));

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
  return sharedRecords;
}

function dateOf(timestamp) {
  return timestamp ? new Date(timestamp).toLocaleDateString('es-ES', {timeZone: 'Europe/Madrid'}) : '';
}

function timeOf(timestamp) {
  return timestamp ? new Date(timestamp).toLocaleTimeString('es-ES', {timeZone: 'Europe/Madrid'}) : '';
}

function render() {
  if (!management || !['Interior', 'Historial'].includes(activePanel)) return;
  const records = readRecords();
  if (activePanel === 'Interior') {
    const present = records.filter(row => !row.exit && !row.correction && !row.annulledAt);
    element('present-count').textContent = '· ' + present.length;
    showList('present', present.map(row => [row.name, row.company, row.type, 'Entrada ' + timeOf(row.entry)].filter(Boolean).join(' · ')));
    present.forEach((row, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'secondary';
      button.textContent = 'Registrar salida';
      button.addEventListener('click', () => openExit(row));
      element('present').children[index].append(' ', button);
    });
    return;
  }
  const reversed = records.slice().reverse();
  showList('history', reversed.map(row => {
    const exit = row.annulledAt ? 'Entrada anulada' : row.exit ? timeOf(row.exit) : row.correction ? 'Salida omitida · anotada ' + dateOf(row.correction) + ' ' + timeOf(row.correction) : 'Salida pendiente';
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
  const records = internal ? [] : readRecords().filter(row => row.type === activePanel);
  const contacts = directoryNames.filter(row => row.type === activePanel);
  const candidates = movementChoice === 'salida'
    ? readRecords().filter(row => row.type === activePanel && !row.exit && !row.correction && !row.annulledAt)
    : [...contacts, ...records];
  const unique = new Map();
  for (const row of candidates) {
    const key = JSON.stringify([row.name.toLowerCase(), row.company.toLowerCase()]);
    unique.set(key, row);
  }
  const companyFilter = internal && movementChoice === 'entrada' ? element('internal-company').value : '';
  people = [...unique.values()]
    .filter(row => !companyFilter || !row.company || row.company === companyFilter)
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  element('person-search').value = '';
  renderPersonOptions(selected);
  addingPerson = false;
  updatePersonFields();
}

function searchText(value) {
  return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function renderPersonOptions(selected = '') {
  const tokens = searchText(element('person-search').value).trim().split(/\s+/).filter(Boolean);
  const options = people.flatMap((row, i) => {
    const text = searchText(row.name + ' ' + row.company);
    if (!tokens.every(token => text.includes(token))) return [];
    return [new Option(row.company ? row.name + ' · ' + row.company : row.name, String(i))];
  });
  const placeholder = options.length ? 'Selecciona una persona' :
    tokens.length ? 'No hay coincidencias' :
    movementChoice === 'salida' ? 'No hay personas dentro' : 'Selecciona una persona';
  element('person').replaceChildren(new Option(placeholder, ''), ...options);
  element('person').value = selected;
  showSearchResults(tokens, options);
}

function showSearchResults(tokens, options) {
  const feedback = element('search-feedback');
  const results = element('search-results');
  feedback.hidden = !tokens.length;
  results.hidden = !tokens.length || !options.length;
  if (!tokens.length) {
    results.replaceChildren();
    return;
  }
  feedback.textContent = options.length
    ? (options.length === 1 ? '1 persona encontrada' : options.length + ' personas encontradas') + '. Toca un nombre para elegirlo.'
    : movementChoice === 'entrada'
      ? 'No hay coincidencias. Cambia la búsqueda o pulsa Dar de alta.'
      : 'No hay coincidencias entre las personas que constan dentro.';
  results.replaceChildren(...options.map(option => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option.text;
    button.addEventListener('click', () => {
      element('person-search').value = '';
      renderPersonOptions(option.value);
      updatePersonFields();
      element('person').focus();
    });
    item.append(button);
    return item;
  }));
}

element('person-search').addEventListener('input', () => {
  renderPersonOptions(element('person').value);
  updatePersonFields();
});

function openExit(row) {
  selectPanel(row.type);
  chooseMovement('salida');
  let index = people.findIndex(person => samePerson(person, row));
  if (index < 0) {
    index = people.length;
    element('person').append(new Option(row.name + ' · ' + row.company, String(index)));
    people.push(row);
  }
  element('person').value = String(index);
  updatePersonFields();
  element('message').textContent = 'Firma para registrar la salida.';
  element('signature').focus({preventScroll: true});
}

function samePerson(first, second) {
  return first.name.toLowerCase() === second.name.toLowerCase() &&
    first.company.toLowerCase() === second.company.toLowerCase();
}

function updatePersonFields() {
  const newPerson = addingPerson;
  element('entry-action').hidden = movementChoice !== 'entrada';
  element('exit-action').hidden = movementChoice !== 'salida';
  element('add-person').hidden = movementChoice !== 'entrada';
  element('visit-details').hidden = movementChoice !== 'entrada';
  element('visit-details').open = false;
  element('internal-company-label').hidden = activePanel !== 'Internos' || movementChoice !== 'entrada';
  element('add-person').setAttribute('aria-expanded', String(newPerson));
  element('add-person').textContent = newPerson ? 'Cancelar alta' : '＋ Dar de alta';
  element('person').disabled = newPerson;
  element('person-search-label').hidden = newPerson || activePanel !== 'Externos';
  if (newPerson) {
    element('search-feedback').hidden = true;
    element('search-results').hidden = true;
  }
  element('new-person').hidden = !newPerson;
  element('exit-action').disabled = !element('person').value;
  element('new-name').value = '';
  element('identification').value = '';
  element('badge').value = '';
  element('vehicle').value = '';
  element('host').value = '';
  element('leaflet').value = '';
  element('company').value = '';
  element('escort').value = '';
  clearSignature();
}

element('internal-company').addEventListener('change', () => {
  if (!addingPerson) loadPeople();
});

element('person').addEventListener('change', () => {
  updatePersonFields();
});
element('add-person').addEventListener('click', () => {
  addingPerson = !addingPerson;
  if (!addingPerson) renderPersonOptions(element('person').value);
  element('message').textContent = '';
  updatePersonFields();
  if (addingPerson) element('new-name').focus();
});

function showConfirmation(entry, timestamp) {
  element('terminal').hidden = true;
  element('preview-nav').hidden = true;
  const title = element('confirmation-title');
  title.textContent = entry ? '✓ Entrada registrada' : '✓ Salida registrada';
  element('confirmation-time').textContent = timestamp ? timeOf(timestamp) : '';
  element('confirmation').hidden = false;
  title.focus();
  confirmationTimer = setTimeout(() => selectPanel('Interior'), 7000);
}

element('next-person').addEventListener('click', () => selectPanel('Interior'));

element('movement').addEventListener('submit', async event => {
  event.preventDefault();
  if (!management || saving || activePanel === 'Interior' || !movementChoice || event.submitter?.value !== movementChoice) return;
  const type = activePanel;
  const internal = type === 'Internos';
  const value = element('person').value;
  const isNew = addingPerson;
  const person = value === '' || isNew ? null : people[Number(value)];
  const name = isNew ? element('new-name').value.trim() : person?.name;
  const company = isNew ? element(internal ? 'internal-company' : 'company').value.trim() : (person?.company || (internal ? element('internal-company').value : ''));
  const identification = isNew ? element('identification').value.trim() : person?.identification || '';
  const escort = internal ? '' : element('escort').value.trim();
  const badge = internal ? '' : element('badge').value.trim();
  const vehicle = internal ? '' : element('vehicle').value.trim();
  const host = internal ? element('host').value.trim() : '';
  const leaflet = internal ? element('leaflet').value : '';
  const entry = event.submitter.value === 'entrada';
  const message = element('message');
  if (!name || (internal && !company)) {
    message.textContent = !name ? (isNew ? 'Escribe el nombre y apellidos.' : 'Selecciona una persona.') : 'Selecciona una empresa interna.';
    return;
  }
  if (!signed) {
    message.textContent = 'Firma en el recuadro antes de guardar.';
    return;
  }
  const signature = canvas.toDataURL();
  const records = readRecords();
  const pending = records.filter(row => row.type === type && row.name.toLowerCase() === name.toLowerCase() && row.company.toLowerCase() === company.toLowerCase() &&
    !row.exit && !row.correction && !row.annulledAt);
  const current = pending[0];
  const shouldCorrect = entry && current && internal && dateOf(current.entry) !== dateOf(new Date());
  if (shouldCorrect && !confirm('Quedó una salida pendiente. Se anotará al confirmar tu entrada.')) return;
  saving = true;
  const buttons = [...event.target.querySelectorAll('button[type="submit"],button[value]')];
  for (const button of buttons) button.disabled = true;
  try {
    const savedAt = await requestPresence('save', {type, entry, name, company, identification, escort, badge, vehicle, host, leaflet, signature, isNew,
      correctPending: shouldCorrect ? current.entry : ''});
    loadPeople();
    showConfirmation(entry, savedAt);
  } catch (error) {
    message.textContent = error.message;
  } finally {
    saving = false;
    for (const button of buttons) button.disabled = button.value === 'salida' && !element('person').value;
  }

});

element('export').addEventListener('click', () => {
  if (!management) return;
  const records = readRecords();
  const book = XLSX.utils.book_new();
  const internals = [['Día', 'Nombre', 'DNI', 'Empresa', 'A quién visita', 'Hora entrada', 'Firma', 'Hora salida', 'Firma', 'Recibido Tríptico']];
  const externals = [['Distintivo', 'Fecha', 'Nombre', 'Nº identificación', 'Empresa', 'Matrícula', 'Acompañante', 'Hora entrada', 'Firma', 'Hora salida', 'Firma']];
  for (const row of records.filter(row => !row.annulledAt)) {
    const date = dateOf(row.entry);
    const start = timeOf(row.entry);
    const end = timeOf(row.exit);
    if (row.type === 'Internos') internals.push([date, row.name, row.identification || '', row.company, row.host || '', start, row.entrySignature ? 'Firmado' : '', end, row.exitSignature ? 'Firmado' : '', row.leaflet || '']);
    else externals.push([row.badge || '', date, row.name, row.identification || '', row.company, row.vehicle || '', row.escort, start, row.entrySignature ? 'Firmado' : '', end, row.exitSignature ? 'Firmado' : '']);
  }
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(internals), '1316.02 Internos');
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(externals), '1316.01 Externos');
  XLSX.writeFile(book, 'Presencia_Fuenlabrada.xlsx');
});

if (!management) {
  document.querySelector('header > p').textContent = 'Accede desde la aplicación de gestión del centro.';
} else {
  requestPresence('load').then(() => {
    element('preview-nav').hidden = false;
    selectPanel('Interior');
    setInterval(refreshPresence, 20000);
    window.addEventListener('focus', refreshPresence);
    window.addEventListener('online', refreshPresence);
    window.addEventListener('offline', () => renderSyncStatus(true));
    document.addEventListener('visibilitychange', refreshPresence);
  }).catch(error => {
    document.querySelector('header > p').textContent = error.message;
  });
}

if (management && window.frameElement && typeof ResizeObserver === 'function') {
  const panel = document.querySelector('main');
  const fitFrame = () => {
    const styles = getComputedStyle(document.body);
    const padding = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
    window.frameElement.style.height = Math.ceil(panel.getBoundingClientRect().height + padding + 2) + 'px';
  };
  new ResizeObserver(fitFrame).observe(panel);
}
