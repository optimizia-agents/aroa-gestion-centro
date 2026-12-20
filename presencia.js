const element = id => document.getElementById(id);
const uppercase = value => String(value || '').toLocaleUpperCase('es-ES');
function companyName(company) {
  if (company === 'CM') return 'S.E. DE CARBUROS METALICOS S.A.';
  if (company === 'CVA') return 'Carburos Via Augusta Logistics, S.L.';
  return company;
}

const management = window.parent !== window;
const tabletTerminal = new URLSearchParams(location.search).get('terminal') === '1';
if (tabletTerminal) document.documentElement.classList.add('tablet-terminal');
let sharedRecords = [];
let directoryNames = [];
let availableProviders = [];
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
      sharedRecords = event.data.records.map(row => ({...row,
        name: uppercase(row.name), company: uppercase(row.company), identification: uppercase(row.identification),
        escort: uppercase(row.escort), badge: uppercase(row.badge), vehicle: uppercase(row.vehicle), host: uppercase(row.host)
      }));
      lastSync = new Date();
      renderSyncStatus(false);
      directoryNames = event.data.names.map(person => ({...person,
        name: uppercase(person.name), company: uppercase(person.company), identification: uppercase(person.identification)
      }));
      availableProviders = [...new Set((event.data.providers || []).map(name => uppercase(name.trim())).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'es', {sensitivity: 'base'}));
      renderCompanyOptions();
      resolve(['directory-save', 'export-snapshot', 'cleanup'].includes(operation) ? {...event.data, records: sharedRecords} : event.data.savedAt);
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
element('directory-admin').hidden = !management || tabletTerminal;
element('save-directory').addEventListener('click', async () => {
  const button = element('save-directory');
  const names = element('directory-names').value.split(/[\r\n]+/).map(name => uppercase(name.trim())).filter(Boolean);
  const message = element('directory-message');
  if (!names.length) { message.textContent = 'Escribe al menos un nombre.'; return; }
  button.disabled = true;
  button.textContent = 'Guardando…';
  message.textContent = '';
  try {
    const result = await requestPresence('directory-save', {company: element('directory-company').value, names});
    element('directory-names').value = '';
    const added = Number(result.directoryAdded) || 0;
    const total = Number(result.directorySaved) || names.length;
    message.textContent = added === 0
      ? `Las ${total} personas ya estaban en el directorio.`
      : added === total
        ? `${added} persona${added === 1 ? '' : 's'} añadida${added === 1 ? '' : 's'} al directorio.`
        : `${added} nueva${added === 1 ? '' : 's'} añadida${added === 1 ? '' : 's'}; ${total - added} ya estaba${total - added === 1 ? '' : 'n'} en el directorio.`;
    loadPeople({preserveForm: true});
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = 'Guardar en personal habitual';
  }
});
const canvas = element('signature');
const ink = canvas.getContext('2d');
const historyPanel = element('history-panel');
let activePanel;
let historyType = 'Internos';
let movementChoice = '';
let tabletFormStep = 'person';
let approvedPendingEntry = '';
let pointer = null;
let signed = false;
let confirmationTimer;

function clearSignature() {
  ink.clearRect(0, 0, canvas.width, canvas.height);
  pointer = null;
  signed = false;
}

function clearEntryDetails() {
  for (const id of ['new-name', 'identification', 'company', 'escort', 'badge', 'vehicle', 'host', 'leaflet']) {
    element(id).value = '';
  }
  element('person-message').textContent = '';
  element('message').textContent = '';
  clearSignature();
}

for (const id of ['person-search', 'new-name', 'identification', 'company', 'escort', 'badge', 'vehicle', 'host', 'history-search']) {
  const input = element(id);
  input.addEventListener('input', () => {
    const position = input.selectionStart;
    const before = input.value.slice(0, position).toLocaleUpperCase('es-ES');
    const value = uppercase(input.value);
    if (input.value !== value) {
      input.value = value;
      input.setSelectionRange(before.length, before.length);
    }
  });
}

const companyInput = element('company');
const companyOptions = element('company-options');
function normalizedCompany(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-ES').trim();
}
function closeCompanyOptions() {
  companyOptions.hidden = true;
  companyInput.setAttribute('aria-expanded', 'false');
  companyInput.removeAttribute('aria-activedescendant');
}
function chooseCompany(name) {
  companyInput.value = name;
  closeCompanyOptions();
}
function renderCompanyOptions() {
  if (!companyInput || !companyOptions || element('external-company-label').hidden) return;
  const query = normalizedCompany(companyInput.value);
  const matches = availableProviders.filter(name => !query || normalizedCompany(name).includes(query)).slice(0, 40);
  companyOptions.replaceChildren();
  if (!matches.length) {
    const empty = document.createElement('div');
    empty.className = 'company-empty';
    empty.textContent = query ? 'No hay coincidencias. Puedes escribir una empresa nueva.' : 'No hay empresas guardadas.';
    companyOptions.append(empty);
  } else {
    for (const [index, name] of matches.entries()) {
      const option = document.createElement('button');
      option.type = 'button';
      option.id = `company-option-${index}`;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      option.textContent = name;
      option.addEventListener('pointerdown', event => event.preventDefault());
      option.addEventListener('click', () => chooseCompany(name));
      companyOptions.append(option);
    }
  }
  companyOptions.hidden = false;
  companyInput.setAttribute('aria-expanded', 'true');
}
companyInput.addEventListener('focus', renderCompanyOptions);
companyInput.addEventListener('input', renderCompanyOptions);
companyInput.addEventListener('keydown', event => {
  const options = [...companyOptions.querySelectorAll('[role="option"]')];
  if (event.key === 'ArrowDown' && !companyOptions.hidden && options.length) {
    event.preventDefault();
    options[0].focus();
  } else if (event.key === 'Escape') {
    closeCompanyOptions();
  }
});
companyOptions.addEventListener('keydown', event => {
  const options = [...companyOptions.querySelectorAll('[role="option"]')];
  const current = options.indexOf(document.activeElement);
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    options[Math.max(0, Math.min(options.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  } else if (event.key === 'Escape') {
    closeCompanyOptions();
    companyInput.focus({preventScroll: true});
  } else if (event.key === 'Tab') closeCompanyOptions();
});
companyInput.addEventListener('blur', () => setTimeout(() => {
  if (!companyOptions.contains(document.activeElement)) closeCompanyOptions();
}, 0));

function renderSyncStatus(stale) {
  const status = element('presence-sync');
  status.dataset.stale = String(stale);
  const updated = lastSync ? 'Última actualización: ' + timeOf(lastSync) : 'Sin datos confirmados';
  status.textContent = stale ? 'Sin sincronizar · ' + updated : updated;
}

element('refresh-present').addEventListener('click', async () => {
  const button = element('refresh-present');
  if (refreshInProgress || saving) return;
  button.disabled = true;
  button.textContent = 'Actualizando…';
  await refreshPresence();
  button.textContent = '↻ Actualizar recuento';
  button.disabled = false;
});

async function refreshPresence() {
  if (refreshInProgress || saving || document.hidden || !['Interior', 'Historial', 'Internos', 'Externos'].includes(activePanel)) return;
  refreshInProgress = true;
  const previous = JSON.stringify([sharedRecords, directoryNames]);
  try {
    await requestPresence('load');
    if (JSON.stringify([sharedRecords, directoryNames]) !== previous) {
      if (['Interior', 'Historial'].includes(activePanel)) render();
      else loadPeople({preserveForm: true});
    }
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
  addingPerson = false;
  if (panel === 'Internos' || panel === 'Externos') historyType = panel;
  element('confirmation').hidden = true;
  element('preview-nav').hidden = tabletTerminal;
  element('tablet-back').hidden = !tabletTerminal;
  element('tablet-back').textContent = tabletTerminal && panel === 'Interior' ? '← Volver al inicio' : '← Cambiar tipo de persona';
  activePanel = panel;
  showEntryTypes(false);
  chooseMovement('');
  element('tablet-step-title').hidden = !tabletTerminal;
  element('tablet-step-title').textContent = tabletTerminal ? (panel === 'Interior' ? 'Recuento de evacuación' : `¿Qué quieres hacer? · ${panel}`) : '';
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.panel === panel));
  const managementPanel = panel === 'Interior' || panel === 'Historial';
  element('terminal').hidden = managementPanel;
  element('management').hidden = !managementPanel;
  element('present-panel').hidden = panel !== 'Interior';
  element('refresh-present').hidden = !(tabletTerminal && panel === 'Interior');
  element('evacuation-subtitle').hidden = !(tabletTerminal && panel === 'Interior');
  historyPanel.hidden = panel !== 'Historial';
  const internal = panel === 'Internos';
  element('person-title').textContent = internal ? 'Personal habitual' : 'Visitas y contratistas';
  element('person-panel').dataset.personType = internal ? 'internal' : 'external';
  element('internal-company-label').hidden = !internal;
  element('external-company-label').hidden = internal;
  element('escort-label').hidden = !internal;
  element('badge-label').hidden = !internal;
  element('vehicle-label').hidden = !internal;
  element('host-label').hidden = internal;
  element('leaflet-label').hidden = internal;
  element('internal-company').value = '';
  element('internal-company').options[0].textContent = 'Todas las empresas internas';
  element('person').value = '';
  clearEntryDetails();
  element('person-panel').hidden = false;
  element('signature-panel').hidden = tabletTerminal;
  element('tablet-sign-next').hidden = !tabletTerminal;
  element('movement').dataset.step = 'person';
  element('person-message').textContent = '';
  element('tablet-required-note').hidden = true;
  element('tablet-sign-summary').hidden = true;
  element('message').textContent = '';
  clearSignature();
  updatePersonFields();
  render();
}

function chooseMovement(choice) {
  movementChoice = choice;
  element('choose-entry').setAttribute('aria-pressed', String(choice === 'entrada'));
  element('choose-exit').setAttribute('aria-pressed', String(choice === 'salida'));
  element('movement').hidden = !choice;
  if (tabletTerminal) {
    tabletFormStep = 'person';
    element('person-panel').hidden = false;
    element('signature-panel').hidden = true;
    element('tablet-sign-next').hidden = !choice;
    element('tablet-required-note').hidden = !choice;
    element('movement').dataset.step = 'person';
    document.querySelector('#terminal .movement-choice').hidden = Boolean(choice);
    element('tablet-back').textContent = choice ? '← Cambiar entrada o salida' : (activePanel === 'Interior' ? '← Volver al inicio' : '← Cambiar tipo de persona');
    element('tablet-step-title').textContent = choice
      ? `${choice === 'entrada' ? 'Entrada' : 'Salida'} · ${activePanel}`
      : `¿Qué quieres hacer? · ${activePanel}`;
  }
  element('message').textContent = '';
  if (choice) {
    clearEntryDetails();
    loadPeople();
  }
}

element('choose-entry').addEventListener('click', () => chooseMovement('entrada'));
element('choose-exit').addEventListener('click', () => chooseMovement('salida'));

for (const tab of tabs) tab.addEventListener('click', () => selectPanel(tab.dataset.panel));
element('tablet-back').addEventListener('click', () => {
  if (!tabletTerminal) return;
  if (movementChoice) {
    if (tabletFormStep === 'signature') {
      tabletFormStep = 'person';
      element('movement').dataset.step = 'person';
      element('person-panel').hidden = false;
      element('signature-panel').hidden = true;
      element('tablet-sign-next').hidden = false;
      element('tablet-required-note').hidden = false;
      element('tablet-back').textContent = '← Cambiar entrada o salida';
      const selectedName = addingPerson ? element('new-name').value.trim() : people[Number(element('person').value)]?.name;
      element('tablet-step-title').textContent = `Selecciona la persona${selectedName ? ` · ${selectedName}` : ''}`;
    } else chooseMovement('');
  } else {
    showTabletCategoryStep();
  }
});

function findPendingEntry(type, name, company) {
  const companyKey = value => uppercase(value).normalize('NFD').replace(/[^A-Z0-9]/g, '');
  return readRecords().find(row => row.type === type && uppercase(row.name).trim() === uppercase(name).trim() &&
    companyKey(row.company) === companyKey(company) && !row.exit && !row.correction && !row.annulledAt);
}

function confirmPendingExit(entry) {
  const dialog = element('pending-exit-dialog');
  if (dialog.open) return Promise.resolve(false);
  const date = new Date(entry);
  const day = date.toLocaleDateString('es-ES', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid'});
  const time = date.toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid'});
  element('pending-exit-date').textContent = `${day} a las ${time}`;
  dialog.returnValue = '';
  return new Promise(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'continue'), {once: true});
    dialog.showModal();
  });
}

element('tablet-sign-next').addEventListener('click', async () => {
  const internal = activePanel === 'Internos';
  const value = element('person').value;
  const person = !addingPerson && value !== '' ? people[Number(value)] : null;
  const name = addingPerson ? uppercase(element('new-name').value.trim()) : person?.name || '';
  const selectedCompany = uppercase(element(internal ? 'internal-company' : 'company').value.trim());
  const company = selectedCompany || person?.company || '';
  const identification = uppercase(element('identification').value.trim() || person?.identification || '');
  if (!name || (movementChoice === 'entrada' && !company)) {
    element('person-message').textContent = !name
      ? (addingPerson ? 'Escribe el nombre y apellidos.' : 'Selecciona una persona.')
      : (internal ? 'Selecciona la empresa interna.' : 'Indica la empresa de la persona externa.');
    (!name ? (addingPerson ? element('new-name') : element('person')) : element(internal ? 'internal-company' : 'company')).focus();
    return;
  }
  if (!identification) {
    element('person-message').textContent = 'El DNI es obligatorio. Completa el dato antes de pasar a la firma.';
    element('identification').focus();
    return;
  }
  element('person-message').textContent = '';
  approvedPendingEntry = '';
  const pending = movementChoice === 'entrada' && findPendingEntry(activePanel, name, company);
  if (pending) {
    if (!await confirmPendingExit(pending.entry)) return;
    approvedPendingEntry = pending.entry;
  }
  element('tablet-sign-summary').textContent = `${movementChoice === 'entrada' ? 'Entrada' : 'Salida'} · ${name}${company ? ` · ${company}` : ''}`;
  element('tablet-sign-summary').hidden = false;
  tabletFormStep = 'signature';
  element('movement').dataset.step = 'signature';
  element('person-panel').hidden = true;
  element('tablet-sign-next').hidden = true;
  element('signature-panel').hidden = false;
  element('tablet-required-note').hidden = true;
  element('tablet-back').textContent = '← Volver a los datos';
  element('tablet-step-title').textContent = `Firma · ${name}`;
  clearSignature();
  element('signature').scrollIntoView({block: 'center', behavior: 'smooth'});
});

function showTabletCategoryStep() {
  clearTimeout(confirmationTimer);
  activePanel = undefined;
  movementChoice = '';
  element('confirmation').hidden = true;
  element('terminal').hidden = true;
  element('management').hidden = true;
  element('present-panel').hidden = true;
  historyPanel.hidden = true;
  element('refresh-present').hidden = true;
  element('evacuation-subtitle').hidden = true;
  element('tablet-back').hidden = true;
  element('tablet-step-title').hidden = true;
  element('preview-nav').hidden = false;
  document.querySelector('#terminal .movement-choice').hidden = false;
  element('movement').hidden = true;
  element('person-panel').hidden = false;
  element('signature-panel').hidden = true;
  element('tablet-sign-next').hidden = true;
  element('tablet-required-note').hidden = true;
  element('movement').dataset.step = 'person';
  tabletFormStep = 'person';
  for (const tab of tabs) tab.setAttribute('aria-pressed', 'false');
}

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
    if (tabletTerminal) {
      const list = element('present');
      list.replaceChildren(...(present.length ? present.map(row => {
        const item = document.createElement('li');
        const name = document.createElement('span');
        name.className = 'evac-name';
        name.textContent = row.name || 'SIN NOMBRE';
        const details = document.createElement('span');
        details.className = 'evac-details';
        details.textContent = [row.company, row.type, 'Entrada ' + timeOf(row.entry)].filter(Boolean).join(' · ');
        item.append(name, details);
        return item;
      }) : [Object.assign(document.createElement('li'), {textContent: 'No hay personas registradas dentro en este momento.'})]));
    } else {
      showList('present', present.map(row => [row.name, row.company, row.type, 'Entrada ' + timeOf(row.entry)].filter(Boolean).join(' · ')));
    }
    present.forEach((row, index) => {
      if (tabletTerminal) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'secondary';
      button.textContent = 'Registrar salida';
      button.addEventListener('click', () => openExit(row));
      element('present').children[index].append(' ', button);
    });
    return;
  }
  renderHistory(records);
}

for (const tab of document.querySelectorAll('[data-history]')) {
  tab.addEventListener('click', () => {
    historyType = tab.dataset.history;
    render();
  });
}
element('history-search').addEventListener('input', render);
element('history-missing-exit').addEventListener('change', render);

function movementCell(timestamp, fallback) {
  if (!timestamp) return document.createTextNode(fallback);
  const time = document.createElement('time');
  time.dateTime = timestamp;
  time.textContent = dateOf(timestamp) + ' · ' + timeOf(timestamp);
  return time;
}

function signatureCell(value, description) {
  if (typeof value !== 'string' || !/^data:image\/png;base64,[a-z0-9+/]+=*$/i.test(value)) {
    return document.createTextNode('—');
  }
  const image = document.createElement('img');
  image.src = value;
  image.alt = description;
  image.loading = 'lazy';
  return image;
}

function renderHistory(records) {
  for (const tab of document.querySelectorAll('[data-history]')) {
    tab.setAttribute('aria-pressed', String(tab.dataset.history === historyType));
  }
  const internal = historyType === 'Internos';
  const columns = [
    ['Nombre', row => row.name],
    ['Empresa', row => row.company],
    ['DNI', row => row.identification],
    ...(internal ? [
      ['Acompañante', row => row.escort],
      ['Distintivo', row => row.badge],
      ['Matrícula', row => row.vehicle]
    ] : [
      ['A quién visita', row => row.host],
      ['Recibido tríptico', row => row.leaflet]
    ]),
    ['Entrada', row => movementCell(row.entry, '—')],
    ['Firma de entrada', row => signatureCell(row.entrySignature, 'Firma de entrada de ' + row.name)],
    ['Salida', row => movementCell(row.exit, row.annulledAt ? 'Entrada anulada' :
      row.correction ? 'Salida sin registrar' :
      'Salida pendiente')],
    ['Firma de salida', row => signatureCell(row.exitSignature, 'Firma de salida de ' + row.name)]
  ];
  const allEntries = records.filter(row => row.type === historyType).slice().reverse();
  const tokens = element('history-search').value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().split(/\s+/).filter(Boolean);
  const missingExitOnly = element('history-missing-exit').checked;
  const entries = allEntries.filter(row => {
    if (missingExitOnly && (!row.correction || row.exit || row.annulledAt)) return false;
    const searchable = [row.name, row.company, row.identification, row.host, row.escort, row.badge, row.vehicle]
      .filter(Boolean).join(' ').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return tokens.every(token => searchable.includes(token));
  });
  element('history-count').textContent = tokens.length
    ? `${entries.length} de ${allEntries.length} registros`
    : `${allEntries.length} ${allEntries.length === 1 ? 'registro' : 'registros'}`;
  const empty = element('history-empty');
  empty.textContent = allEntries.length === 0
    ? 'Sin registros en este grupo.'
    : 'No hay registros que coincidan. Borra la búsqueda para volver a ver el historial completo.';
  empty.hidden = entries.length > 0;
  element('history-table-wrap').hidden = entries.length === 0;
  const header = document.createElement('tr');
  for (const [label] of columns) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    header.append(cell);
  }
  element('history-head').replaceChildren(header);
  element('history-body').replaceChildren(...entries.map(row => {
    const line = document.createElement('tr');
    for (const [, value] of columns) {
      const cell = document.createElement('td');
      cell.append(value(row) || '—');
      line.append(cell);
    }
    return line;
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

function loadPeople({preserveForm = false} = {}) {
  const selectedValue = element('person').value;
  const previousPerson = selectedValue !== '' ? people[Number(selectedValue)] : null;
  const previousPersonKey = previousPerson
    ? JSON.stringify([searchText(previousPerson.name), searchText(previousPerson.company)])
    : '';
  const previousSearch = preserveForm ? element('person-search').value : '';
  const previousAddingPerson = preserveForm && addingPerson;
  const internal = activePanel === 'Internos';
  const records = internal ? [] : readRecords().filter(row => row.type === activePanel);
  const contacts = directoryNames.filter(row => row.type === activePanel);
  const openRecords = readRecords().filter(row => row.type === activePanel && !row.exit && !row.correction && !row.annulledAt);
  const exitCandidates = openRecords.map(row => {
    const contact = contacts.find(person => searchText(person.name) === searchText(row.name) &&
      (!person.company || !row.company || searchText(person.company) === searchText(row.company)));
    return contact ? {...row, identification: row.identification || contact.identification || '', company: row.company || contact.company || ''} : row;
  });
  const candidates = movementChoice === 'salida' ? exitCandidates : [...contacts, ...records];
  const unique = new Map();
  for (const row of candidates) {
    const key = JSON.stringify([row.name.toLowerCase(), row.company.toLowerCase()]);
    const previous = unique.get(key);
    unique.set(key, previous ? {
      ...row,
      identification: previous.identification || row.identification || '',
      company: previous.company || row.company || ''
    } : row);
  }
  const companyFilter = internal && movementChoice === 'entrada' ? element('internal-company').value : '';
  people = [...unique.values()]
    .filter(row => !companyFilter || !row.company || searchText(row.company) === searchText(companyFilter))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  if (preserveForm) {
    element('person-search').value = previousSearch;
    addingPerson = previousAddingPerson;
    let selectedIndex = previousPersonKey
      ? people.findIndex(row => JSON.stringify([searchText(row.name), searchText(row.company)]) === previousPersonKey)
      : -1;
    if (selectedIndex < 0 && previousPerson) {
      const nameMatches = people.map((row, index) => searchText(row.name) === searchText(previousPerson.name) ? index : -1)
        .filter(index => index >= 0);
      if (nameMatches.length === 1) selectedIndex = nameMatches[0];
    }
    renderPersonOptions(selectedIndex < 0 ? '' : String(selectedIndex));
  } else {
    element('person-search').value = '';
    addingPerson = false;
    renderPersonOptions();
  }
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
  if (tabletTerminal && activePanel === 'Externos' && options.length > 1) {
    feedback.textContent += ' Desliza lateralmente para ver más resultados.';
  }
  results.replaceChildren(...options.map(option => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option.text;
    button.addEventListener('click', () => {
      element('person-search').value = '';
      clearEntryDetails();
      renderPersonOptions(option.value);
      updatePersonFields();
      element('person').focus();
    });
    item.append(button);
    return item;
  }));
}

element('person-search').addEventListener('input', () => {
  const previous = element('person').value;
  renderPersonOptions(element('person').value);
  if (previous !== element('person').value) clearEntryDetails();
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
  const selectedPerson = !newPerson && element('person').value !== '' ? people[Number(element('person').value)] : null;
  const personReady = newPerson || Boolean(selectedPerson);
  const missingExistingIdentification = Boolean(selectedPerson && !selectedPerson.identification);
  const needsIdentification = newPerson || missingExistingIdentification || Boolean(element('identification').value);
  const missingExistingCompany = Boolean(selectedPerson && !selectedPerson.company);
  const needsInternalCompany = activePanel === 'Internos' && movementChoice === 'entrada' &&
    (newPerson || missingExistingCompany);
  const internalCompanyFilter = activePanel === 'Internos' && movementChoice === 'entrada' &&
    !newPerson && !selectedPerson;
  const needsExternalCompany = activePanel === 'Externos' && movementChoice === 'entrada' &&
    (newPerson || missingExistingCompany || Boolean(element('company').value));

  element('entry-action').hidden = movementChoice !== 'entrada' || !personReady;
  element('exit-action').hidden = movementChoice !== 'salida' || !personReady;
  element('add-person').hidden = movementChoice !== 'entrada' || !['Internos', 'Externos'].includes(activePanel);
  element('visit-details').hidden = movementChoice !== 'entrada' || !personReady;
  element('signature-panel').hidden = tabletTerminal || !personReady;
  element('tablet-sign-next').hidden = !tabletTerminal || !movementChoice || !personReady;
  element('internal-company-label').hidden = !(needsInternalCompany || internalCompanyFilter);
  element('internal-company-caption').textContent = needsInternalCompany ? 'Empresa interna' : 'Filtrar por empresa';
  element('internal-company').options[0].textContent = needsInternalCompany ? 'Selecciona una empresa' : 'Todas las empresas internas';
  element('internal-company').required = needsInternalCompany;
  element('internal-company-star').hidden = !needsInternalCompany;
  element('external-company-label').hidden = !needsExternalCompany;
  element('company').required = needsExternalCompany;
  element('external-company-star').hidden = !needsExternalCompany;
  element('escort-label').hidden = activePanel !== 'Internos';
  element('badge-label').hidden = activePanel !== 'Internos';
  element('vehicle-label').hidden = activePanel !== 'Internos';
  element('host-label').hidden = activePanel !== 'Externos';
  element('leaflet-label').hidden = activePanel !== 'Externos';
  element('identification-field').hidden = !needsIdentification;
  element('identification').required = needsIdentification;
  element('identification-help').hidden = !missingExistingIdentification;
  element('identification-help').textContent = missingExistingIdentification
    ? 'Esta persona ya existe, pero su ficha no tiene DNI. Añádelo para completar sus datos.'
    : 'El DNI se guardará en su ficha para próximos registros.';
  element('person-required-star').hidden = newPerson;
  element('add-person').setAttribute('aria-expanded', String(newPerson));
  element('add-person').textContent = newPerson ? 'Cancelar alta' : '＋ Dar de alta';
  element('person').disabled = newPerson;
  element('person').required = !newPerson;
  element('new-name').required = newPerson;
  element('new-name-label').hidden = !newPerson;
  element('person-search-label').hidden = newPerson || !['Internos', 'Externos'].includes(activePanel);
  if (newPerson) {
    element('search-feedback').hidden = true;
    element('search-results').hidden = true;
  }
  element('new-person').hidden = !(newPerson || needsIdentification);
  element('exit-action').disabled = !element('person').value;
}

element('internal-company').addEventListener('change', () => {
  if (addingPerson) {
    updatePersonFields();
    return;
  }
  const value = element('person').value;
  const selectedPerson = value !== '' ? people[Number(value)] : null;
  if (selectedPerson && !selectedPerson.company) {
    updatePersonFields();
    return;
  }
  clearEntryDetails();
  loadPeople();
});

element('person').addEventListener('change', () => {
  clearEntryDetails();
  updatePersonFields();
});
element('add-person').addEventListener('click', () => {
  addingPerson = !addingPerson;
  clearEntryDetails();
  if (!addingPerson) renderPersonOptions(element('person').value);
  updatePersonFields();
  if (addingPerson) element('new-name').focus({preventScroll: true});
});

function playPresenceAlert() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const start = context.currentTime;
    // Two soft notes make the alert easy to notice without sounding like an alarm.
    [[660, 0], [880, 0.16]].forEach(([frequency, offset]) => {
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, start + offset);
      volume.gain.exponentialRampToValueAtTime(0.12, start + offset + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.14);
      oscillator.connect(volume);
      volume.connect(context.destination);
      oscillator.start(start + offset);
      oscillator.stop(start + offset + 0.15);
    });
    setTimeout(() => context.close().catch(() => {}), 700);
  } catch (error) {
    // Audio can be unavailable or blocked by the browser; the visual confirmation remains.
    console.info('No se pudo reproducir el aviso sonoro de presencia', error);
  }
}

function showConfirmation(entry, timestamp, name) {
  element('terminal').hidden = true;
  element('preview-nav').hidden = true;
  const title = element('confirmation-title');
  title.textContent = `${entry ? '✓ Entrada registrada' : '✓ Salida registrada'}: ${name}`;
  element('confirmation-time').textContent = timestamp ? timeOf(timestamp) : '';
  element('confirmation').hidden = false;
  title.focus();
  confirmationTimer = setTimeout(() => tabletTerminal ? showTabletCategoryStep() : selectPanel('Interior'), 7000);
}

element('next-person').addEventListener('click', () => tabletTerminal ? showTabletCategoryStep() : selectPanel('Interior'));

element('movement').addEventListener('submit', async event => {
  event.preventDefault();
  if (!management || saving || activePanel === 'Interior' || !movementChoice || event.submitter?.value !== movementChoice) return;
  const type = activePanel;
  const internal = type === 'Internos';
  const value = element('person').value;
  const isNew = addingPerson;
  const person = value === '' || isNew ? null : people[Number(value)];
  const name = isNew ? uppercase(element('new-name').value.trim()) : person?.name;
  const selectedCompany = uppercase(element(internal ? 'internal-company' : 'company').value.trim());
  const company = selectedCompany || person?.company || '';
  const identification = uppercase(element('identification').value.trim() || person?.identification || '');
  const escort = internal ? uppercase(element('escort').value.trim()) : '';
  const badge = internal ? uppercase(element('badge').value.trim()) : '';
  const vehicle = internal ? uppercase(element('vehicle').value.trim()) : '';
  const host = internal ? '' : uppercase(element('host').value.trim());
  const leaflet = internal ? '' : element('leaflet').value;
  const entry = event.submitter.value === 'entrada';
  const message = element('message');
  if (!name || (entry && !company)) {
    message.textContent = !name
      ? (isNew ? 'Escribe el nombre y apellidos.' : 'Selecciona una persona.')
      : (internal ? 'Selecciona la empresa interna.' : 'Indica la empresa de la persona externa.');
    return;
  }
  if (!identification) {
    message.textContent = 'El DNI es obligatorio para registrar la entrada o salida.';
    return;
  }
  if (!signed) {
    message.textContent = 'Firma en el recuadro antes de guardar.';
    return;
  }
  const signature = canvas.toDataURL();
  const current = entry && findPendingEntry(type, name, company);
  saving = true;
  const buttons = [...event.target.querySelectorAll('button[type="submit"],button[value]')];
  for (const button of buttons) button.disabled = true;
  try {
    if (current && (!tabletTerminal || approvedPendingEntry !== current.entry) &&
        !await confirmPendingExit(current.entry)) return;
    const savedAt = await requestPresence('save', {type, entry, name, company, identification, escort, badge, vehicle, host, leaflet, signature, isNew,
      correctPending: current ? current.entry : ''});
    clearEntryDetails();
    loadPeople();
    showConfirmation(entry, savedAt, name);
  } catch (error) {
    message.textContent = error.message;
  } finally {
    saving = false;
    for (const button of buttons) button.disabled = button.value === 'salida' && !element('person').value;
  }

});

const cleanupDialog = element('presence-cleanup');
const cleanupForm = element('presence-cleanup-form');
let cleanupRevision = '';
let cleanupBusy = false;
element('presence-cleanup-cancel').addEventListener('click', () => cleanupDialog.close());
cleanupDialog.addEventListener('cancel', event => { if (cleanupBusy) event.preventDefault(); });
cleanupForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (cleanupBusy || !cleanupRevision) return;
  const start = element('presence-cleanup-start').value;
  const end = element('presence-cleanup-end').value;
  const feedback = element('presence-cleanup-feedback');
  if (start > end) {
    feedback.textContent = 'La fecha inicial debe ser anterior o igual a la final.';
    return;
  }
  if (!confirm(`Comprueba que tienes el Excel guardado. ¿Borrar definitivamente del servidor los registros de internos y externos con entrada entre el ${start.split('-').reverse().join('/')} y el ${end.split('-').reverse().join('/')}? Se conservarán las entradas abiertas.`)) return;
  cleanupBusy = true;
  const controls = [...cleanupForm.querySelectorAll('button, input')];
  controls.forEach(control => { control.disabled = true; });
  feedback.textContent = 'Limpiando el historial…';
  try {
    const {removed} = await requestPresence('cleanup', {start, end, revision: cleanupRevision});
    cleanupRevision = '';
    render();
    cleanupDialog.close();
    window.alert(removed ? `Registros eliminados del servidor: ${removed}.` : 'El tramo no contiene registros que se puedan limpiar.');
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    cleanupBusy = false;
    controls.forEach(control => { control.disabled = false; });
  }
});

element('export').addEventListener('click', async () => {
  if (!management || tabletTerminal) return;
  const button = element('export');
  button.disabled = true;
  try {
    const snapshot = await requestPresence('export-snapshot');
    exportPresenceWorkbook(snapshot.records);
    if (confirm('Se ha iniciado la descarga del Excel. ¿Quieres limpiar también un tramo del historial del servidor?')) {
      cleanupRevision = snapshot.revision;
      cleanupForm.reset();
      element('presence-cleanup-feedback').textContent = '';
      cleanupDialog.showModal();
    }
  } catch (error) {
    console.error('Error al descargar el registro', error);
    window.alert('No se pudo descargar el registro de presencia. ' + (error.message || ''));
  } finally {
    button.disabled = false;
  }
});

function exportPresenceWorkbook(records) {
  const book = XLSX.utils.book_new();
  const internals = [['Distintivo', 'Fecha', 'Nombre', 'Nº identificación', 'Empresa', 'Matrícula vehículo', 'Acompañante', 'Hora entrada', 'Firma', 'Hora salida', 'Firma']];
  const externals = [['Día', 'Nombre', 'DNI', 'Empresa', 'A quién visita', 'Hora entrada', 'Firma', 'Hora salida', 'Firma', 'Recibido Tríptico']];
  const images = [[], []];
  for (const row of records.filter(row => !row.annulledAt).slice().sort((a, b) => {
    const rank = type => type === 'Internos' ? 0 : 1;
    return rank(a.type) - rank(b.type) || new Date(a.entry) - new Date(b.entry);
  })) {
    const date = dateOf(row.entry);
    const start = timeOf(row.entry);
    const end = timeOf(row.exit) || (row.correction ? 'Salida sin registrar' : 'Salida pendiente');
    const internal = row.type === 'Internos';
    const table = internal ? internals : externals;
    const signatures = images[internal ? 0 : 1];
    const rowIndex = table.length;
    for (const [data, column] of [[row.entrySignature, internal ? 8 : 6], [row.exitSignature, internal ? 10 : 8]]) {
      if (typeof data === 'string' && /^data:image\/png;base64,[a-z0-9+/]+=*$/i.test(data)) {
        signatures.push({data, column, row: rowIndex});
      }
    }
    if (internal) table.push([row.badge || '', date, row.name, row.identification || '', row.company, row.vehicle || '', row.escort, start, '', end, '']);
    else table.push([date, row.name, row.identification || '', row.company, row.host || '', start, '', end, '', row.leaflet || '']);
  }
  for (const [index, rows] of [internals, externals].entries()) {
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet['!rows'] = [];
    sheet['!cols'] = rows[0].map(header => ({wch: ['Firma', 'Hora salida'].includes(header) ? 21 : Math.max(header.length + 3, 14)}));
    for (const image of images[index]) sheet['!rows'][image.row] = {hpt: 33};
    XLSX.utils.book_append_sheet(book, sheet, index === 0 ? '1316.01 Registro Recepción' : '1316.02 Control de accesos');
  }
  downloadPresenceWorkbook(book, images);
}

if (!management) {
  document.querySelector('header > p').textContent = 'Accede desde la aplicación de gestión del centro.';
} else {
  requestPresence('load').then(() => {
    const latestRecord = sharedRecords.slice().reverse().find(row => row.type === 'Internos' || row.type === 'Externos');
    if (latestRecord) historyType = latestRecord.type;
    element('preview-nav').hidden = false;
    if (tabletTerminal) {
      showTabletCategoryStep();
      document.title = 'Registro de presencia · Tablet';
    } else {
      selectPanel('Interior');
    }
    setInterval(refreshPresence, 20000);
    window.addEventListener('focus', refreshPresence);
    window.addEventListener('online', refreshPresence);
    window.addEventListener('offline', () => renderSyncStatus(true));
    document.addEventListener('visibilitychange', refreshPresence);
  }).catch(error => {
    document.querySelector('header > p').textContent = error.message;
  });
}

if (management && !tabletTerminal && window.frameElement && typeof ResizeObserver === 'function') {
  const panel = document.querySelector('main');
  const fitFrame = () => {
    const styles = getComputedStyle(document.body);
    const padding = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
    window.frameElement.style.height = Math.ceil(panel.getBoundingClientRect().height + padding + 2) + 'px';
  };
  new ResizeObserver(fitFrame).observe(panel);
}
