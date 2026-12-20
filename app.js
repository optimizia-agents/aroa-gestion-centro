const madridDateFormat = new Intl.DateTimeFormat('es-ES', {
 timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit'
});
let appRevision=null, appDocument={}, editorBusy=false, directoryImportBusy=false;
const TRAINING_PHASES = {
 theory: {label: 'Formación teórica', short: 'Teoría', states: {
  pending: 'Pendiente', completed: 'Realizada', na: 'No aplica'
 }},
 qualification: {label: 'Capacitación', short: 'Capacitación', states: {
  pending: 'Sin registrar', apto: 'Apto', practicas: 'Prácticas', formacion: 'Formación'
 }}
};
let trainingEditor = null;
const PRESENTATION_KEY = '8f31c';
const DEMO_MODE = new URLSearchParams(window.location.search).get('p') === PRESENTATION_KEY;
const centerRows = [];
const pendingRows = [];
const directoryRows = [];
const templateRows = [];
const workPermitRows = [];
const procedureRows = [];
const improvementRows = [];
const caseRows = [];
const applicationRows = [];
const TEMPLATE_LIBRARY_REVISION = '20260919-biblioteca-15';
const WORK_PERMIT_LIBRARY_REVISION = '20261014-permisos-1';
const PROCEDURE_LIBRARY_REVISION = '20260919-procedimientos-8';
const DEFAULT_TEMPLATE_ROWS = [
 {id:'template-01',name:'Registro de recepción',url:''},
 {id:'template-02',name:'Control de accesos al Sales Center',url:''},
 {id:'template-03',name:'Comprobaciones diarias de la carretilla',url:''},
 {id:'template-04',name:'Impreso de registro de entrega de EPI',url:''},
 {id:'template-05',name:'Registro de control de documentación',url:''},
 {id:'template-06',name:'Registro de horas de trabajo CVA',url:''},
 {id:'template-07',name:'Lista de comprobaciones según RD 97/2020',url:''},
 {id:'template-08',name:'Registro de trabajos en solitario',url:''},
 {id:'template-09',name:'Registro de entrega de la evaluación de riesgos',url:''},
 {id:'template-10',name:'Ficha de asistencia formativa en aula',url:''},
 {id:'template-11',name:'Checklist anual de inspección de escaleras portátiles',url:''},
 {id:'template-12',name:'Gestión de botiquines',url:''},
 {id:'template-13',name:'Checklist de estanterías',url:''},
 {id:'template-14',name:'Registro de limpieza mensual',url:''},
 {id:'template-15',name:'Autocontrol de recepción de producto medicinal',url:''}
];
function parseMoneyValue(value){
 const raw=String(value??'').replace(/\s|€/g,'').trim();
 if(!raw)return null;
 const lastComma=raw.lastIndexOf(','),lastDot=raw.lastIndexOf('.');
 let normalized=raw;
 if(lastComma>=0&&lastDot>=0){const decimal=lastComma>lastDot?',':'.';const thousands=decimal===','?'.':',';normalized=raw.split(thousands).join('').replace(decimal,'.');}
 else if(lastComma>=0||lastDot>=0){const separator=lastComma>=0?',':'.';const parts=raw.split(separator);const decimals=parts[parts.length-1];normalized=parts.length===2&&decimals.length===3?parts.join(''):raw.replace(separator,'.');}
 const amount=Number(normalized);return Number.isFinite(amount)?amount:null;
}
function formatMoneyValue(value){const amount=parseMoneyValue(value);return amount===null?'':new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2}).format(amount)+' €'}
const SAP_IMPORT_ROWS = [];
const SAP_DOCUMENT_DATES = {"4507105681":"16/09/2026","4507105680":"16/09/2026","4507007736":"11/03/2026","4506639671":"01/02/2025","4507026063":"01/01/2026","4506645062":"15/02/2025","4900160502":"30/06/2025","4400799587":"21/07/2026","4507123046":"01/07/2026","4507120107":"01/07/2026","4507119313":"01/07/2026","4507116677":"01/07/2026","4507112970":"01/07/2026","4507085738":"26/06/2026","4506670015":"30/04/2025","4506719288":"04/05/2026","4507030154":"29/04/2026","4506941948":"29/04/2026","4507036077":"20/04/2026","4507018162":"01/04/2026","4506872953":"02/02/2026","4506873736":"02/02/2026","4506943957":"02/02/2026","4506974317":"31/01/2026","4506816352":"12/02/2025","4506664771":"17/03/2025","4506638772":"19/02/2025","4506693469":"18/03/2025","4506918610":"26/11/2025","4506861372":"16/10/2025","4506887082":"27/10/2025","4506794695":"25/08/2025","4506797354":"19/08/2025","4506699527":"16/07/2025","4506794692":"16/07/2025","4506783314":"30/06/2025","4506783431":"19/06/2025","4506688747":"13/06/2025","4506579316":"20/05/2025","4506747572":"10/05/2025","4506803505":"08/05/2025","4506724123":"08/05/2025","4506700813":"10/04/2025","4506582992":"10/03/2025","4506656885":"28/02/2025","4506657049":"28/02/2025","4506660933":"28/02/2025","4506660901":"28/02/2025","4506647112":"27/02/2025","4506643372":"24/02/2025","4506628531":"07/02/2025"};
const DEFAULT_PROCEDURE_ROWS = [
 {id:'procedure-01',number:'1316.19.1001',name:'Plan de circulación del Sales Center Fuenlabrada',version:'',author:'Aroa Rodríguez',status:'Pendiente',notes:'',url:''},
 {id:'procedure-02',number:'1316.19.1002',name:'Funcionamiento de oficinas del Sales Center Fuenlabrada',version:'',author:'Aroa Rodríguez',status:'Pendiente',notes:'',url:''},
 {id:'procedure-03',number:'1316.19.1003',name:'Funcionamiento del almacén del Sales Center Fuenlabrada',version:'',author:'Aroa Rodríguez',status:'Pendiente',notes:'',url:''},
 {id:'procedure-04',number:'1316.19.1004',name:'Carga y descarga de producto en vehículo de cliente (ventanilla)',version:'',author:'Aroa Rodríguez',status:'Pendiente',notes:'',url:''},
 {id:'procedure-05',number:'1316.DOC.033',name:'JSA: carga de botellas en furgonetas con estructura CVA',version:'',author:'',status:'Pendiente',notes:'',url:''},
 {id:'procedure-06',number:'1316.FORM.012',name:'Registro de formación sobre uso de detectores personales',version:'',author:'',status:'Pendiente',notes:'',url:''},
 {id:'procedure-07',number:'',name:'Cartel de Fuenlabrada con pasos de cebra',version:'',author:'',status:'Pendiente',notes:'',url:''},
 {id:'procedure-08',number:'',name:'Cartel del plan de circulación del Sales Center Fuenlabrada',version:'',author:'',status:'Pendiente',notes:'',url:''}
];
let directoryHeaders = [];
let directoryLoaded = false;
let directoryLoading = false;
let directoryError = "";
let directoryLoadInFlight = null;
let directoryEpoch = 0;
let directoryPage = 1;
const DIRECTORY_PAGE_SIZE = 100;
const DIRECTORY_COLLECTION = 'customerDirectoryChunks';
const DIRECTORY_META_COLLECTION = 'customerDirectoryMeta';
const DIRECTORY_CHUNK_SIZE = 50;
const FIREBASE_CONFIG={apiKey:'AIzaSyDnKzXeRJPb3NVr--DbG44t1YyRMZyncPM',authDomain:'aroa-gestion-centro.firebaseapp.com',projectId:'aroa-gestion-centro',storageBucket:'aroa-gestion-centro.firebasestorage.app',messagingSenderId:'499180389940',appId:'1:499180389940:web:68c89efd9890b7c1ceac61'};
const FIREBASE_ALLOWED_EMAIL='optimizia.agents@gmail.com';
const ORIGINAL_MAINTENANCE_META={
'Revisión lavaojos de emergencia':['INTERNO',''],'Limpieza Nave y cristales':['EXTERNO','ISS FACILITY'],'Exámenes de salud de los empleados':['EXTERNO','VITALY'],'CARTEL SEÑALIZACION PLAN DE CIRCULACION Y FIRMAR RECIBIDO PLAN DE CIRCULACION':['',''],'Mantenimiento Preventivo del Portón':['EXTERNO','PROPERVALL'],'Limpieza oficinas y baños registro':['EXTERNO','ISS FACILITY'],'Escalera - inspección visual':['INTERNO',''],'Control de Plagas':['EXTERNO','Anticymex'],'PCI - Extintores portátiles, BIE (3 uds), Sistema detección/alarma (central, pulsadores, sirenas), Sectorización y evacuación':[['INTERNO',''],['EXTERNO','CYRASA']],'Estanterías trastienda (archivo/oficina) - inspección visual':['INTERNO',''],'Botiquín':['INTERNO',''],'Formación Emergency Preparedness-Annual (LearnEx 50009058)':['INTERNO',''],'Plan de Circulación (límite 8 km/h) - revisión':['INTERNO',''],'Formación Primeros Auxilios (50689913)':['EXTERNO','VITALY'],'Formación uso de extintores (hands on) (50954288)':['EXTERNO','VITALY'],'MAUs -Plan de Autoprotección Revisión/actualización del documento':['EXTERNO','RISCAT'],'PRL / Evaluación de Riesgos':['INTERNO','CM'],'Inspección Portón RD 1215 OCA':['EXTERNO','EUROCONTROL'],'Inspección APQ (Almacenamiento de Productos Químicos)':['EXTERNO','APAVE'],'Revision Carretilla elevadora LINDE E25':['EXTERNO','LINDE'],'Licencia de apertura y funcionamiento':['EXTERNO','Ayto de Fuenlabrada'],'Certificado de Instalación Eléctrica de Baja Tensión (CIE)':['EXTERNO',''],'Carretilla elevadora - checklist diario':['INTERNO',''],'MAUs - Revisión por cambios (personal/horario/instalación)':['EXTERNO','RISCAT'],'Simulacro de emergencia (documentado)':['INTERNO','CM'],'CARA Evaluación de Riesgos por Agentes Químicos':['INTERNO',''],'Informes higiénicos y ergonómicos, psicosociales':['EXTERNO','VITALY'],'Formación CVA en carga/descarga de vehículos':['EXTERNO','CVA'],'Formación CVA en carretillas elevadoras/traspaletas':['EXTERNO','CVA'],'Formación CVA en manipulación de botellas':['EXTERNO','CVA'],'Formacion Mylearning':['INTERNO',''],'Apertura del centro de trabajo':['EXTERNO','Comunidad de Madrid'],'ATEX - Zona de carga de carretilla':['INTERNO','RISCAT'],'CAE - divulgación MAUs a contratas y visitas':['INTERNO',''],'Licencia de actividad (cambio de titularidad)':['EXTERNO',''],'Registro Establecimientos Industriales (REIC)':['EXTERNO',''],'Registro Sanitario':['EXTERNO',''],'RITE - Instalaciones térmicas (climatización)':['EXTERNO',''],'Tasa de recogida de residuos/basura':['EXTERNO',''],'Instrucciones de Trabajo (IT) (Nuevos procedimientos) (Incluído ventanilla si procede)':['INTERNO',''],'Organigrama del centro':['INTERNO',''],'Programa Comunicación de Riesgos (productos químicos)':['INTERNO',''],'Programa de Conservación Auditiva':['INTERNO',''],'Programa de Protección Respiratoria':['INTERNO','']};
function maintenanceMetaFor(row,seen){const raw=String(row.activity||'').trim(), entry=ORIGINAL_MAINTENANCE_META[raw];if(!entry)return null;if(Array.isArray(entry[0])){const i=seen[raw]||0;seen[raw]=i+1;return entry[Math.min(i,entry.length-1)]}return entry}

let firebaseDb=null,firebaseAuth=null,firebaseUser=null,firebaseWriteQueue=Promise.resolve();

const DEMO_DOCUMENT={
 center:[
  {id:'demo-center-1',activity:'Revisión mensual del inventario',category:'Operaciones',frequency:'Mensual',last:'01/09/2026',next:'01/10/2026',owner:'Responsable del centro',type:'INTERNO',provider:'',action:'Comprobar diferencias y cerrar el registro.',status:'open'},
  {id:'demo-center-2',activity:'Mantenimiento de la puerta de acceso',category:'Mantenimiento',frequency:'Anual',last:'15/02/2026',next:'15/02/2027',owner:'Mantenimiento',type:'EXTERNO',provider:'Proveedor Demo',action:'Solicitar fecha de revisión.',status:'process'},
  {id:'demo-center-3',activity:'Comprobación de señalización de evacuación',category:'Seguridad',frequency:'Trimestral',last:'20/09/2026',next:'20/12/2026',owner:'Equipo del centro',type:'INTERNO',provider:'',action:'Revisar carteles de salida y reponer los deteriorados.',status:'done'},
  {id:'demo-center-4',activity:'Revisión de extintores de muestra',category:'Seguridad',frequency:'Anual',last:'12/01/2026',next:'12/01/2027',owner:'Proveedor Demo',type:'EXTERNO',provider:'Servicios Técnicos Demo',action:'Confirmar visita anual.',status:'open'},
  {id:'demo-center-5',activity:'Checklist de apertura del almacén',category:'Operaciones',frequency:'Diario',last:'14/10/2026',next:'15/10/2026',owner:'Responsable del centro',type:'INTERNO',provider:'',action:'Completar la comprobación de apertura.',status:'process'},
  {id:'demo-center-6',activity:'Prueba del kit de derrames',category:'Medio ambiente',frequency:'Semestral',last:'05/07/2026',next:'05/01/2027',owner:'Equipo del centro',type:'INTERNO',provider:'',action:'Verificar absorbentes y registrar reposición.',status:'done'}
 ],
 pending:[
  {id:'demo-pending-1',text:'Confirmar fecha de entrega del material',person:'Cliente Demo Norte',priority:'ALTA',status:'PENDIENTE',date:'05/10/2026',updated:'02/10/2026',comments:'Llamar después de las 10:00.'},
  {id:'demo-pending-2',text:'Revisar propuesta de mejora',person:'Equipo del centro',priority:'NORMAL',status:'EN PROCESO',date:'10/10/2026',updated:'01/10/2026',comments:'Comparar las dos opciones recibidas.'},
  {id:'demo-pending-3',text:'Enviar checklist de acceso a contrata',person:'Proveedor Demo',priority:'NORMAL',status:'PENDIENTE',date:'13/10/2026',updated:'03/10/2026',comments:'Pendiente de confirmar la persona asistente.'},
  {id:'demo-pending-4',text:'Archivar acta de revisión mensual',person:'Responsable del centro',priority:'BAJA',status:'REALIZADO',date:'30/09/2026',updated:'30/09/2026',comments:'Guardado en la carpeta de demostración.'}
 ],
 clients:[
  {id:'demo-client-1',clientNumber:'CLI-001',client:'Cliente Demo Norte',contact:'Persona de contacto',text:'Confirmar condiciones de entrega',priority:'ALTA',status:'PENDIENTE',date:'06/10/2026',updated:'02/10/2026',comments:'Seguimiento pendiente.'},
  {id:'demo-client-2',clientNumber:'CLI-002',client:'Cliente Demo Sur',contact:'Contacto de ejemplo',text:'Enviar información solicitada',priority:'NORMAL',status:'EN PROCESO',date:'08/10/2026',updated:'01/10/2026',comments:'Preparar respuesta con la documentación disponible.'},
  {id:'demo-client-3',clientNumber:'CLI-003',client:'Cliente Demo Centro',contact:'Lucía Ejemplo',text:'Registrar nueva solicitud',priority:'NORMAL',status:'REALIZADO',date:'01/10/2026',updated:'01/10/2026',comments:'Solicitud cerrada en la demostración.'},
  {id:'demo-client-4',clientNumber:'CLI-004',client:'Cliente Demo Este',contact:'Mario Ficticio',text:'Llamar para confirmar la visita',priority:'BAJA',status:'PENDIENTE',date:'14/10/2026',updated:'04/10/2026',comments:''}
 ],
 cases:[
  {id:'demo-case-1',title:'Caso de ejemplo: señalización',status:'Abierto',priority:'Alta',owner:'Responsable del centro',description:'Registro ficticio para mostrar el seguimiento de una acción.'},
  {id:'demo-case-2',title:'Seguimiento de proveedor',status:'En curso',priority:'Normal',owner:'Mantenimiento',description:'Solicitar una fecha de intervención y dejar constancia.'},
  {id:'demo-case-3',title:'Revisión de checklist',status:'Cerrado',priority:'Baja',owner:'Equipo del centro',description:'Ejemplo de caso finalizado con documentación asociada.'}
 ],
 applications:[
  {id:'demo-application-1',name:'Portal de pedidos demo',description:'Herramienta ficticia para consultar pedidos.',status:'Activa',url:'https://example.com/demo/pedidos'},
  {id:'demo-application-2',name:'Registro de visitas demo',description:'Formulario ficticio de control de accesos.',status:'Activa',url:'https://example.com/demo/visitas'},
  {id:'demo-application-3',name:'Panel de indicadores demo',description:'Cuadro de mando de ejemplo.',status:'En revisión',url:'https://example.com/demo/indicadores'}
 ],
 improvements:[
  {id:'demo-improvement-1',name:'Mejora de organización del almacén',category:'Mejora',date:'02/10/2026',provider:'Proveedor Demo',status:'Necesidad detectada',justification:'Ejemplo de compra y mejora',action:'Pendiente de valorar',result:'',amount:'125,00 €'},
  {id:'demo-improvement-2',name:'Reposición de señalización',category:'Seguridad / cumplimiento',date:'18/09/2026',provider:'Servicios Técnicos Demo',status:'Pedido emitido',justification:'Actualizar la señalización del recorrido de evacuación.',action:'Esperar fecha de entrega.',result:'',amount:'480,00 €'},
  {id:'demo-improvement-3',name:'Kit adicional de derrames',category:'Medio ambiente',date:'05/08/2026',provider:'Suministros Demo',status:'Finalizado',justification:'Disponer de material suficiente en la zona de carga.',action:'Material colocado y revisado.',result:'Mejora implantada.',amount:'210,00 €'},
  {id:'demo-improvement-4',name:'Checklist digital de apertura',category:'Operaciones',date:'25/07/2026',provider:'Proveedor Demo',status:'En curso',justification:'Homogeneizar la comprobación diaria.',action:'Validar la versión final con el equipo.',result:'',amount:'75,00 €'}
 ],
 templates:DEFAULT_TEMPLATE_ROWS.map((row,index)=>({...row,id:`demo-${row.id}`,url:`https://example.com/demo/plantilla-${String(index+1).padStart(2,'0')}`})).slice(0,8),
 workPermits:[
  {id:'demo-permit-1',name:'Permiso de trabajo en caliente · zona de carga',url:'https://example.com/demo/permiso-trabajo-caliente'},
  {id:'demo-permit-2',name:'Permiso de trabajo en altura · revisión de cubierta',url:'https://example.com/demo/permiso-trabajo-altura'},
  {id:'demo-permit-3',name:'Checklist de bloqueo y consignación (LOTO)',url:'https://example.com/demo/checklist-loto'},
  {id:'demo-permit-4',name:'Checklist de entrada de contratas y CAE',url:'https://example.com/demo/checklist-cae'},
  {id:'demo-permit-5',name:'Permiso de acceso a espacio confinado',url:'https://example.com/demo/espacio-confinado'}
 ],
 procedures:[
  {id:'demo-procedure-1',number:'DEMO-001',name:'Procedimiento de recepción de visitas',version:'1.0',author:'Equipo Demo',status:'Vigente',notes:'Contenido ficticio para la demostración.',url:'https://example.com/demo/procedimiento-visitas'},
  {id:'demo-procedure-2',number:'DEMO-002',name:'Instrucción de apertura del almacén',version:'1.1',author:'Equipo Demo',status:'En revisión',notes:'Pendiente de validar con el responsable.',url:'https://example.com/demo/procedimiento-apertura'},
  {id:'demo-procedure-3',number:'DEMO-003',name:'Actuación ante derrame accidental',version:'1.0',author:'Equipo Demo',status:'Vigente',notes:'Ejemplo de procedimiento operativo.',url:'https://example.com/demo/procedimiento-derrames'},
  {id:'demo-procedure-4',number:'DEMO-004',name:'Coordinación de contratas',version:'0.9',author:'Equipo Demo',status:'Pendiente',notes:'Borrador ficticio para enseñar el flujo.',url:'https://example.com/demo/procedimiento-contratas'}
 ],
 lists:{category:['Operaciones','Mantenimiento','Mejora','Seguridad / cumplimiento','Medio ambiente'],owner:['Responsable del centro','Mantenimiento','Equipo del centro','Proveedor Demo'],provider:['Proveedor Demo','Servicios Técnicos Demo','Suministros Demo'],person:['Cliente Demo Norte','Equipo del centro','Lucía Ejemplo']},
 providerContacts:{'Proveedor Demo':[{id:'demo-contact-1',name:'Ana Ficticia',role:'Coordinación de servicios',phone:'600 000 001',email:'ana.demo@example.com'}],'Servicios Técnicos Demo':[{id:'demo-contact-2',name:'Carlos Ejemplo',role:'Técnico de referencia',phone:'600 000 002',email:'carlos.demo@example.com'}]},
 providerDirectory:[{name:'Proveedor Demo',supplierNumber:'SUP-001',description:'Proveedor ficticio para la demostración.'},{name:'Servicios Técnicos Demo',supplierNumber:'SUP-002',description:'Mantenimiento y revisiones de ejemplo.'},{name:'Suministros Demo',supplierNumber:'SUP-003',description:'Material y consumibles ficticios.'}],accessLogs:[]
};
function loadDemoData(){
 document.body.dataset.demo='true';
 document.body.dataset.sync='ok';
 document.body.classList.remove('auth-locked');
 $('firebase-auth-fallback')?.remove();
 const value=structuredClone(DEMO_DOCUMENT);appRevision='demo';appDocument=value;firebaseUser={email:'demo@example.com'};
 centerRows.splice(0,centerRows.length,...value.center);pendingRows.splice(0,pendingRows.length,...value.pending);clientRows.splice(0,clientRows.length,...value.clients);caseRows.splice(0,caseRows.length,...value.cases);applicationRows.splice(0,applicationRows.length,...value.applications);improvementRows.splice(0,improvementRows.length,...value.improvements);templateRows.splice(0,templateRows.length,...value.templates);workPermitRows.splice(0,workPermitRows.length,...(value.workPermits||[]));procedureRows.splice(0,procedureRows.length,...value.procedures);remoteKurroLists=structuredClone(value.lists);providerContactsByName={};providerDirectory=structuredClone(value.providerDirectory);directoryRows.splice(0,directoryRows.length);
 if($('sync-label'))$('sync-label').textContent='Vista de presentación · datos ficticios';
 if($('top-sync-time'))$('top-sync-time').textContent='Sin conexión a Firebase';
 if($('sync-time'))$('sync-time').textContent='Sin conexión a Firebase';
 renderCenter();renderPending();renderClients();
 try{refreshKurroPeopleOptions();refreshClientOptions();refreshKURROMetrics();renderCases();renderApplications();renderTemplates();renderWorkPermits();renderProcedures();renderTraining();renderProviders();renderImprovements();renderEconomicAnalysis();renderAccessLogs()}catch(error){console.warn('La demo se ha cargado con una vista parcial',error)}
 document.querySelectorAll('[data-new-center],[data-new-pending],[data-new-client],[data-new-case],[data-new-application],[data-new-improvement],[data-new-provider],[data-new-template],[data-new-work-permit],[data-new-procedure]').forEach(node=>node.remove());
 const account=$('firebase-auth-open');if(account)account.remove();
 const badge=document.createElement('span');badge.className='demo-badge';badge.textContent='Vista de presentación · datos ficticios';document.querySelector('.top-actions')?.prepend(badge);
}

const $ = id => document.getElementById(id);
if($('center-search'))$('center-search').placeholder='Buscar actividad, categoría, responsable, proveedor o comentarios';
const centerProcessOption=$('edit-status')?.querySelector('option[value="process"]');
if(centerProcessOption)centerProcessOption.textContent='En curso';
const retiredCenterCategories=['Almacén','Descripción puesto de trabajo','Emergencias/MAUs','Evaluación de Riesgos y Prevención','Legal / Licencias','Otros','Porton abatible','PRL / Evaluación de Riesgos'];
const MONTH_NAMES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function sentenceCaseIfAllCaps(value){const raw=String(value||'').trim().replace(/\s+/g,' ');if(!raw||!/[\p{L}]/u.test(raw)||raw!==raw.toLocaleUpperCase('es'))return raw;let text=raw.toLocaleLowerCase('es').replace(/(^|[.!?]\s+)([\p{L}])/gu,(_,before,letter)=>before+letter.toLocaleUpperCase('es'));const terms={'maus':'MAUs','ehs':'EHS','prl':'PRL','pci':'PCI','bie':'BIE','apq':'APQ','atex':'ATEX','cva':'CVA','cae':'CAE','cie':'CIE','reic':'REIC','rite':'RITE','apca':'APCA','cra':'CRA','epi':'EPI','sva':'SVA','qms':'QMS','hr':'HR','sc':'SC','linde':'Linde','iss':'ISS','jamae':'Jamae','antonio':'Antonio','aroa':'Aroa','miguel':'Miguel','federico':'Federico','carla':'Carla','sonia':'Sonia','james':'James','javier':'Javier','propervall':'Propervall','vitaly':'Vitaly','riscat':'Riscat','cyrasa':'Cyrasa','anticymex':'Anticymex','eurocontrol':'Eurocontrol','apave':'Apave'};const pattern=new RegExp(`(^|[^\\p{L}\\p{N}])(${Object.keys(terms).join('|')})(?=$|[^\\p{L}\\p{N}])`,'giu');return text.replace(pattern,(_,before,term)=>before+terms[term.toLocaleLowerCase('es')])}
function canonicalCategory(value){const normalized=sentenceCaseIfAllCaps(value),key=normalized.replace(/\s+/g,' ').toLocaleLowerCase('es');if(key==='documentación legal'||key==='documentacion legal'||key==='legal y licencias')return'Legal y licencias';return key==='linea provisional hasta que se haga'||key==='línea provisional hasta que se haga'?'Línea provisional hasta que se haga':normalized}
function canonicalOwner(value){const raw=String(value||'').trim().replace(/\s+/g,' ');if(!raw)return'';const key=raw.toLocaleLowerCase('es').replace(/\s*\/\s*/g,'/').replace(/\s*\(\s*/g,' (').replace(/\s*\)/g,')');const known={'responsable centro':'Responsable del centro','responsable del centro':'Responsable del centro','administracion/responsable centro':'Administración / Responsable del centro','administración/responsable centro':'Administración / Responsable del centro','administracion/responsable del centro':'Administración / Responsable del centro','administración/responsable del centro':'Administración / Responsable del centro','sc':'SC','ehs':'EHS','sc/ehs':'SC / EHS','sc/cva':'SC / CVA','sc/calidad':'SC / Calidad','sc/hr':'SC / HR','sc/direccion':'SC / Dirección','sc/ehs/ingenieria':'SC / EHS / Ingeniería','todo el personal':'Todo el personal','equipo de emergencia':'Equipo de emergencia','operador carretilla':'Operador carretilla','sc / ingeniería, antonio espejo está trabajando en ello':'SC / Ingeniería, Antonio Espejo está trabajando en ello'};if(known[key])return known[key];const spaced=raw.replace(/\s*\/\s*/g,' / ').replace(/\s*\(\s*/g,' (').replace(/\s*\)/g,')');return spaced.replace(/\bsc\b/gi,'SC').replace(/\behs\b/gi,'EHS').replace(/\bcva\b/gi,'CVA').replace(/\bhr\b/gi,'HR').replace(/\bdireccion\b/gi,'Dirección').replace(/\bingenieria\b/gi,'Ingeniería')}
function displayDate(value){const raw=String(value||'').trim().replace(/\s+VENCIDA$/i,'');if(!raw)return '';let m=raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return`${m[1].padStart(2,'0')}/${m[2].padStart(2,'0')}/${m[3]}`;m=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(m)return`${m[3].padStart(2,'0')}/${m[2].padStart(2,'0')}/${m[1]}`;m=raw.match(/^(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-záéíóú]*[-\s\/]?(\d{2}|\d{4})$/i);if(m){const month=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'].indexOf(m[1].slice(0,3).toLowerCase())+1;const year=m[2].length===2?'20'+m[2]:m[2];return`${MONTH_NAMES[month-1]} ${year}`}return raw}
document.body.classList.add('auth-locked');
function unlockPrivateApp(){document.body.classList.remove('auth-locked');if(window.TABLET_MODE)requestAnimationFrame(()=>document.querySelector('[data-view="presence"]')?.click())}
function metric(label,value,note,alert=false){return `<div class="metric ${alert?'alert':''}"><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div class="metric-note">${note}</div></div>`}
function statusTag(s){const label=s==='done'?'REALIZADO':s==='process'?'EN CURSO':'PENDIENTE';return `<span class="status ${s==='done'?'done':s==='process'?'process':'open'}">${label}</span>`}
function addMonths(date, months){const d=new Date(date+'T12:00:00');const day=d.getDate();d.setMonth(d.getMonth()+months);if(d.getDate()!==day)d.setDate(0);return d}
function nextDate(date,frequency){const d=new Date(date+'T12:00:00');const f=(frequency||'').toLowerCase();if(f.includes('seman'))d.setDate(d.getDate()+7);else if(f.includes('bimes'))return addMonths(date,2);else if(f.includes('trimes'))return addMonths(date,3);else if(f.includes('semes'))return addMonths(date,6);else if(f.includes('mens'))return addMonths(date,1);else if(f.includes('quinquen'))return addMonths(date,60);else if(f.includes('trien'))return addMonths(date,36);else if(f.includes('5 años'))return addMonths(date,60);else if(f.includes('3 años'))return addMonths(date,36);else if(f.includes('año')||f.includes('anual'))return addMonths(date,12);else return null;return d}
function formatDate(d){return d?`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`:''}
function normalizeSheetDate(value){const s=String(value||'').trim();let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return`${m[1].padStart(2,'0')}/${m[2].padStart(2,'0')}/${m[3]}`;m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);return m?`${m[3].padStart(2,'0')}/${m[2].padStart(2,'0')}/${m[1]}`:s}
function reviewDate(value){const p=String(value||'').split('/');return p.length===3?new Date(Number(p[2]),Number(p[1])-1,Number(p[0])):null}
function startOfToday(){const today=new Date();today.setHours(0,0,0,0);return today}
function isOverdue(r){const due=reviewDate(r.next);return !!due&&due<=startOfToday()}
function dueTone(r){const due=reviewDate(r.next);if(!due)return r.status==='done'?'row-ok':'';const days=Math.round((due-startOfToday())/86400000);return days<=0?'row-overdue':days<=30?'row-soon':'row-ok'}
function effectiveStatus(r){return isOverdue(r)?'open':r.status}
function sortValue(r,key){if(key==='category')return r.category;if(key==='last')return r.last?new Date(r.last.split('/').reverse().join('-')):new Date(0);if(key==='next')return r.next?new Date(r.next.split('/').reverse().join('-')):new Date(8640000000000000);if(key==='frequency')return r.frequency||'zzzz';if(key==='status')return r.status;return r.activity}
setTimeout(()=>renderPending(),0);

// Opciones ampliables para que los nuevos responsables y contactos sigan disponibles.
function savedKurroLists(){return structuredClone(remoteKurroLists)}
let remoteKurroLists={};
let providerContactsByName={};
let providerDirectory=[];
const INTERNAL_CONTACTS_KEY="Interno";
const PRESENCE_INTERNAL_COMPANIES = ['S.E. DE CARBUROS METALICOS S.A.', 'CARLOS RAMOS VALLINA', 'CARBUROS VIA AUGUSTA LOGISTICS, S.L.', 'TRANSPORTES ALCALA'];
function presenceCompanyKey(value) {
 return String(value || '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
}
function presenceInternalCompany(value) {
 return PRESENCE_INTERNAL_COMPANIES.find(company => presenceCompanyKey(company) === presenceCompanyKey(value));
}

let providerContactEditingId="";
let providerModalContactEditingId="";
let providerEditorReturnSelectId="";
function mergedKurroLists(){const local={};const merged={};Object.keys({...local,...remoteKurroLists}).forEach(k=>{merged[k]=[...new Set([...(remoteKurroLists[k]||[]),...(local[k]||[])].map(v=>String(v||'').trim()).filter(Boolean))]});return merged}
function saveKurroLists(lists){remoteKurroLists=structuredClone(lists)}
function canonicalProvider(value){const raw=String(value||'').trim().replace(/\s+/g,' ');if(!raw)return'';const key=raw.toLocaleLowerCase('es');const known={'propervall':'PROPERVALL SL','propervall sl':'PROPERVALL SL','anticymex':'ANTICIMEX 3D SANIDAD AMBIENTAL SA','anticimex 3d sanidad ambiental sa':'ANTICIMEX 3D SANIDAD AMBIENTAL SA','apave':'APAVE INSPECTION SPAIN SA (EUROCONTROL)','apave inspection spain sa':'APAVE INSPECTION SPAIN SA (EUROCONTROL)','apave inspection spain sa (antes eurocontrol)':'APAVE INSPECTION SPAIN SA (EUROCONTROL)','apave inspection spain sa / eurocontrol':'APAVE INSPECTION SPAIN SA (EUROCONTROL)','eurocontrol sa':'APAVE INSPECTION SPAIN SA (EUROCONTROL)','eurocontrol sa, grupo apave':'APAVE INSPECTION SPAIN SA (EUROCONTROL)','cyrasa':'CYRASA SEGURIDAD SL','cyrasa seguridad sl':'CYRASA SEGURIDAD SL','iss facility':'ISS FACILITY SERVICES SA','iss facility services sa':'ISS FACILITY SERVICES SA','linde':'LINDE MATERIAL HANDLING IBERICA, SA','linde material handling iberica, sa':'LINDE MATERIAL HANDLING IBERICA, SA','linde material handling ibérica, sa':'LINDE MATERIAL HANDLING IBERICA, SA','movistar prosegur alarmas s l':'MOVISTAR PROSEGUR ALARMAS SL','movistar prosegur alarmas sl':'MOVISTAR PROSEGUR ALARMAS SL','riscat':'RISC i SEGURETAT RISCAT, S.L.','risc i seguretat riscat, s.l.':'RISC i SEGURETAT RISCAT, S.L.','vitaly':'VITALIS VIDA EN EL TRABAJO, S.L.','vitalis vida en el trabajo, s.l.':'VITALIS VIDA EN EL TRABAJO, S.L.','ayto. de fuenlabrada':'AYUNTAMIENTO DE FUENLABRADA','ayto de fuenlabrada':'AYUNTAMIENTO DE FUENLABRADA'};return (known[key]||raw).toLocaleUpperCase('es').replace(/\bS\s+L\s+U\b/g,'SLU').replace(/\bS\s+L\b/g,'SL').replace(/\bS\.L\.U?\b/g,'SLU').replace(/\bS\.L\.?\b/g,'SL').replace(/\b(SL|SA|SLU)\.(?=\s|$)/g,'$1')}
const PROVIDER_DESCRIPTIONS={'ANTICIMEX 3D SANIDAD AMBIENTAL SA':'Control de plagas y tratamientos de sanidad ambiental.','APAVE INSPECTION SPAIN SA (EUROCONTROL)':'Inspecciones reglamentarias y seguridad industrial: portón, APQ y equipos.','AYUNTAMIENTO DE FUENLABRADA':'Licencias, trámites y tasas municipales.','BECHTLE S L U':'Equipamiento y material informático.','BRICOLAJES MARQUINA S L':'Suministros y reparaciones de mantenimiento.','CVA':'Formación y coordinación de operaciones CVA.','CYRASA SEGURIDAD SL':'Revisiones y mantenimiento de PCI, extintores, BIE y sistemas contra incendios.','DIAGONAL INTERNATIONAL MOVING, S.L MUDANZAS DIAGONAL':'Mudanzas y traslados.','DOMENECH PAPER SL':'Suministro de papel y consumibles.','E COORDINA GESTION DOCUMENTAL S L':'Coordinación de actividades empresariales (CAE).','ESPAIS DE SALUT ROVIRA S L':'Servicios de salud laboral y prevención.','ESTRUCTURAS METALICAS SERRANO E HIJOS SL':'Fabricación e instalación de estructuras, plataformas y protecciones metálicas.','EUROCONTROL SA':'Inspecciones reglamentarias y seguridad industrial.','FIC SUMINISTROS, ALQUILERES Y SERVI TÉCNICOS PARA LA INDUSTRIA, S.L.':'Suministros, alquileres y servicio técnico industrial.','GRUPO SOLUCION 10 MADRID SL':'Servicio puntual del centro; pendiente de concretar.','IPAT IBERICA S L':'Servicio técnico y actuaciones de seguridad; pendiente de concretar.','ISS FACILITY SERVICES SA':'Limpieza de oficinas, baños, nave y cristales.','KALAMAZOO PRODUCTOS DE OFICINA SL':'Material de oficina y consumibles.','LINDE MATERIAL HANDLING IBERICA, SA':'Mantenimiento y asistencia de la carretilla elevadora LINDE E25.','MANTENIMIENTOS IND. DE LA SAGRA SLL':'Mantenimiento industrial y reparaciones.','MOVISTAR PROSEGUR ALARMAS SL':'Vigilancia, alarmas y seguridad del centro.','NOVODINAMICA SLU':'Equipamiento y material del centro.','ORION PREVENCION SL':'Formación y servicios de prevención.','PROPERVALL SL':'Mantenimiento de instalaciones, portones y medios de elevación.','PUERTAS AUTOMATICAS PORTIS SL':'Reparación y mantenimiento de puertas automáticas.','RISC i SEGURETAT RISCAT, S.L.':'MAUs, ATEX y documentación de seguridad.','SOCIEDAD ELECTRODOS Y FUNDENTES SLU':'Arrendamiento del Sales Center.','VITALIS VIDA EN EL TRABAJO, S.L.':'Vigilancia de la salud, formación e informes preventivos.','VIVA AQUA SERVICE SPAIN SA':'Suministro de agua.','WATERFIRE SL':'Equipos de protección individual (EPI).'};
function providerDescription(name){const key=canonicalProvider(name);return PROVIDER_DESCRIPTIONS[key]||Object.entries(PROVIDER_DESCRIPTIONS).find(([label])=>canonicalProvider(label)===key)?.[1]||''}

// El catálogo de Proveedores es la referencia común. Al cargar datos se agrupan
// las variantes históricas y se conservan los contactos asociados a cada una.
function normalizeProviderData(){
 const normalizeRows=rows=>rows.map(row=>{const provider=canonicalProvider(row.provider);return provider&&provider!==row.provider?{...row,provider}:row});
 const nextCenter=normalizeRows(centerRows),nextImprovements=normalizeRows(improvementRows);
 const nextLists=structuredClone(remoteKurroLists||{});
 const names=[...(nextLists.provider||[]),...nextCenter.map(row=>row.provider),...nextImprovements.map(row=>row.provider),...(providerDirectory||[]).map(row=>row.name)].map(canonicalProvider).filter(Boolean);
 nextLists.provider=[...new Map(names.map(name=>[name.toLocaleLowerCase('es'),name])).values()].sort((a,b)=>a.localeCompare(b,'es'));
 const nextDirectory=[];const directoryMap=new Map();
 const addDirectory=(row={})=>{const name=canonicalProvider(row.name||row.provider);if(!name)return;const key=name.toLocaleLowerCase('es');const current=directoryMap.get(key)||{name};const merged={...current,...row,name};if(!merged.supplierNumber){const source=nextImprovements.find(item=>canonicalProvider(item.provider)===name&&item.supplierNumber);if(source)merged.supplierNumber=String(source.supplierNumber).trim()}if(!merged.description)merged.description=providerDescription(name);directoryMap.set(key,merged)};
 nextLists.provider.forEach(name=>addDirectory({name}));(providerDirectory||[]).forEach(addDirectory);nextDirectory.push(...directoryMap.values());
 const nextContacts={};const contactSeen={};Object.entries(providerContactsByName||{}).forEach(([raw,contacts])=>{const group=raw===INTERNAL_CONTACTS_KEY?INTERNAL_CONTACTS_KEY:canonicalProvider(raw);if(!group)return;nextContacts[group] ||= [];contactSeen[group] ||= new Set();(Array.isArray(contacts)?contacts:[]).forEach(contact=>{const key=[contact.id,contact.name,contact.phone,contact.email].map(value=>String(value||'').toLocaleLowerCase('es')).join('|');if(!contactSeen[group].has(key)){nextContacts[group].push(contact);contactSeen[group].add(key)}})});
 // Las instrucciones concretas de una persona deben quedar en su contacto,
 // no mezcladas con la actividad general del proveedor.
 const anticimexKey=canonicalProvider('ANTICIMEX 3D SANIDAD AMBIENTAL SA');
 const anticimexRow=nextDirectory.find(row=>canonicalProvider(row.name)===anticimexKey);
 const accessNote='Suele solicitar el acceso por email antes de que vengan.';
 if(anticimexRow?.description&&anticimexRow.description.includes(accessNote)){
   anticimexRow.description=anticimexRow.description.replace(accessNote,'').replace(/\s{2,}/g,' ').trim();
   const juan=(nextContacts[anticimexKey]||[]).find(contact=>String(contact.name||'').toLocaleLowerCase('es').includes('juan diaz'));
   if(juan&&!String(juan.role||'').includes(accessNote))juan.role=[juan.role,accessNote].filter(Boolean).join(' ').trim();
 }
 const changed=JSON.stringify(nextCenter)!==JSON.stringify(centerRows)||JSON.stringify(nextImprovements)!==JSON.stringify(improvementRows)||JSON.stringify(nextLists)!==JSON.stringify(remoteKurroLists)||JSON.stringify(nextDirectory)!==JSON.stringify(providerDirectory)||JSON.stringify(nextContacts)!==JSON.stringify(providerContactsByName);
 return {changed,center:nextCenter,improvements:nextImprovements,lists:nextLists,directory:nextDirectory,contacts:nextContacts};
}

function kurroOptions(kind){const lists=mergedKurroLists(),source=kind==='category'?centerRows.map(r=>r.category):kind==='owner'?centerRows.map(r=>r.owner):kind==='provider'?providerDirectoryRows().map(row=>row.name):pendingRows.map(r=>r.person);const values=[...(kind==='provider'?[]:(lists[kind]||[])),...source].map(v=>kind==='provider'?canonicalProvider(v):kind==='owner'?canonicalOwner(v):kind==='category'?canonicalCategory(v):String(v||'').trim()).filter(v=>kind!=='category'||!retiredCenterCategories.includes(v)).filter(Boolean);return [...new Map(values.map(v=>[kind==='provider'||kind==='owner'?v.toLocaleLowerCase('es'):v,v])).values()].sort((a,b)=>a.localeCompare(b,'es'))}
function fillKurroSelect(id,values,current=''){const select=$(id);if(!select)return;const value=id==='edit-provider'?canonicalProvider(current||select.value):current||select.value;const prefix=id==='edit-category'?'<option value="">Sin categoría</option>':id==='edit-owner'?'<option value="">Sin asignar</option>':id==='edit-provider'?'<option value="Ninguno">Ninguno</option>':'';select.innerHTML=prefix+values.filter(v=>v!=='Ninguno').map(v=>`<option value="${String(v).replaceAll('&','&amp;').replaceAll('"','&quot;')}">${String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}</option>`).join('');if(value)select.value=value;else if(id==='edit-provider')select.value='Ninguno'}
function refreshKurroPeopleOptions(){fillKurroSelect('edit-category',kurroOptions('category'));fillKurroSelect('edit-owner',kurroOptions('owner'));fillKurroSelect('pending-edit-person',kurroOptions('person'));fillKurroSelect('edit-provider',kurroOptions('provider'))}
async function addKurroOption(kind,selectId,label){const name=prompt(label);if(!name)return;const clean=kind==='provider'?canonicalProvider(name):kind==='owner'?canonicalOwner(name):kind==='category'?canonicalCategory(name):name.trim();if(!clean)return;const values=[...(remoteKurroLists[kind]||[])].map(value=>kind==='provider'?canonicalProvider(value):kind==='owner'?canonicalOwner(value):kind==='category'?canonicalCategory(value):String(value||'').trim());const existing=values.find(value=>value.toLocaleLowerCase('es')===clean.toLocaleLowerCase('es'));if(existing){refreshKurroPeopleOptions();if($(selectId))$(selectId).value=existing;showSyncToast(`${existing} ya estaba en la lista`);return}if(!firebaseUser||!appRevision){showSyncToast('Actualiza los datos de Firebase antes de añadirlo');return}const payload=structuredClone(appDocument);payload.lists=structuredClone(remoteKurroLists||{});payload.lists[kind]=[...values,clean];payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);if($(selectId))$(selectId).value=clean;showSyncToast(`${clean} añadido y guardado`)}catch(error){showSyncToast(error.message==='CONFLICT'?'Los datos han cambiado. Pulsa Actualizar y vuelve a intentarlo.':'No se ha podido guardar la opción')}}
document.querySelector('#add-category')?.addEventListener('click',()=>addKurroOption('category','edit-category','Escribe la nueva categoría'));
document.querySelector('#add-owner')?.addEventListener('click',()=>addKurroOption('owner','edit-owner','Escribe el nuevo responsable'));
document.querySelector('#add-provider')?.addEventListener('click',()=>openProviderEditor('', 'edit-provider'));
function selectedContactGroup(){if($('edit-type')?.value!=='EXTERNO')return INTERNAL_CONTACTS_KEY;const provider=canonicalProvider($('edit-provider')?.value);return provider&&provider!=='Ninguno'?provider:''}
function selectedProviderContacts(){const group=selectedContactGroup();if(!group)return[];return group===INTERNAL_CONTACTS_KEY?(providerContactsByName[group]||[]):purchaseProviderContacts(group)}
function moveEmbeddedPeopleToContacts(rows,contactLists){const contacts=structuredClone(contactLists||{}),internal=[...(contacts[INTERNAL_CONTACTS_KEY]||[])],rules=[{name:'Carla Macedo',owner:/^SC\s*\/\s*EHS\s*\(Carla Macedo\)$/i,team:'SC / EHS'},{name:'Pavla Guznarova',owner:/^SC\s*\(Pavla Guznarova\)$/i,team:'SC'},{name:'James Wolf',owner:/^SC\s*\/\s*EHS\s*\(James Wolf\)$/i,team:'SC / EHS'},{name:'Antonio Espejo',owner:/^SC\s*\/\s*Ingeniería\s*,\s*Antonio Espejo está trabajando en ello\.?$/i,team:'SC / Ingeniería',comment:'Antonio Espejo está trabajando en ello.'}];let changed=false;const center=rows.map(row=>{const rule=rules.find(item=>item.owner.test(String(row.owner||'').trim()));if(!rule)return row;const id='internal-'+rule.name.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(!internal.some(contact=>contact.id===id))internal.push({id,name:rule.name,phone:'',email:''});const next={...row,owner:rule.team,providerContactId:id};if(rule.comment&&!String(next.action||'').toLocaleLowerCase('es').includes(rule.comment.toLocaleLowerCase('es')))next.action=[next.action,rule.comment].filter(Boolean).join(' ');changed=true;return next});if(changed)contacts[INTERNAL_CONTACTS_KEY]=internal;return{center,contacts}}
function refreshProviderContacts(selectedId=''){const select=$('edit-provider-contact');if(!select)return;const contacts=selectedProviderContacts();select.innerHTML='<option value="">Sin contacto seleccionado</option>'+contacts.map(c=>`<option value="${htmlEscape(c.id)}" data-contact-meta="${htmlEscape([c.role,c.phone,c.email].filter(Boolean).join(' · '))}">${htmlEscape(c.name)}</option>`).join('');if(selectedId&&contacts.some(c=>c.id===selectedId))select.value=selectedId;renderProviderContactDetails()}
function renderProviderContactDetails(){const details=$('provider-contact-details'),contact=selectedProviderContacts().find(c=>c.id===$('edit-provider-contact')?.value);if(!details)return;details.innerHTML=contact?[contact.role?`<span class="provider-contact-role">${htmlEscape(contact.role)}</span>`:'',contact.phone?`<a href="tel:${htmlEscape(contact.phone)}">${htmlEscape(contact.phone)}</a>`:'',contact.email?contactEmailLinks(contact.email,'provider-contact-link',`Enviar correo a ${htmlEscape(contact.name||'Contacto')}`):''].filter(Boolean).join('<span>·</span>'):'<span class="provider-contact-empty">Elige un contacto o añade uno.</span>'}
function toggleProviderContactForm(show,contactId=''){const form=$('provider-contact-new');providerContactEditingId=show?contactId:'';if(form)form.hidden=!show;const contact=show?selectedProviderContacts().find(c=>c.id===contactId):null;$('provider-contact-name').value=contact?.name||'';$('provider-contact-role').value=contact?.role||'';$('provider-contact-phone').value=contact?.phone||'';$('provider-contact-email').value=contact?.email||'';$('save-provider-contact').textContent=contact?'Guardar cambios':'Guardar contacto';if(show)$('provider-contact-name')?.focus()}
document.querySelector('#add-provider-contact')?.addEventListener('click',()=>toggleProviderContactForm(true));
document.querySelector('#edit-provider-contact-button')?.addEventListener('click',()=>{const id=$('edit-provider-contact')?.value;if(id)toggleProviderContactForm(true,id)});
document.querySelector('#cancel-provider-contact')?.addEventListener('click',()=>toggleProviderContactForm(false));
document.querySelector('#edit-provider-contact')?.addEventListener('change',renderProviderContactDetails);
document.querySelector('#save-provider-contact')?.addEventListener('click',saveProviderContact);
async function saveProviderContact(){const group=selectedContactGroup(),name=$('provider-contact-name')?.value.trim(),role=$('provider-contact-role')?.value.trim()||'',phone=$('provider-contact-phone')?.value.trim()||'',email=$('provider-contact-email')?.value.trim()||'',editingId=providerContactEditingId;if(!group){editorMessage($('center-editor'),'Elige primero un proveedor externo.');return}if(!name){editorMessage($('center-editor'),'Escribe el nombre del contacto.');return}if(!firebaseUser||!appRevision){editorMessage($('center-editor'),'Actualiza los datos de Firebase antes de guardar.');return}const contacts=selectedProviderContacts(),key=name.toLocaleLowerCase('es')+'|'+phone.toLocaleLowerCase('es')+'|'+email.toLocaleLowerCase('es'),existing=contacts.find(c=>c.id!==editingId&&(c.name.toLocaleLowerCase('es')+'|'+(c.phone||'').toLocaleLowerCase('es')+'|'+(c.email||'').toLocaleLowerCase('es'))===key);if(existing){refreshProviderContacts(existing.id);toggleProviderContactForm(false);editorMessage($('center-editor'),group===INTERNAL_CONTACTS_KEY?'Ese contacto ya está en la lista de contactos internos.':'Ese contacto ya está en la lista de este proveedor.');return}const original=contacts.find(c=>c.id===editingId),contact=editingId&&original?{...original,name,role,phone,email}:{id:crypto.randomUUID(),name,role,phone,email};const payload=structuredClone(appDocument);payload.providerContacts=structuredClone(providerContactsByName);payload.providerContacts[group]=editingId?contacts.map(c=>c.id===editingId?contact:c):[...contacts,contact];payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);providerContactEditingId='';refreshProviderContacts(contact.id);toggleProviderContactForm(false);$('center-editor').dataset.dirty='true';editorMessage($('center-editor'),(editingId?'Contacto actualizado':'Contacto guardado')+(group===INTERNAL_CONTACTS_KEY?' en contactos internos. Guarda la actividad para asociarlo.':' para '+group+'. Guarda la actividad para asociarlo.'))}catch(error){editorMessage($('center-editor'),error.message==='CONFLICT'?'Los datos han cambiado. Pulsa Actualizar y vuelve a intentarlo.':'No se ha podido guardar el contacto. Comprueba la conexión y vuelve a intentarlo.')}}
document.querySelector('#add-pending-person')?.addEventListener('click',()=>addKurroOption('person','pending-edit-person','Escribe la nueva persona o empresa'));
if(!window.TABLET_MODE){renderCenter();renderPending()}

// La próxima revisión se calcula por defecto, pero admite una fecha manual.
$('edit-next')?.addEventListener('input',()=>{$('edit-next').dataset.manual='true'});
const saveButton=$('save-center-editor');if(saveButton){const replacement=saveButton.cloneNode(true);saveButton.replaceWith(replacement);replacement.addEventListener('click',()=>saveCenterEditorFlexible())}
function setCenterStatus(state){$('center-status').value=state;window.centerQuickFilter=null;renderCenter();if(typeof saveViewFilters==='function')saveViewFilters('center')}
function setCenterDateFilter(kind){window.centerQuickFilter=kind==='all'?null:kind;renderCenter();if(typeof saveViewFilters==='function')saveViewFilters('center')}

let pendingEditorIndex=-1;
function pendingDateForEditor(value){const p=String(value||'').split('/');return p.length===3?`${p[2]}-${p[1].padStart(2,'0')}-${p[0].padStart(2,'0')}`:''}
function pendingDateFromEditor(value){const s=String(value||'').trim();if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s))return normalizeSheetDate(s);const p=s.split('-');return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:''}
function localizeVisibleDateInputs(){document.querySelectorAll('input.pending-date[type="date"]').forEach(input=>{if(!input.value)return;const parts=input.value.split('-');if(parts.length!==3)return;input.type='text';input.value=`${parts[2]}/${parts[1]}/${parts[0]}`;input.placeholder='dd/mm/aaaa';input.inputMode='numeric';input.dataset.localized='true'})}
if(typeof MutationObserver!=='undefined'){new MutationObserver(localizeVisibleDateInputs).observe(document.body,{childList:true,subtree:true})}
function openPendingEditor(index=-1){$('delete-pending-editor').hidden=index<0;refreshKurroPeopleOptions();editorMessage($('pending-editor'),'');pendingEditorIndex=index;$('pending-edit-text').value=index<0?'':pendingRows[index].text||'';$('pending-edit-person').value=index<0?(window.person!=='all'?window.person:kurroOptions('person')[0]||''):pendingRows[index].person;$('pending-edit-priority').value=index<0?'NORMAL':pendingRows[index].priority||'NORMAL';$('pending-edit-status').value=index<0?'PENDIENTE':pendingRows[index].status||'PENDIENTE';$('pending-edit-date').value=index<0?'':pendingDateForEditor(pendingRows[index].date);$('pending-edit-updated').value=index<0?pendingDateForEditor(formatDate(new Date())):pendingDateForEditor(pendingRows[index].updated);$('pending-edit-comments').value=index<0?'':pendingRows[index].comments||'';$('pending-editor-title').textContent=index<0?'Nuevo seguimiento':'Editar seguimiento';$('pending-editor').classList.add('open');$('pending-editor').setAttribute('aria-hidden','false')}
function closePendingEditor(){if(!allowEditorClose('pending-editor'))return;$('pending-editor').classList.remove('open');$('pending-editor').setAttribute('aria-hidden','true');pendingEditorIndex=-1}
function updateEditorNextPreview(){const date=$('edit-last')?.value,frequency=$('edit-frequency')?.value==='custom'?$('edit-frequency-custom')?.value:$('edit-frequency')?.value;const next=date&&frequency?nextDate(date,frequency):null;if($('edit-next'))$('edit-next').value=next?dateForEditor(formatDate(next)):''}
document.querySelector('[data-new-pending]')?.addEventListener('click',()=>openPendingEditor());document.querySelectorAll('[data-close-pending]').forEach(b=>b.addEventListener('click',closePendingEditor));$('save-pending-editor')?.addEventListener('click',savePendingEditor);$('edit-last')?.addEventListener('change',updateEditorNextPreview);$('edit-frequency')?.addEventListener('change',updateEditorNextPreview);$('edit-frequency-custom')?.addEventListener('input',updateEditorNextPreview);renderPending();
// Identificador conservado para los formularios de edición.
function setDataAlert(message){const alert=$('data-alert');if(!alert)return;alert.textContent=message;alert.hidden=!message}

let kurroRefreshInFlight=false;
let lastSilentKurroCheck=0;
function feedbackTone(message){const text=String(message||'').toLocaleLowerCase('es');if(/no se ha|no se pudo|no se puede|error|conflicto|sigue sin cambios|escribe |actualiza |comprueba|intenta de nuevo|caducado|no coincide/.test(text))return'error';if(/guardad|guardado|guardada|eliminad|copiad|copiado|añadid|actualizad|confirmad|completad/.test(text))return'success';return'info'}
function showSyncToast(message){const toast=$('toast');if(!toast)return;toast.textContent=message;toast.classList.remove('success','error','info','presence-alert');toast.classList.add(feedbackTone(message),'show');toast.setAttribute('role','status');clearTimeout(window.kurroToastTimer);window.kurroToastTimer=setTimeout(()=>toast.classList.remove('show'),2800)}
let presenceAlertsReady=false;
function playPresenceAlert(){try{const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;const context=new AudioContextClass();context.resume().then(()=>{const start=context.currentTime;[[660,0],[880,.16]].forEach(([frequency,offset])=>{const oscillator=context.createOscillator(),gain=context.createGain();oscillator.type='sine';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(.0001,start+offset);gain.gain.exponentialRampToValueAtTime(.12,start+offset+.02);gain.gain.exponentialRampToValueAtTime(.0001,start+offset+.14);oscillator.connect(gain);gain.connect(context.destination);oscillator.start(start+offset);oscillator.stop(start+offset+.15)});setTimeout(()=>context.close().catch(()=>{}),700)}).catch(error=>{console.info('No se pudo reproducir el aviso sonoro de presencia',error);context.close().catch(()=>{})})}catch(error){console.info('No se pudo reproducir el aviso sonoro de presencia',error)}}
function showPresenceToast(message){const toast=$('toast');if(!toast)return;clearTimeout(window.kurroToastTimer);toast.replaceChildren();const text=document.createElement('span');text.className='toast-message';text.textContent=message;const acknowledge=document.createElement('button');acknowledge.type='button';acknowledge.className='toast-acknowledge';acknowledge.textContent='OK';acknowledge.setAttribute('aria-label','Aceptar aviso de presencia');acknowledge.addEventListener('click',()=>{toast.classList.remove('show','presence-alert');toast.setAttribute('role','status')},{once:true});toast.append(text,acknowledge);toast.classList.remove('success','error','info');toast.classList.add('info','presence-alert','show');toast.setAttribute('role','alert')}
function announcePresenceChanges(previous=[], current=[]){if(!presenceAlertsReady){presenceAlertsReady=true;return}const identity=row=>`${row.type||''}|${String(row.name||'').toLocaleLowerCase('es')}|${String(row.company||'').toLocaleLowerCase('es')}|${row.entry||''}`;const before=new Map(previous.map(row=>[identity(row),row]));const changes=[];for(const row of current){const old=before.get(identity(row));if(!old)changes.push(`Ha entrado ${row.name||'una persona'}`);else if(!old.exit&&row.exit)changes.push(`Ha salido ${row.name||'una persona'}`)}if(!changes.length||window.TABLET_MODE)return;showPresenceToast(changes.at(-1));playPresenceAlert()}
// Mantiene abiertas las sesiones en otros equipos al día sin volver a depender de Google Sheets.
// El intervalo corto permite que un cambio guardado en Firebase aparezca normalmente en pocos segundos.
setInterval(()=>{if(document.visibilityState==='visible')refreshKURROFromFirebase(true)},60000);
setInterval(()=>{if(document.visibilityState==='visible'&&$('presence-view')?.classList.contains('active-view'))refreshKURROFromFirebase(true)},10000);
window.addEventListener('focus',()=>refreshKURROFromFirebase(true));
document.querySelector('[data-refresh]')?.addEventListener('click',async()=>{const button=document.querySelector('[data-refresh]');button?.classList.add('busy');if($('sync-label'))$('sync-label').textContent='Actualizando…';const ok=await refreshKURROFromFirebase(false);button?.classList.remove('busy')});
let centerEditorIndex=null;
const EVIDENCE_ENABLED=false;let pendingEvidenceFile=null,centerEvidenceDraft=[];
function centerEvidenceItems(row){const items=[...(Array.isArray(row?.evidences)?row.evidences:[])];if(row?.sharepointUrl)items.unshift({name:'',url:row.sharepointUrl});if(row?.evidence?.url)items.push(row.evidence);const seen=new Set();return items.filter(item=>{const url=String(item?.url||'').trim();if(!/^https:\/\//i.test(url)||seen.has(url))return false;seen.add(url);return true}).map(item=>({name:String(item.name||'').trim(),url:String(item.url).trim()}))}
function ensureSharePointField(){const grid=$('center-editor')?.querySelector('.editor-grid');if(!grid||$('center-evidence-manager'))return;const box=document.createElement('section');box.id='center-evidence-manager';box.className='editor-wide evidence-manager';box.innerHTML='<div class="evidence-manager-heading"><div><strong>Evidencias</strong><small>Los documentos seguirán alojados en SharePoint.</small></div><button type="button" class="secondary" id="add-center-evidence">+ Añadir evidencia</button></div><div id="center-evidence-rows"></div>';grid.appendChild(box);box.querySelector('#add-center-evidence').addEventListener('click',()=>{centerEvidenceDraft.push({name:'',url:''});renderCenterEvidenceEditor();$('center-editor').dataset.dirty='true'});box.querySelector('#center-evidence-rows').addEventListener('input',event=>{const input=event.target.closest('[data-evidence-field]');if(!input)return;const item=centerEvidenceDraft[Number(input.dataset.index)];if(item)item[input.dataset.evidenceField]=input.value;$('center-editor').dataset.dirty='true'});box.querySelector('#center-evidence-rows').addEventListener('click',event=>{const button=event.target.closest('[data-remove-evidence]');if(!button)return;centerEvidenceDraft.splice(Number(button.dataset.removeEvidence),1);renderCenterEvidenceEditor();$('center-editor').dataset.dirty='true'})}
function renderCenterEvidenceEditor(){const list=$('center-evidence-rows');if(!list)return;list.innerHTML=centerEvidenceDraft.map((item,index)=>`<div class="evidence-editor-row"><label>Nombre<input data-evidence-field="name" data-index="${index}" value="${htmlEscape(item.name)}" placeholder="Ej. Informe de revisión"></label><label>Enlace de SharePoint<input type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" data-evidence-field="url" data-index="${index}" value="${htmlEscape(item.url)}" placeholder="Pega aquí el enlace"><small>Si pegas otro enlace, sustituyes esta evidencia.</small></label><button type="button" class="secondary evidence-remove" data-remove-evidence="${index}" aria-label="Quitar evidencia">Quitar</button></div>`).join('')||'<p class="evidence-empty">Todavía no has añadido evidencias.</p>'}
function setCenterEvidenceDraft(row){ensureSharePointField();centerEvidenceDraft=centerEvidenceItems(row);renderCenterEvidenceEditor()}
function ensureEvidenceControls(){const grid=$('center-editor')?.querySelector('.editor-grid');if(!grid||$('edit-evidence-file'))return;const box=document.createElement('div');box.className='editor-wide evidence-box';box.innerHTML='<strong>Evidencia</strong><p id="edit-evidence-status" class="pending-editor-note">No hay ningún documento asociado.</p><div class="evidence-actions"><a id="edit-evidence-view" class="secondary" href="#" target="_blank" rel="noopener" hidden>Ver evidencia</a><label class="secondary evidence-upload">Subir o sustituir<input id="edit-evidence-file" type="file" accept=".pdf,.txt,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" hidden></label></div>';grid.appendChild(box);$('edit-evidence-file').addEventListener('change',event=>{pendingEvidenceFile=event.target.files?.[0]||null;const link=$('edit-evidence-view');if(link)link.hidden=true;if(pendingEvidenceFile)$('edit-evidence-status').textContent=`Nuevo archivo: ${pendingEvidenceFile.name}`})}
function showEvidence(evidence){ensureEvidenceControls();const status=$('edit-evidence-status'),link=$('edit-evidence-view');if(!status||!link)return;pendingEvidenceFile=null;if($('edit-evidence-file'))$('edit-evidence-file').value='';if(evidence?.url){status.textContent=`${evidence.name||'Documento'} · actualizado ${evidence.updated||''}`;link.href=evidence.url;link.hidden=false}else{status.textContent='No hay ningún documento asociado.';link.hidden=true}}
async function uploadEvidence(file,activityId){if(!file)return null;if(file.size>10*1024*1024)throw new Error('La evidencia no puede superar 10 MB.');const name=`evidence/${activityId}/${Date.now()}-${file.name.replace(/[^\w.\- áéíóúÁÉÍÓÚ]/g,'_')}`;const endpoint=`https://firebasestorage.googleapis.com/v0/b/${FIREBASE_CONFIG.storageBucket}/o?uploadType=media&name=${encodeURIComponent(name)}`;const response=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+restIdToken,'Content-Type':file.type||'application/octet-stream'},body:file});if(!response.ok)throw new Error('No se ha podido subir la evidencia.');const data=await response.json();const token=data.downloadTokens||'';return{name:file.name,path:name,url:`https://firebasestorage.googleapis.com/v0/b/${FIREBASE_CONFIG.storageBucket}/o/${encodeURIComponent(name)}?alt=media${token?'&token='+encodeURIComponent(token):''}`,updated:formatDate(new Date())}}
async function deleteEvidence(evidence){if(!evidence?.path)return;const endpoint=`https://firebasestorage.googleapis.com/v0/b/${FIREBASE_CONFIG.storageBucket}/o/${encodeURIComponent(evidence.path)}`;await fetch(endpoint,{method:'DELETE',headers:{Authorization:'Bearer '+restIdToken}})}
async function ensureEvidenceTestLine(){
 if(!firebaseUser||!appRevision||centerRows.some(row=>row.id==='test-evidence-line'))return;
 try{const file=new Blob(['Evidencia de prueba de Aroa Gestión. Puedes sustituir este archivo o eliminar la actividad cuando termines.'],{type:'text/plain'});const evidence=await uploadEvidence(file,'test-evidence-line');evidence.name='evidencia-prueba.txt';const payload=structuredClone(appDocument);payload.center=[...centerRows,{id:'test-evidence-line',activity:'PRUEBA EVIDENCIA',category:'Prueba',frequency:'Sin periodicidad',last:'',next:'',owner:'',status:'open',action:'Eliminar esta actividad cuando termines la comprobación.',evidence}];payload.lists=mergedKurroLists();payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);showSyncToast('Línea de prueba preparada')}catch(error){console.warn('No se pudo preparar la línea de prueba',error)}}
function dateForEditor(value){const p=String(value||'').split('/');return p.length===3?`${p[2]}-${p[1].padStart(2,'0')}-${p[0].padStart(2,'0')}`:''}
function dateFromEditor(value){const p=String(value||'').split('-');return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:''}
function canonicalFrequency(value){const raw=String(value||'').trim();if(!raw)return'Sin periodicidad';const normalized=sentenceCaseIfAllCaps(raw);const rules=[[/^(?:semanal|cada\s+semana)(.*)$/i,'Semanal'],[/^(?:mensual|cada\s+mes)(.*)$/i,'Mensual'],[/^(?:bimestral|cada\s+2\s+meses)(.*)$/i,'Bimestral'],[/^(?:trimestral|cada\s+3\s+meses)(.*)$/i,'Trimestral'],[/^(?:semestral|cada\s+6\s+meses)(.*)$/i,'Semestral'],[/^(?:anual|cada\s+1\s+año|1\s+año)(.*)$/i,'Anual'],[/^(?:trienal|cada\s+3\s+años?|3\s+años?)(.*)$/i,'Trienal'],[/^(?:quinquenal|cada\s+5\s+años?|5\s+años?)(.*)$/i,'Quinquenal']];for(const [pattern,label]of rules){const m=normalized.match(pattern);if(m)return`${label}${m[1]||''}`.trim()}return normalized?normalized.charAt(0).toLocaleUpperCase('es')+normalized.slice(1):'Sin periodicidad'}
function displayFrequency(value){const text=canonicalFrequency(value);return text?text.charAt(0).toLocaleUpperCase('es')+text.slice(1):text}
function frequencyChoice(value){const canonical=canonicalFrequency(value);const f=canonical.toLowerCase();if(f==='semanal')return'semanal';if(f==='mensual')return'mensual';if(f==='bimestral')return'bimestral';if(f==='trimestral')return'trimestral';if(f==='semestral')return'semestral';if(f==='anual')return'anual';if(f==='trienal')return'trienal';if(f==='quinquenal')return'quinquenal';if(f==='cuando aplique')return'Cuando aplique';if(f==='según cambios'||f==='segun cambios')return'Según cambios';if(!f||f==='sin periodicidad'||f==='no periódica')return'Sin periodicidad';return'custom'}
function openCenterEditor(index){refreshKurroPeopleOptions();editorMessage($('center-editor'),'');const r=centerRows[index];if(!r)return;centerEditorIndex=index;[['activity',r.activity],['category',r.category],['owner',r.owner],['provider',canonicalProvider(r.provider)],['action',r.action]].forEach(([key,value])=>{const field=$(`edit-${key}`);if(field)field.value=value||''});const choice=frequencyChoice(r.frequency);$('edit-frequency').value=choice;$('edit-frequency-custom').value=choice==='custom'?canonicalFrequency(r.frequency):'';$('edit-frequency-custom').hidden=choice!=='custom';$('edit-last').value=dateForEditor(r.last);$('edit-next').value=dateForEditor(r.next);$('edit-status').value=effectiveStatus(r);if($('edit-type'))$('edit-type').value=r.type||'INTERNO';syncProviderField();refreshProviderContacts(r.providerContactId||'');$('delete-center-editor').hidden=false;$('editor-title').textContent=isOverdue(r)?'Registrar seguimiento':'Editar seguimiento';$('edit-last-label').textContent=isOverdue(r)?'Fecha de actuación':'Última revisión';$('save-center-editor').textContent=isOverdue(r)?'Guardar seguimiento':'Guardar cambios';$('center-editor').classList.add('open');$('center-editor').setAttribute('aria-hidden','false')}
function openNewCenterEditor(){refreshKurroPeopleOptions();editorMessage($('center-editor'),'');centerEditorIndex=-1;[['activity',''],['category',''],['owner',''],['provider',''],['action','']].forEach(([key,value])=>{$(`edit-${key}`).value=value});$('edit-frequency').value='Sin periodicidad';$('edit-frequency-custom').value='';$('edit-frequency-custom').hidden=true;$('edit-last').value='';$('edit-next').value='';$('edit-status').value='open';if($('edit-type'))$('edit-type').value='INTERNO';syncProviderField();refreshProviderContacts();toggleProviderContactForm(false);$('delete-center-editor').hidden=true;$('editor-title').textContent='Nueva acción';$('edit-last-label').textContent='Última revisión';$('save-center-editor').textContent='Guardar cambios';$('center-editor').classList.add('open');$('center-editor').setAttribute('aria-hidden','false')}
function closeCenterEditor(){if(!allowEditorClose('center-editor'))return;$('center-editor').classList.remove('open');$('center-editor').setAttribute('aria-hidden','true');centerEditorIndex=null}
function syncProviderField(){const field=$('edit-provider-field'),contactField=$('provider-contact-field'),type=$('edit-type'),input=$('edit-provider');if(!field||!type)return;const external=type.value==='EXTERNO',hasExternalProvider=!!input?.value&&input.value!=='Ninguno';field.hidden=!external;if(input){input.disabled=!external;if(!external)input.value='Ninguno'}if(contactField){contactField.hidden=external&&!hasExternalProvider;const label=$('provider-contact-label'),help=$('provider-contact-help');if(label)label.textContent=external?'Contacto del proveedor':'Contacto interno';if(help)help.textContent=external?'Busca un contacto de la empresa seleccionada.':'Busca una persona del centro.';const contactSearch=$('edit-provider-contact-search');if(contactSearch)contactSearch.placeholder=external?'Buscar contacto del proveedor…':'Buscar contacto interno…';if(input)input.setAttribute('aria-label','Proveedor externo')}if(!external||!hasExternalProvider)toggleProviderContactForm(false);refreshProviderContacts($('edit-provider-contact')?.value||'')}
document.querySelectorAll('[data-close-editor]').forEach(button=>button.addEventListener('click',closeCenterEditor));$('edit-frequency')?.addEventListener('change',()=>{$('edit-frequency-custom').hidden=$('edit-frequency').value!=='custom'});$('edit-type')?.addEventListener('change',syncProviderField);$('edit-provider')?.addEventListener('change',()=>{toggleProviderContactForm(false);refreshProviderContacts();syncProviderField()});
document.querySelector('[data-new-center]')?.addEventListener('click',openNewCenterEditor);$('delete-center-editor')?.addEventListener('click',deleteCenterEditor);
let clientRows=[],clientEditorIndex=-1,clientsLoading=true;
function clientDateForEditor(v){const normalized=normalizeSheetDate(v),p=normalized.split('/');return p.length===3?p[2]+'-'+p[1].padStart(2,'0')+'-'+p[0].padStart(2,'0'):''}
function clientDateFromEditor(v){const s=String(v||'').trim();if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s))return normalizeSheetDate(s);const p=s.split('-');return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:''}
function clientOptions(){const l=mergedKurroLists();return [...new Set([...(l.client||[]),...clientRows.map(r=>r.client)].map(v=>String(v||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'))}
function refreshClientOptions(){const s=$('client-edit-client');if(!s)return;const v=s.value;s.innerHTML='<option value="">Sin asignar</option>'+clientOptions().map(x=>'<option>'+htmlEscape(x)+'</option>').join('');if(v)s.value=v}
function renderClientMetrics(){const open=clientRows.filter(r=>r.status!=='REALIZADO');$('client-metrics').innerHTML=metric('Pendientes activos',open.length,'Seguimiento con clientes',true)+metric('En curso',open.filter(r=>r.status==='EN PROCESO').length,'Gestiones abiertas')+metric('Alta prioridad',open.filter(r=>r.priority==='ALTA').length,'Para atender')+metric('Con fecha objetivo',open.filter(r=>r.date).length,'Para organizar')}
function openClientEditor(i=-1){editorMessage($('client-editor'),'');$('delete-client-editor').hidden=i<0;clientEditorIndex=i;const r=i<0?{}:clientRows[i];refreshClientOptions();$('client-edit-number').value=r.clientNumber??'';$('client-edit-client').value=r.client||'';$('client-edit-contact').value=r.contact||'';$('client-edit-text').value=r.text||'';$('client-edit-priority').value=r.priority||'NORMAL';$('client-edit-status').value=r.status||'PENDIENTE';$('client-edit-date').value=clientDateForEditor(r.date);$('client-edit-comments').value=r.comments||'';$('client-editor-title').textContent=i<0?'Nuevo pendiente':'Editar pendiente';$('client-editor').classList.add('open');$('client-editor').setAttribute('aria-hidden','false')}
function closeClientEditor(){if(!allowEditorClose('client-editor'))return;$('client-editor').classList.remove('open');$('client-editor').setAttribute('aria-hidden','true');clientEditorIndex=-1}
document.querySelector('[data-new-client]')?.addEventListener('click',()=>openClientEditor());document.querySelectorAll('[data-close-client]').forEach(b=>b.addEventListener('click',closeClientEditor));$('save-client-editor')?.addEventListener('click',saveClientEditor);$('add-client-option')?.addEventListener('click',()=>{const v=prompt('Nombre del nuevo cliente');if(!v?.trim())return;const l=savedKurroLists();l.client=[...(l.client||[]),v.trim()];saveKurroLists(l);refreshClientOptions();$('client-edit-client').value=v.trim()});['client-search','client-priority','client-status'].forEach(id=>$(id)?.addEventListener('input',renderClients));refreshClientOptions();renderClients();

function htmlEscape(value){return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')}
function contactEmailValues(value){return (Array.isArray(value)?value:[value]).flatMap(item=>String(item??'').split(/[;,]+/).map(email=>email.trim()).filter(Boolean))}
function contactEmailLinks(value,className='provider-contact-link',title='Enviar correo'){return contactEmailValues(value).map(email=>`<a class=\"${className}\" href=\"mailto:${htmlEscape(email)}\" title=\"${htmlEscape(title)}\">${htmlEscape(email)}</a>`).join('')}
function directoryText(row){return row.map(v=>String(v??'').trim()).join(' ').toLocaleLowerCase('es')}
function directoryCanonicalRow(row){
  if(Array.isArray(row)&&row.length>=30)return row;
  // Compatibilidad segura con la primera carga antigua de 8 columnas.
  // Nunca reutilizamos su último campo como Riesgo visible.
  const legacy=Array.isArray(row)?row:[];const canonical=Array(30).fill('');
  canonical[0]=legacy[0]||'';canonical[4]=legacy[1]||'';canonical[27]=legacy[2]||'';
  canonical[10]=legacy[3]||'';canonical[9]=legacy[4]||'';canonical[6]=legacy[5]||'';
  canonical[17]=legacy[6]||'';return canonical;
}
// Evidencias múltiples, manteniendo compatibilidad con los enlaces antiguos.
const _openCenterEditor=openCenterEditor,_openNewCenterEditor=openNewCenterEditor,_saveCenterEditorFlexible=saveCenterEditorFlexible;
openCenterEditor=function(index){_openCenterEditor(index);if(index>=0&&$('edit-owner'))$('edit-owner').value=canonicalOwner(centerRows[index]?.owner);setCenterEvidenceDraft(centerRows[index])};
openNewCenterEditor=function(){_openNewCenterEditor();setCenterEvidenceDraft(null)};
saveCenterEditorFlexible=async function(){ensureSharePointField();const items=[];for(const [index,item] of centerEvidenceDraft.entries()){const name=String(item.name||'').trim(),url=String(item.url||'').trim();if(!name&&!url)continue;let valid=false;try{valid=new URL(url).protocol==='https:'}catch{}if(!valid){editorMessage($('center-editor'),`Añade un enlace HTTPS válido para la evidencia ${index+1}.`);return}items.push({name:name||`Evidencia ${items.length+1}`,url})}window._centerEvidencesToSave=items;window._sharepointUrlToSave=items[0]?.url||'';return _saveCenterEditorFlexible()};
ensureEvidenceTestLine=async function(){
 if(!EVIDENCE_ENABLED)return;
 if(!firebaseUser||!appRevision)return;
 const existing=centerRows.find(row=>row.id==='test-evidence-line');
 if(existing?.evidence)return;
 const row=existing||{id:'test-evidence-line',activity:'PRUEBA EVIDENCIA',category:'Prueba',frequency:'Sin periodicidad',last:'',next:'',owner:'',status:'open',action:'Eliminar esta actividad cuando termines la comprobación.'};
 try{let payload=structuredClone(appDocument);if(!existing){payload.center=[...centerRows,row];payload.lists=mergedKurroLists();payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();let confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed)}const file=new Blob(['Evidencia de prueba de Aroa Gestión.'],{type:'text/plain'});const evidence=await uploadEvidence(file,'test-evidence-line');payload=structuredClone(appDocument);payload.center=payload.center.map(item=>item.id==='test-evidence-line'?{...item,evidence:{...evidence,name:'evidencia-prueba.txt'}}:item);payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();let confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);showSyncToast('Línea de prueba preparada')}catch(error){console.warn('No se pudo asociar la evidencia de prueba',error);showSyncToast('Línea de prueba creada; selecciona después un archivo para asociarlo')}};
function closeDirectoryDetail(){const modal=$('directory-detail-modal');if(modal){modal.classList.remove('open');modal.setAttribute('aria-hidden','true')}}
function openDirectoryDetail(index){const row=directoryCanonicalRow(directoryRows[Number(index)]);if(!row)return;const body=$('directory-detail-body');if(!body)return;body.innerHTML=directoryHeaders.map((header,i)=>`<div class="directory-detail-field"><span>${htmlEscape(header||`Campo ${i+1}`)}</span><strong>${htmlEscape(row[i]||'Sin dato')}</strong></div>`).join('');$('directory-detail-modal').classList.add('open');$('directory-detail-modal').setAttribute('aria-hidden','false')}
function renderDirectory(){
  const body=$('directory-body'); if(!body)return;
  const query=String($('directory-search')?.value||'').trim().toLocaleLowerCase('es');
  const rows=query?directoryRows.filter(row=>directoryText(row).includes(query)):directoryRows;
  if(!directoryLoaded&&!directoryRows.length){body.innerHTML='<tr><td colspan="10" class="empty">'+htmlEscape(directoryError||(directoryLoading?'Cargando directorio desde Firebase…':'El directorio se cargará al abrir esta vista.'))+'</td></tr>';$('directory-count').textContent=directoryLoading?'Cargando…':directoryError?'Error de carga':'Sin cargar';return}
  const pageCount=Math.max(1,Math.ceil(rows.length/DIRECTORY_PAGE_SIZE));
  directoryPage=Math.min(directoryPage,pageCount);
  const start=(directoryPage-1)*DIRECTORY_PAGE_SIZE;
  const visibleRows=rows.slice(start,start+DIRECTORY_PAGE_SIZE);
  body.innerHTML=visibleRows.length?visibleRows.map(row=>{const index=directoryRows.indexOf(row);const c=directoryCanonicalRow(row);const clientNumber=String(c[0]||'').trim();return `<tr><td><div class="client-number-cell"><strong>${htmlEscape(clientNumber)}</strong>${clientNumber?`<button type="button" class="copy-client-button" data-copy-client="${htmlEscape(clientNumber)}" aria-label="Copiar número de cliente" title="Copiar número">⧉</button>`:''}</div></td><td>${htmlEscape([c[4],c[5]].filter(Boolean).join(' '))}</td><td>${htmlEscape(c[27])}</td><td>${htmlEscape(c[10])}</td><td>${htmlEscape(c[9])}</td><td>${htmlEscape(c[8])}</td><td>${htmlEscape(c[3])}</td><td>${htmlEscape([c[6],c[7]].filter(Boolean).join(' '))}</td><td>${htmlEscape(c[17])}</td><td><button class="edit-btn directory-detail-button" data-directory-index="${index}">Ver ficha</button></td></tr>`}).join(''):`<tr><td colspan="10" class="empty">No hay clientes que coincidan con la búsqueda.</td></tr>`;
  $('directory-count').textContent=query?`${rows.length} resultados`:`${rows.length} clientes`;
  const pagination=$('directory-pagination');
  if(pagination){
    const first=rows.length?start+1:0,last=Math.min(start+DIRECTORY_PAGE_SIZE,rows.length);
    pagination.innerHTML=rows.length?`<span>Mostrando ${first}–${last} de ${rows.length}</span><div class="pagination-actions"><button class="secondary" data-directory-page="${directoryPage-1}" ${directoryPage<=1?'disabled':''}>Anterior</button><span class="pagination-page">Página ${directoryPage} de ${pageCount}</span><button class="secondary" data-directory-page="${directoryPage+1}" ${directoryPage>=pageCount?'disabled':''}>Siguiente</button></div>`:'';
    pagination.querySelectorAll('[data-directory-page]').forEach(button=>button.addEventListener('click',()=>{directoryPage=Number(button.dataset.directoryPage);renderDirectory()}));
  }
  if($('directory-source'))$('directory-source').textContent=directoryRows.length?`Directorio guardado en Firebase · ${directoryRows.length} clientes · solo lectura`:'Directorio guardado en Firebase · solo lectura';
  if($('directory-metrics'))$('directory-metrics').innerHTML=metric('Clientes cargados',directoryRows.length,'Directorio completo')+metric('Campos de búsqueda',directoryHeaders.length,'Se revisan todos')+metric('Resultados',rows.length,'Coincidencias actuales')+metric('Fuente','Firebase','Sin Google Sheets');
  document.querySelectorAll('.directory-detail-button').forEach(button=>button.addEventListener('click',()=>openDirectoryDetail(button.dataset.directoryIndex)));
  document.querySelectorAll('.copy-client-button').forEach(button=>button.addEventListener('click',()=>copyClientNumber(button.dataset.copyClient)));
}
async function copyClientNumber(value){try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);else{const area=document.createElement('textarea');area.value=value;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();document.execCommand('copy');area.remove()}showSyncToast('Número de cliente copiado')}catch(error){showSyncToast('No se ha podido copiar el número')}}
async function copyImprovementValue(value){try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);else{const area=document.createElement('textarea');area.value=value;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();document.execCommand('copy');area.remove()}showSyncToast('Copiado al portapapeles')}catch(error){showSyncToast('No se ha podido copiar')}}
async function loadDirectoryFromFirebase(){return false}
document.querySelector('#directory-import-button')?.addEventListener('click',()=>{if(!firebaseUser){openFirebaseAuth();return}$('directory-file')?.click()});$('directory-file')?.addEventListener('change',event=>{const file=event.target.files?.[0];if(file)importDirectoryWorkbook(file);event.target.value=''});$('directory-search')?.addEventListener('input',()=>{directoryPage=1;renderDirectory()});$('directory-clear')?.addEventListener('click',()=>{$('directory-search').value='';directoryPage=1;renderDirectory()});$('directory-detail-close')?.addEventListener('click',closeDirectoryDetail);$('directory-detail-cancel')?.addEventListener('click',closeDirectoryDetail);
$('delete-client-editor')?.addEventListener('click',deleteClientEditor);
$('delete-pending-editor')?.addEventListener('click',deletePendingEditor);

const openClientEditorWithConsistentCopy=openClientEditor;
openClientEditor=function(index=-1){openClientEditorWithConsistentCopy(index);$('client-editor-title').textContent=index<0?'Nueva gestión':'Editar gestión';$('save-client-editor').textContent='Guardar gestión'};
// Vista estable de Gestiones con clientes: filtros dinámicos y edición siempre visible.
var clientFilterValue='all';
function ensureClientControls(){
  const view=$('clients-view'),toolbar=view?.querySelector('.toolbar');
  if(!view||!toolbar)return;
  const metrics=$('client-metrics');
  if(metrics){metrics.hidden=true;metrics.innerHTML=''}
  view.querySelectorAll('.panel-heading p').forEach(node=>{if(/^Fuente:/i.test(node.textContent||''))node.remove()});
  let clientSelect=$('client-filter-client');
  if(!clientSelect){clientSelect=document.createElement('select');clientSelect.id='client-filter-client';clientSelect.setAttribute('aria-label','Cliente');toolbar.insertBefore(clientSelect,$('client-priority')||null)}
  const status=$('client-status');
  if(status){const value=status.value||'all';status.innerHTML='<option value="all">Todos los estados</option><option value="PENDIENTE">Pendientes</option><option value="EN PROCESO">En curso</option><option value="REALIZADO">Realizadas</option>';status.value=['all','PENDIENTE','EN PROCESO','REALIZADO'].includes(value)?value:'all'}
  if(!toolbar.querySelector('[data-client-reset]')){const button=document.createElement('button');button.type='button';button.className='secondary filter-reset';button.dataset.clientReset='true';button.textContent='Limpiar filtros';button.addEventListener('click',resetClientFilters);toolbar.appendChild(button)}
}
function refreshClientFilterSelect(){
  const select=$('client-filter-client');if(!select)return;
  const values=[...new Set(clientRows.map(row=>String(row.client||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
  select.innerHTML='<option value="all">Todos los clientes</option>'+values.map(value=>`<option value="${htmlEscape(value)}">${htmlEscape(value)}</option>`).join('');
  if(!values.includes(clientFilterValue))clientFilterValue='all';
  select.value=clientFilterValue;
}
function renderClients(){
  ensureClientControls();
  const selected=$('client-filter-client')?.value||'all';
  clientFilterValue=selected;refreshClientFilterSelect();
  const table=$('client-table');if(!table)return;
  const q=String($('client-search')?.value||'').trim().toLocaleLowerCase('es');
  const client=$('client-filter-client')?.value||clientFilterValue||'all';
  const priority=$('client-priority')?.value||'all';
  const status=$('client-status')?.value||'all';
  clientFilterValue=client;
  if(clientsLoading&&!clientRows.length){table.innerHTML='<tr><td colspan="9" class="empty">Cargando gestiones reales desde Firebase…</td></tr>';if($('client-count'))$('client-count').textContent='Cargando…';return}
  const rows=clientRows.filter(row=>(client==='all'||String(row.client||'')===client)&&(priority==='all'||row.priority===priority)&&(status==='all'||row.status===status)&&[row.clientNumber,row.client,row.contact,row.text,row.priority,row.status,row.comments].join(' ').toLocaleLowerCase('es').includes(q));
  table.innerHTML=rows.length?rows.map(row=>{
    const index=clientRows.indexOf(row);
    const number=String(row.clientNumber??'').trim();
    const numberHtml=number?`<button type="button" class="client-number-copy" data-copy-client-number="${htmlEscape(number)}" aria-label="Copiar número de cliente ${htmlEscape(number)}" title="Copiar número de cliente">${htmlEscape(number)}</button>`:'<span class="muted">Sin indicar</span>';
    const statusHtml=row.status==='REALIZADO'?'<span class="status done">REALIZADO</span>':row.status==='EN PROCESO'?'<span class="status process">EN CURSO</span>':'<span class="status open">PENDIENTE</span>';
    return `<tr class="group-colored" style="${groupColorStyle(row.client)}"><td>${statusHtml}</td><td>${numberHtml}</td><td><strong class="group-label">${htmlEscape(row.client||'Sin asignar')}</strong></td><td>${htmlEscape(row.contact||'Sin contacto')}</td><td>${htmlEscape(row.text||'')}</td><td><span class="priority ${row.priority==='ALTA'?'priority-high':''}">${htmlEscape(row.priority||'NORMAL')}</span></td><td class="date">${htmlEscape(row.date||'Sin fecha')}</td><td class="date">${htmlEscape(row.updated||'Sin fecha')}</td><td><button type="button" class="edit-btn" onclick="openClientEditor(${index})">Ver ficha</button></td></tr>`;
  }).join(''):'<tr><td colspan="9" class="empty">No hay resultados con estos filtros.</td></tr>';
  table.querySelectorAll('[data-copy-client-number]').forEach(button=>button.addEventListener('click',()=>copyClientNumber(button.dataset.copyClientNumber)));
  if($('client-heading'))$('client-heading').textContent=client==='all'?'Todas las gestiones':`Gestiones con ${client}`;
  if($('client-count'))$('client-count').textContent=`${rows.length} registros`;
  if($('client-hero-summary'))$('client-hero-summary').textContent=`· ${rows.length} registros${clientRows.filter(row=>row.status==='PENDIENTE').length?` · ${clientRows.filter(row=>row.status==='PENDIENTE').length} pendientes`:''}`;
}
function resetClientFilters(){
  clientFilterValue='all';
  if($('client-search'))$('client-search').value='';
  if($('client-filter-client'))$('client-filter-client').value='all';
  if($('client-priority'))$('client-priority').value='all';
  if($('client-status'))$('client-status').value='all';
  renderClients();
  if(typeof saveViewFilters==='function')saveViewFilters('clients');
}

let caseEditorIndex=-1;
function caseStatusClass(status){return status==='SOLUCIONADO'?'done':status==='EN CURSO'?'process':'open'}
function caseStatusTag(status){const value=status||'PENDIENTE';return `<span class="status ${caseStatusClass(value)}">${htmlEscape(value)}</span>`}
function caseEvidenceHtml(items){const list=Array.isArray(items)?items.filter(item=>item&&item.url):[];if(!list.length)return '<span class="muted">Sin evidencias</span>';return list.map(item=>`<a class="center-evidence-link" href="${htmlEscape(item.url)}" target="_blank" rel="noopener noreferrer" title="Abrir evidencia">${htmlEscape(item.type||'Abrir')}</a>`).join(' ')}
function renderCases(){
 const table=$('case-table');if(!table)return;
 const q=String($('case-search')?.value||'').trim().toLocaleLowerCase('es'),type=$('case-type-filter')?.value||'all',status=$('case-status-filter')?.value||'all';
 const rows=caseRows.filter(row=>(type==='all'||row.type===type)&&(status==='all'||row.status===status)&&[row.title,row.description,row.client,row.owner,row.action,row.status,row.type].join(' ').toLocaleLowerCase('es').includes(q)).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 table.innerHTML=rows.length?rows.map(row=>{const index=caseRows.indexOf(row);const description=row.description||'Sin descripción';const action=row.action||'Sin notas';return `<tr><td>${caseStatusTag(row.status)}</td><td><strong>${htmlEscape(row.title||'Sin título')}</strong></td><td>${htmlEscape(row.type==='CLIENTE'?'Cliente':'Interno')}</td><td>${htmlEscape(row.client||'—')}</td><td class="date">${htmlEscape(displayDate(row.date)||'Sin fecha')}</td><td>${htmlEscape(row.owner||'Sin asignar')}</td><td>${caseEvidenceHtml(row.evidence)}</td><td><button type="button" class="edit-btn" onclick="openCaseEditor(${index})">Editar</button></td></tr><tr class="case-detail-row"><td colspan="8"><div class="case-detail-line"><strong>Descripción</strong><span>${htmlEscape(description)}</span></div><div class="case-detail-line"><strong>Acción / notas</strong><span>${htmlEscape(action)}</span></div></td></tr>`}).join(''):'<tr><td colspan="8" class="empty">No hay casos que coincidan con estos filtros.</td></tr>';
 if($('case-count'))$('case-count').textContent=`${rows.length} casos`;
}
let applicationEditorIndex=-1;
function renderApplications(){
 const grid=$('application-grid');if(!grid)return;
 const rows=applicationRows.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'es'));
 if($('application-count'))$('application-count').textContent=`${rows.length===1?'1 aplicación':`${rows.length} aplicaciones`}`;
 if(!rows.length){grid.innerHTML='<div class="application-empty"><strong>Aún no hay aplicaciones guardadas</strong><span>Añade aquí los enlaces de trabajo que uses habitualmente.</span></div>';return}
 grid.innerHTML=rows.map(row=>{const index=applicationRows.indexOf(row);return `<article class="application-card" role="listitem"><div class="application-card-head"><span class="application-icon" aria-hidden="true">🔗</span><div><h4>${htmlEscape(row.name||'Sin nombre')}</h4>${row.category?`<span class="application-category">${htmlEscape(row.category)}</span>`:''}</div></div>${row.description?`<p class="application-description">${htmlEscape(row.description)}</p>`:''}<div class="application-card-actions"><a class="application-open-link" href="${htmlEscape(row.url||'#')}" target="_blank" rel="noopener noreferrer">Abrir aplicación ↗</a><button type="button" class="secondary application-edit-button" data-application-edit="${index}">Editar</button></div></article>`}).join('');
 grid.querySelectorAll('[data-application-edit]').forEach(button=>button.addEventListener('click',()=>openApplicationEditor(Number(button.dataset.applicationEdit))));
}
function openApplicationEditor(index=-1){
 applicationEditorIndex=index;const row=index<0?{}:applicationRows[index]||{};const modal=$('application-editor');if(!modal)return;
 editorMessage(modal,'');$('delete-application-editor').hidden=index<0;$('application-edit-name').value=row.name||'';$('application-edit-category').value=row.category||'';$('application-edit-description').value=row.description||'';$('application-edit-url').value=row.url||'';$('application-editor-title').textContent=index<0?'Nueva aplicación':'Editar aplicación';$('save-application-editor').textContent=index<0?'Guardar aplicación':'Guardar cambios';modal.classList.add('open');modal.setAttribute('aria-hidden','false');$('application-edit-name').focus();
}
function closeApplicationEditor(){if(!allowEditorClose('application-editor'))return;const modal=$('application-editor');modal?.classList.remove('open');modal?.setAttribute('aria-hidden','true');applicationEditorIndex=-1}
function saveApplicationEditor(){const modal=$('application-editor'),name=$('application-edit-name').value.trim(),url=$('application-edit-url').value.trim();if(!name){editorMessage(modal,'Escribe el nombre de la aplicación.');return}if(!/^https?:\/\//i.test(url)){editorMessage(modal,'Escribe un enlace válido que empiece por http:// o https://.');return}return commitEditor('applications',applicationEditorIndex,{name,category:$('application-edit-category').value.trim(),description:$('application-edit-description').value.trim(),url},'application-editor',closeApplicationEditor)}
function deleteApplicationEditor(){if(applicationEditorIndex>=0&&confirm('¿Quieres eliminar esta aplicación?'))return commitEditor('applications',applicationEditorIndex,null,'application-editor',closeApplicationEditor,true)}
document.querySelector('[data-new-application]')?.addEventListener('click',()=>openApplicationEditor());document.querySelectorAll('[data-close-application]').forEach(button=>button.addEventListener('click',closeApplicationEditor));$('save-application-editor')?.addEventListener('click',saveApplicationEditor);$('delete-application-editor')?.addEventListener('click',deleteApplicationEditor);
function renderCaseEvidenceFields(items=[]){const list=$('case-evidence-list');if(!list)return;const values=Array.isArray(items)&&items.length?items:[{type:'Documento',name:'',url:''}];list.innerHTML=values.map((item,index)=>`<div class="case-evidence-row"><select data-case-evidence-type><option ${item.type==='Foto'?'selected':''}>Foto</option><option ${item.type==='Correo'?'selected':''}>Correo</option><option ${item.type==='Documento'?'selected':''}>Documento</option><option ${item.type==='Otro'?'selected':''}>Otro</option></select><input data-case-evidence-name placeholder="Nombre" value="${htmlEscape(item.name||'')}"><input data-case-evidence-url type="url" placeholder="Enlace de SharePoint" value="${htmlEscape(item.url||'')}"><button type="button" class="secondary case-evidence-remove" data-case-evidence-remove aria-label="Quitar evidencia">×</button></div>`).join('');}
function openCaseEditor(index=-1){caseEditorIndex=index;const row=index<0?{}:caseRows[index]||{};editorMessage($('case-editor'),'');$('delete-case-editor').hidden=index<0;$('case-edit-title').value=row.title||'';$('case-edit-type').value=row.type||'INTERNO';$('case-edit-status').value=row.status||'PENDIENTE';$('case-edit-client').value=row.client||'';$('case-edit-date').value=dateForEditor(row.date);$('case-edit-owner').value=row.owner||'';$('case-edit-description').value=row.description||'';$('case-edit-action').value=row.action||'';renderCaseEvidenceFields(row.evidence);$('case-editor-title').textContent=index<0?'Nuevo caso':'Editar caso';$('save-case-editor').textContent=index<0?'Guardar caso':'Guardar cambios';$('case-editor').classList.add('open');$('case-editor').setAttribute('aria-hidden','false');$('case-edit-title').focus()}
function closeCaseEditor(){if(!allowEditorClose('case-editor'))return;$('case-editor').classList.remove('open');$('case-editor').setAttribute('aria-hidden','true');caseEditorIndex=-1}
function readCaseEvidence(){return [...document.querySelectorAll('#case-evidence-list .case-evidence-row')].map(row=>({type:row.querySelector('[data-case-evidence-type]')?.value||'Documento',name:row.querySelector('[data-case-evidence-name]')?.value.trim()||'',url:row.querySelector('[data-case-evidence-url]')?.value.trim()||''})).filter(item=>item.name||item.url)}
function saveCaseEditor(){const title=$('case-edit-title').value.trim();if(!title){editorMessage($('case-editor'),'Escribe un título para el caso.');return}return commitEditor('cases',caseEditorIndex,{title,type:$('case-edit-type').value,status:$('case-edit-status').value,client:$('case-edit-client').value.trim(),date:$('case-edit-date').value?dateFromEditor($('case-edit-date').value):'',owner:$('case-edit-owner').value.trim(),description:sentenceCaseIfAllCaps($('case-edit-description').value),action:sentenceCaseIfAllCaps($('case-edit-action').value),evidence:readCaseEvidence()},'case-editor',closeCaseEditor)}
function deleteCaseEditor(){if(caseEditorIndex>=0&&confirm('¿Quieres eliminar este caso?'))return commitEditor('cases',caseEditorIndex,null,'case-editor',closeCaseEditor,true)}
document.querySelector('[data-new-case]')?.addEventListener('click',()=>openCaseEditor());document.querySelectorAll('[data-close-case]').forEach(button=>button.addEventListener('click',closeCaseEditor));$('save-case-editor')?.addEventListener('click',saveCaseEditor);$('delete-case-editor')?.addEventListener('click',deleteCaseEditor);$('case-search')?.addEventListener('input',renderCases);$('case-type-filter')?.addEventListener('change',renderCases);$('case-status-filter')?.addEventListener('change',renderCases);$('case-clear-search')?.addEventListener('click',()=>{$('case-search').value='';$('case-type-filter').value='all';$('case-status-filter').value='all';renderCases()});$('add-case-evidence')?.addEventListener('click',()=>{const current=readCaseEvidence();current.push({type:'Documento',name:'',url:''});renderCaseEvidenceFields(current)});document.addEventListener('click',event=>{if(event.target.closest('[data-case-evidence-remove]')){const current=readCaseEvidence();const row=event.target.closest('.case-evidence-row');const index=[...document.querySelectorAll('#case-evidence-list .case-evidence-row')].indexOf(row);current.splice(index,1);renderCaseEvidenceFields(current)}});

// Conserva la configuración de cada vista al navegar por la aplicación.
const VIEW_FILTERS_KEY='kurro-view-filters-v2';
const VIEW_FILTER_FIELDS={
  center:['center-search','center-category','center-evidence-filter'],
  pending:['pending-search','pending-person','pending-priority','pending-status','pending-sort'],
  clients:['client-search','client-filter-client','client-priority','client-status'],
  cases:['case-search','case-type-filter','case-status-filter']
};
function readViewFilters(){try{return JSON.parse(localStorage.getItem(VIEW_FILTERS_KEY)||'{}')}catch(e){return {}}}
function saveViewFilters(view){
  const fields=VIEW_FILTER_FIELDS[view]; if(!fields)return;
  const all=readViewFilters(); all[view]=Object.fromEntries(fields.map(id=>[id,$(id)?.value||'']));
  try{localStorage.setItem(VIEW_FILTERS_KEY,JSON.stringify(all))}catch(e){}
}
function restoreViewFilters(view){
  const saved=readViewFilters()[view]||{};
  (VIEW_FILTER_FIELDS[view]||[]).forEach(id=>{const node=$(id);if(node&&saved[id]!==undefined)node.value=saved[id]});
}
document.querySelectorAll('.nav-item').forEach(button=>button.addEventListener('click',()=>{
 const titles={center:'Control del centro',templates:'Plantillas',workPermits:'Permisos de trabajo',procedures:'Procedimientos',training:'Matriz de formación',providers:'Proveedores',pending:'Agenda de trabajo',clients:'Gestiones con clientes',cases:'Casos y acciones',applications:'Aplicaciones',presence:'Registro de presencia',directory:'Directorio',improvements:'Compras y mejoras',analysis:'Análisis económico'};
  if($('page-title'))$('page-title').textContent=titles[button.dataset.view]||'Centro';
}));

// Firebase es la única fuente de datos.
function firebaseAuthMessage(text){const node=$('firebase-auth-message');if(node)node.textContent=text||''}
function openFirebaseAuth(){const modal=$('firebase-auth');if(!modal)return;const authenticated=!!firebaseUser,password=$('firebase-password'),passwordLabel=password?.closest('label');if(passwordLabel)passwordLabel.hidden=authenticated;$('firebase-auth-description').textContent=authenticated?'Sesión iniciada en este equipo. Puedes cambiar la contraseña desde aquí.':'Usa el acceso de Optimizia para abrir y guardar tus datos en Firebase.';$('firebase-profile').hidden=!authenticated;$('firebase-auth-create').hidden=authenticated;$('firebase-auth-login').hidden=authenticated;$('firebase-auth-logout').hidden=!authenticated;const changeDisplay=authenticated?'grid':'none';$('firebase-password-current-label').hidden=!authenticated;$('firebase-password-current-label').style.display=changeDisplay;$('firebase-password-change-label').hidden=!authenticated;$('firebase-password-change-label').style.display=changeDisplay;$('firebase-password-confirm-label').hidden=!authenticated;$('firebase-password-confirm-label').style.display=changeDisplay;$('firebase-password-change-button').hidden=!authenticated;modal.classList.add('open');(authenticated?$('firebase-password-change'):password)?.focus()}
function closeFirebaseAuth(force=false){if(document.body.classList.contains('auth-locked')&&!force)return;$('firebase-auth')?.classList.remove('open');firebaseAuthMessage('')}
function logoutFirebaseRest(){if(editorBusy||document.querySelector('.modal.open:not(#firebase-auth)')){firebaseAuthMessage('Guarda o cierra el formulario antes de cerrar sesión.');return}if(!confirm('¿Cerrar sesión en este equipo?'))return;clearRestSession();firebaseUser=null;window.location.reload()}
async function changeFirebasePassword(){const current=$('firebase-password-current')?.value||'',next=$('firebase-password-change')?.value||'',confirmPassword=$('firebase-password-confirm')?.value||'';if(!firebaseUser||!restIdToken){firebaseAuthMessage('Inicia sesión para cambiar la contraseña.');return}if(current.length<6){firebaseAuthMessage('Escribe primero tu contraseña actual.');return}if(next.length<6){firebaseAuthMessage('La nueva contraseña debe tener al menos 6 caracteres.');return}if(next!==confirmPassword){firebaseAuthMessage('Las contraseñas no coinciden.');return}const button=$('firebase-password-change-button');if(button){button.disabled=true;button.classList.add('is-loading');button.innerHTML='<span class="auth-spinner" aria-hidden="true"></span>Guardando…'}try{await restAuth('login',current);let response=await fetchWithTimeout('https://identitytoolkit.googleapis.com/v1/accounts:update?key='+FIREBASE_CONFIG.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:restIdToken,password:next,returnSecureToken:true})});if(response.status===401&&restRefreshToken){await refreshRestSession();response=await fetchWithTimeout('https://identitytoolkit.googleapis.com/v1/accounts:update?key='+FIREBASE_CONFIG.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:restIdToken,password:next,returnSecureToken:true})})}let data=await response.json();const authError=String(data.error?.message||'');if(!response.ok&&restRefreshToken&&['INVALID_ID_TOKEN','TOKEN_EXPIRED','USER_TOKEN_EXPIRED'].some(code=>authError.includes(code))){await refreshRestSession();response=await fetchWithTimeout('https://identitytoolkit.googleapis.com/v1/accounts:update?key='+FIREBASE_CONFIG.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:restIdToken,password:next,returnSecureToken:true})});data=await response.json()}if(!response.ok)throw Object.assign(new Error(data.error?.message||'PASSWORD_UPDATE_ERROR'),{code:data.error?.message});restIdToken=data.idToken||restIdToken;restRefreshToken=data.refreshToken||restRefreshToken;saveRestSession();$('firebase-password-current').value='';$('firebase-password-change').value='';$('firebase-password-confirm').value='';firebaseAuthMessage('Contraseña actualizada correctamente.');showSyncToast('Contraseña actualizada correctamente')}catch(error){const code=String(error.code||error.message||'');firebaseAuthMessage(code.includes('WEAK_PASSWORD')||code.includes('PASSWORD_DOES_NOT_MEET_REQUIREMENTS')?'La contraseña debe tener al menos 6 caracteres.':code.includes('INVALID_PASSWORD')||code.includes('INVALID_LOGIN_CREDENTIALS')?'La contraseña actual no es correcta.':code.includes('OPERATION_NOT_ALLOWED')?'El cambio de contraseña no está habilitado en Firebase.':code.includes('TOKEN_EXPIRED')||code.includes('INVALID_ID_TOKEN')?'La sesión ha caducado. Cierra sesión y vuelve a entrar.':'No se ha podido cambiar la contraseña. Comprueba la contraseña actual e inténtalo de nuevo.')}finally{if(button){button.disabled=false;button.classList.remove('is-loading');button.textContent='Cambiar contraseña'}}}
function setFirebaseAuthBusy(busy,mode){const modal=$('firebase-auth');if(modal)modal.setAttribute('aria-busy',busy?'true':'false');['firebase-auth-login','firebase-auth-create'].forEach(id=>{const button=$(id);if(!button)return;if(!button.dataset.defaultText)button.dataset.defaultText=button.textContent;button.disabled=busy;if(busy&&((mode==='create'&&id==='firebase-auth-create')||(mode!=='create'&&id==='firebase-auth-login'))){button.classList.add('is-loading');button.innerHTML=`<span class="auth-spinner" aria-hidden="true"></span>${mode==='create'?'Creando…':'Entrando…'}`}else{button.classList.remove('is-loading');button.textContent=button.dataset.defaultText}});const password=$('firebase-password');if(password)password.disabled=busy}
// Firebase REST fallback: algunos navegadores bloquean las librerías CDN de Firebase.
// La aplicación puede autenticarse y leer/escribir Firestore sin depender de ellas.
// La sesión se conserva en este navegador hasta que cierres sesión o pase el límite de inactividad.
let restIdToken='',restRefreshToken='';
const IDLE_TIMEOUT_MS=60*60*1000;
let idleTimer=null,idleActivityQueued=false;
function saveRestSession(){try{localStorage.setItem('aroa_firebase_id_token',restIdToken);localStorage.setItem('aroa_firebase_refresh_token',restRefreshToken)}catch(error){}}
function restoreRestSession(){try{restIdToken=localStorage.getItem('aroa_firebase_id_token')||sessionStorage.getItem('aroa_firebase_id_token')||'';restRefreshToken=localStorage.getItem('aroa_firebase_refresh_token')||sessionStorage.getItem('aroa_firebase_refresh_token')||''}catch(error){}}
function clearRestSession(){try{localStorage.removeItem('aroa_firebase_id_token');localStorage.removeItem('aroa_firebase_refresh_token');sessionStorage.removeItem('aroa_firebase_id_token');sessionStorage.removeItem('aroa_firebase_refresh_token')}catch(error){}restIdToken='';restRefreshToken=''}
restoreRestSession();
function lockForInactivity(){
  if(!firebaseUser)return;
  clearTimeout(idleTimer);idleTimer=null;
  const hadUnsavedChanges=!!document.querySelector('.modal.open[data-dirty="true"]');
  document.querySelectorAll('.modal.open:not(#firebase-auth)').forEach(modal=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true');modal.dataset.dirty='false'});
  clearRestSession();firebaseUser=null;appRevision=null;document.body.classList.add('auth-locked');
  openFirebaseAuth();
  firebaseAuthMessage(hadUnsavedChanges?'Sesión cerrada por inactividad. Los cambios sin guardar no se han guardado.':'Sesión cerrada por inactividad.');
}
function resetIdleTimer(){
  clearTimeout(idleTimer);idleTimer=null;
  if(firebaseUser)idleTimer=setTimeout(lockForInactivity,IDLE_TIMEOUT_MS);
}
function registerUserActivity(){
  if(idleActivityQueued)return;
  idleActivityQueued=true;setTimeout(()=>{idleActivityQueued=false;resetIdleTimer()},250);
}
['pointerdown','pointermove','keydown','scroll','touchstart','wheel'].forEach(event=>document.addEventListener(event,registerUserActivity,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resetIdleTimer()});
function fsEncode(value){if(value===null)return{nullValue:null};if(typeof value==='boolean')return{booleanValue:value};if(typeof value==='number')return Number.isFinite(value)?{doubleValue:value}:{nullValue:null};if(typeof value==='string')return{stringValue:value};if(Array.isArray(value))return{arrayValue:{values:value.map(fsEncode)}};if(typeof value==='object')return{mapValue:{fields:Object.fromEntries(Object.entries(value).map(([k,v])=>[k,fsEncode(v)]))}};return{nullValue:null}}
function fsDecode(value){if(!value)return null;if('nullValue'in value)return null;if('booleanValue'in value)return value.booleanValue;if('integerValue'in value)return Number(value.integerValue);if('doubleValue'in value)return value.doubleValue;if('stringValue'in value)return value.stringValue;if('timestampValue'in value)return value.timestampValue;if('arrayValue'in value)return(value.arrayValue.values||[]).map(fsDecode);if('mapValue'in value)return Object.fromEntries(Object.entries(value.mapValue.fields||{}).map(([k,v])=>[k,fsDecode(v)]));return null}
async function restAuth(mode,password){const endpoint=mode==='create'?'accounts:signUp':'accounts:signInWithPassword';const response=await fetchWithTimeout('https://identitytoolkit.googleapis.com/v1/'+endpoint+'?key='+FIREBASE_CONFIG.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:FIREBASE_ALLOWED_EMAIL,password,returnSecureToken:true})});const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.error?.message||'AUTH_ERROR'),{code:data.error?.message});restIdToken=data.idToken;restRefreshToken=data.refreshToken;saveRestSession();return data}
let restRefreshInFlight=null;
async function refreshRestSession(){if(!restRefreshToken)throw new Error('FIREBASE_SESSION_EXPIRED');if(restRefreshInFlight)return restRefreshInFlight;restRefreshInFlight=(async()=>{const response=await fetchWithTimeout('https://securetoken.googleapis.com/v1/token?key='+FIREBASE_CONFIG.apiKey,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(restRefreshToken)});const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.error?.message||'TOKEN_REFRESH_ERROR'),{code:data.error?.message});restIdToken=data.id_token;restRefreshToken=data.refresh_token||restRefreshToken;saveRestSession();return data})().finally(()=>{restRefreshInFlight=null});return restRefreshInFlight}
async function restFetch(url,options={},retry=true){const headers={...(options.headers||{}),Authorization:'Bearer '+restIdToken};const response=await fetchWithTimeout(url,{...options,headers});if(response.status===401&&retry&&restRefreshToken){await refreshRestSession();return restFetch(url,options,false)}return response}
async function submitFirebaseRest(mode){const password=$('firebase-password')?.value||'';if(password.length<6){firebaseAuthMessage('La contraseña debe tener al menos 6 caracteres.');return}setFirebaseAuthBusy(true,mode);try{firebaseAuthMessage(mode==='create'?'Creando tu acceso…':'Entrando…');await restAuth(mode,password);closeFirebaseAuth(true);await finishFirebaseRest()}catch(error){const code=String(error.code||error.message||'');firebaseAuthMessage(code.includes('FIREBASE_QUOTA_EXCEEDED')?'Firebase ha alcanzado el límite diario. Los datos reales volverán a estar disponibles cuando se restablezca el servicio.':code.includes('EMAIL_EXISTS')?'Ese acceso ya existe. Pulsa Entrar.':code.includes('INVALID_PASSWORD')||code.includes('EMAIL_NOT_FOUND')||code.includes('INVALID_LOGIN_CREDENTIALS')?'La contraseña no es correcta o el acceso aún no existe.':code.includes('INVALID_API_KEY')?'La clave de Firebase no está autorizada para esta web.':code.includes('OPERATION_NOT_ALLOWED')?'El acceso por correo y contraseña no está habilitado.':'No se ha podido completar el acceso: '+(code||'error de conexión'))}finally{setFirebaseAuthBusy(false,mode)}}
function addFirebaseRestUI(){
 $('firebase-auth-fallback')?.remove();
 if($('firebase-auth'))return;
 document.body.insertAdjacentHTML('beforeend',`<div id="firebase-auth" class="modal" aria-hidden="true"><div class="modal-card pending-editor-card" role="dialog" aria-modal="true"><div class="modal-heading"><div><p class="eyebrow">ACCESO PRIVADO</p><h2>Entrar en Aroa Gestión</h2></div><button class="modal-close" type="button" aria-label="Cerrar" id="firebase-auth-close">×</button></div><p id="firebase-auth-description" class="pending-editor-note">Usa el acceso de Optimizia para abrir y guardar tus datos en Firebase.</p><div id="firebase-profile" hidden><div class="account-profile-grid"><label>Nombre<input value="Aroa Rodríguez" disabled></label><label>Centro<input value="Centro Fuenlabrada" disabled></label><label class="editor-wide">Correo electrónico<input value="${FIREBASE_ALLOWED_EMAIL}" disabled></label></div><p class="account-password-note">La contraseña actual no se puede mostrar. Puedes cambiarla usando los campos de abajo.</p></div><label class="editor-grid" style="display:grid;gap:6px;color:#557078;font-size:13px;font-weight:700">Correo electrónico<input value="${FIREBASE_ALLOWED_EMAIL}" disabled></label><label style="display:grid;gap:6px;margin-top:14px;color:#557078;font-size:13px;font-weight:700">Contraseña<div class="password-field"><input id="firebase-password" type="password" autocomplete="current-password" placeholder="Mínimo 6 caracteres"><button type="button" class="password-eye" data-password-target="firebase-password" aria-label="Mostrar contraseña">◉</button></div></label><p id="firebase-auth-message" class="pending-editor-note" aria-live="polite"></p><label id="firebase-password-current-label" style="display:none;gap:6px;margin-top:14px;color:#557078;font-size:13px;font-weight:700">Contraseña actual<div class="password-field"><input id="firebase-password-current" type="password" autocomplete="current-password" placeholder="Escribe tu contraseña actual"><button type="button" class="password-eye" data-password-target="firebase-password-current" aria-label="Mostrar contraseña">◉</button></div></label><label id="firebase-password-change-label" style="display:none;gap:6px;margin-top:14px;color:#557078;font-size:13px;font-weight:700">Nueva contraseña<div class="password-field"><input id="firebase-password-change" type="password" autocomplete="new-password" placeholder="Mínimo 6 caracteres"><button type="button" class="password-eye" data-password-target="firebase-password-change" aria-label="Mostrar contraseña">◉</button></div></label><label id="firebase-password-confirm-label" style="display:none;gap:6px;margin-top:14px;color:#557078;font-size:13px;font-weight:700">Repite la nueva contraseña<div class="password-field"><input id="firebase-password-confirm" type="password" autocomplete="new-password" placeholder="Repite la contraseña"><button type="button" class="password-eye" data-password-target="firebase-password-confirm" aria-label="Mostrar contraseña">◉</button></div></label><div class="modal-actions"><button class="secondary" type="button" id="firebase-auth-cancel">Cancelar</button><button class="secondary" type="button" id="firebase-auth-logout" hidden>Cerrar sesión</button><button class="secondary" type="button" id="firebase-auth-create">Crear mi acceso</button><button class="secondary" type="button" id="firebase-password-change-button" hidden>Cambiar contraseña</button><button class="primary" type="button" id="firebase-auth-login">Entrar</button></div></div></div>`);$('firebase-auth-close').addEventListener('click',closeFirebaseAuth);$('firebase-auth-cancel').addEventListener('click',closeFirebaseAuth);$('firebase-auth-logout').addEventListener('click',logoutFirebaseRest);$('firebase-auth-login').addEventListener('click',()=>submitFirebaseRest('login'));$('firebase-auth-create').addEventListener('click',()=>submitFirebaseRest('create'));$('firebase-password-change-button').addEventListener('click',changeFirebasePassword);document.querySelectorAll('.password-eye').forEach(button=>button.addEventListener('click',()=>{const input=$(button.dataset.passwordTarget);if(!input)return;const visible=input.type==='text';input.type=visible?'password':'text';button.textContent=visible?'◉':'◉';button.setAttribute('aria-label',visible?'Mostrar contraseña':'Ocultar contraseña')}));['firebase-password-change','firebase-password-confirm'].forEach(id=>$(id).addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();changeFirebasePassword()}}));$('firebase-password').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();$('firebase-auth-login').click()}});const brand=$('brand-account');if(brand){brand.addEventListener('click',openFirebaseAuth);brand.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openFirebaseAuth()}})}const top=document.querySelector('.top-actions');if(top&&!$('firebase-auth-open')){const button=document.createElement('button');button.id='firebase-auth-open';button.className='refresh-button';button.textContent='Acceso privado';button.addEventListener('click',openFirebaseAuth);top.insertBefore(button,top.firstChild)}
}
function accessBrowserLabel(){const ua=navigator.userAgent||'';if(/Edg\//i.test(ua))return'Edge';if(/Chrome\//i.test(ua))return'Chrome';if(/Firefox\//i.test(ua))return'Firefox';if(/Safari\//i.test(ua))return'Safari';return'Navegador web'}
function accessDeviceLabel(){const platform=navigator.userAgentData?.platform||navigator.platform||'';if(/mac/i.test(platform))return'Ordenador Mac';if(/win/i.test(platform))return'Ordenador Windows';if(/linux/i.test(platform))return'Ordenador Linux';if(/iphone|ipad/i.test(navigator.userAgent||''))return'iPhone / iPad';if(/android/i.test(navigator.userAgent||''))return'Dispositivo Android';return'Dispositivo no identificado'}
function renderAccessLogs(){const body=$('access-table');if(!body)return;const rows=Array.isArray(appDocument.accessLogs)?[...appDocument.accessLogs].sort((a,b)=>String(b.at||'').localeCompare(String(a.at||''))):[];body.innerHTML=rows.length?rows.map(row=>`<tr><td>${htmlEscape(row.at?new Date(row.at).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'}):'Sin fecha')}</td><td>${htmlEscape(row.account||'Sin indicar')}</td><td>${htmlEscape(row.device||'Sin identificar')}</td><td>${htmlEscape(row.browser||'Sin identificar')}</td></tr>`).join(''):'<tr><td colspan="4" class="empty">Todavía no hay accesos registrados.</td></tr>';$('access-count').textContent=`${rows.length} accesos`}
async function recordAccess(){if(!firebaseUser||!appRevision)return;try{if(sessionStorage.getItem('aroa_access_logged')==='1')return}catch(error){}const logs=Array.isArray(appDocument.accessLogs)?[...appDocument.accessLogs]:[];logs.push({id:crypto.randomUUID(),at:new Date().toISOString(),account:firebaseUser.email||FIREBASE_ALLOWED_EMAIL,device:accessDeviceLabel(),browser:accessBrowserLabel()});const payload=structuredClone(appDocument);payload.accessLogs=logs.slice(-100);payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);try{sessionStorage.setItem('aroa_access_logged','1')}catch(error){}}catch(error){console.warn('No se pudo registrar el acceso',error)}}
async function finishFirebaseRest(){
  firebaseUser={email:FIREBASE_ALLOWED_EMAIL};
  let ok;
  if(window.TABLET_MODE){
   try{
    const doc=await readDocument('appState','main');
    if(!doc?.revision)throw new Error('No se pudo leer el documento de presencia.');
    appRevision=doc.revision;appDocument=structuredClone(doc.value);tabletPresenceDocument=doc;
    remoteKurroLists=structuredClone(doc.value.lists||{});
    providerContactsByName=structuredClone(doc.value.providerContacts||{});
    providerDirectory=Array.isArray(doc.value.providerDirectory)?structuredClone(doc.value.providerDirectory):[];
    centerRows.splice(0,centerRows.length,...(Array.isArray(doc.value.center)?doc.value.center:[]));
    improvementRows.splice(0,improvementRows.length,...(Array.isArray(doc.value.improvements)?doc.value.improvements:[]));
    ok=true;
   }catch(error){console.warn('No se pudo preparar el modo tablet',error);ok=false}
  }else ok=await loadRemoteData();
  if(ok){closeFirebaseAuth(true);resetIdleTimer();if(!window.TABLET_MODE){await recordAccess();await ensureEvidenceTestLine()}unlockPrivateApp()}
  else{firebaseUser=null;document.body.classList.add('auth-locked');firebaseAuthMessage('No se han podido cargar los datos de Firebase. Pulsa Entrar para reintentarlo.');openFirebaseAuth()}
}
async function startFirebaseRest(){if(DEMO_MODE){setTimeout(loadDemoData,0);return}addFirebaseRestUI();if(restRefreshToken){try{await refreshRestSession();await finishFirebaseRest();return}catch(error){clearRestSession()}}openFirebaseAuth()}


// Descarga una copia de trabajo con los datos que están visibles tras la última sincronización.
// El botón exige sesión para evitar exportar una copia privada por accidente.
function exportCurrentWorkbook(){
  if(!firebaseUser){
    showSyncToast('Inicia sesión para descargar la copia actualizada');
    openFirebaseAuth();
    return;
  }
  if(typeof XLSX==='undefined'){
    showSyncToast('Excel todavía está cargando. Espera un momento y vuelve a intentarlo');
    return;
  }
  try{
  const statusLabel=value=>value==='done'?'REALIZADO':value==='process'?'EN CURSO':'PENDIENTE';
  const center=[['Actividad','Categoría','Periodicidad','Tipo de mantenimiento','Proveedor externo','Contacto interno','Última revisión','Próxima revisión','Responsable del seguimiento','Estado','Notas / siguiente acción','Evidencia'],...centerRows.map(r=>{const type=r.type==='EXTERNO'?'EXTERNO':r.type==='INTERNO'?'INTERNO':'Sin indicar';const provider=r.type==='EXTERNO'?canonicalProvider(r.provider):'';const internalContact=r.type==='INTERNO'?centerInternalContactName(r):'';const evidence=centerEvidenceItems(r).map(item=>item.url).filter(Boolean).join(' | ');return [r.activity||'',r.category||'',displayFrequency(r.frequency),type,provider,internalContact,r.last||'',r.next||'',r.owner||'',statusLabel(effectiveStatus(r)),r.action||'',evidence]})];
  const pending=[['Estado','Pendiente / decisión','Persona o empresa','Prioridad','Fecha objetivo','Actualización','Comentarios'],...pendingRows.map(r=>[r.status||'PENDIENTE',r.text||'',r.person||'',r.priority||'NORMAL',r.date||'',r.updated||'',r.comments||''])];
  const clients=[['Estado','N.º de cliente','Cliente','Contacto','Pendiente / decisión','Prioridad','Fecha objetivo','Actualización','Comentarios'],...clientRows.map(r=>[r.status||'PENDIENTE',String(r.clientNumber??''),r.client||'',r.contact||'',r.text||'',r.priority||'NORMAL',r.date||'',r.updated||'',r.comments||''])];
  const procedures=[['N.º de procedimiento','N.º de EMOC','Procedimiento / documento','Revisión','Autor','Estado','Notas / siguiente acción','Enlace'],...procedureRows.map(r=>[r.number||'',r.emocNumber||'',r.name||'',r.version||'',r.author||'',r.status||'Pendiente',r.notes||'',r.url||''])];
  const improvements=[['Concepto','Tipo','Fecha','Proveedor','N.º de proveedor SAP','Contacto','Correo del contacto','N.º de solicitud','N.º de pedido','Importe sin IVA','Estado','Justificación','Actuación realizada','Resultado','Fecha de solicitud','Fecha de pedido','Fecha de finalización','Tipo de gasto','Actuación visible','Foto anterior','Foto posterior','Observaciones'],...improvementRows.map(r=>[r.name||'',r.category||'',r.date||'',r.provider||'',r.supplierNumber||'',r.contactName||'',r.contactEmail||'',r.requestNumber||r.request||'',r.orderNumber||'',formatMoneyValue(r.amount)||'',r.status||'Necesidad detectada',r.justification||'',r.action||'',r.result||'',r.requestDate||'',r.orderDate||'',r.completionDate||'',r.expenseType||'',r.visible?'Sí':'No',r.beforeUrl||'',r.afterUrl||'',r.observations||''])];
  const providers=[['Proveedor','N.º SAP','Actividad del proveedor','Contacto','Gestión con el contacto','Teléfono','Correo electrónico'],...providerDirectoryRows().flatMap(row=>{const contacts=purchaseProviderContacts(row.name);if(!contacts.length)return [[row.name||'',row.supplierNumber||'',row.description||providerDescription(row.name)||'','','','','']];return contacts.map(contact=>[row.name||'',row.supplierNumber||'',row.description||providerDescription(row.name)||'',contact.name||'',contact.role||'',contact.phone||'',contact.email||''])})];
  const directory=[directoryHeaders.length?directoryHeaders:['Customer','Search term 1','Search term 2','Plnt','Name 1','Name 2','Street','Calle 4','Código postal','City','Teléfono','Sold-to','Ship-to','Payer','Bill-to','MSDS','ZP Primary Sales Person','Name of Primary Sales Person','Sec.Sales Person','ZS Name of Sec. Sales Person','Global Acc Manager','ZG Name of Global Acct Mgr','Accouts Receivable','ZR Name of Accounts Receivable','Cust.Service Rep','AGENTE/PLANTA Name of Customer Service Rep','Cust Risk','N.I.F. comunitario','Ord Block Description','Incoterms'],...directoryRows];
  const templates=[['Plantilla','Enlace'],...templateRows.map(r=>[r.name||'',r.url||''])];
  const workbook=XLSX.utils.book_new();
  [
    ['Centro',center],
    ['Mis pendientes',pending],
    ['Pendientes clientes',clients],
    ['Procedimientos',procedures],
    ['Proveedores',providers],
    ['Compras y mejoras',improvements],
    ['Plantillas',templates],
    ['Directorio',directory]
  ].forEach(([name,rows])=>{
    const sheet=XLSX.utils.aoa_to_sheet(rows);
    sheet['!freeze']={xSplit:0,ySplit:1};
    sheet['!autofilter']={ref:XLSX.utils.encode_range({s:{r:0,c:0},e:{r:Math.max(rows.length-1,0),c:rows[0].length-1}})};
    sheet['!cols']=rows[0].map((header,index)=>({wch:Math.min(Math.max(String(header).length+3,...rows.slice(1,Math.min(rows.length,20)).map(row=>String(row[index]||'').length+1)),42)}));
    XLSX.utils.book_append_sheet(workbook,sheet,name);
  });
  const stamp=new Date().toISOString().slice(0,10);
  XLSX.writeFile(workbook,`Aroa_Gestion_Fuenlabrada_${stamp}.xlsx`);
  showSyncToast('Copia Excel descargada');
  }catch(error){
    console.error('No se ha podido generar la descarga Excel',error);
    showSyncToast('No se ha podido generar el Excel. Vuelve a intentarlo');
  }
}
document.querySelector('#download-workbook')?.addEventListener('click',exportCurrentWorkbook);

// Estado de sincronización visible y verificable para evitar trabajar con una copia antigua.
let lastSuccessfulSyncAt=null;
function markSyncSuccess(source='Firebase'){
  document.body.dataset.sync='ok';
  lastSuccessfulSyncAt=new Date();
  const time=lastSuccessfulSyncAt.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
  if($('sync-label'))$('sync-label').textContent=`${source} · sincronizado`;
  if($('top-sync-time'))$('top-sync-time').textContent=`Última comprobación: ${time}`;
  if($('sync-time'))$('sync-time').textContent=`Última comprobación: ${time}`;
}
function markSyncFailure(){
  document.body.dataset.sync='error';
  if($('sync-label'))$('sync-label').textContent='Firebase · revisar conexión';
  if($('top-sync-time'))$('top-sync-time').textContent='No se ha confirmado el último guardado';
  if($('sync-time'))$('sync-time').textContent='No se ha confirmado el último guardado';
}
function renderSimpleCenterSummary(){const panel=$('center-metrics');if(!panel)return;const overdue=centerRows.filter(isOverdue).length,soon=centerRows.filter(r=>dueTone(r)==='row-soon').length;panel.innerHTML=metric('Vencidas',overdue,'Revisiones fuera de plazo',true)+metric('Próximas',soon,'Dentro de 30 días')}
function separateCenterFilters(){const mode=$('center-view-mode');if(mode)mode.remove();const status=$('center-status');if(status){status.classList.remove('status-source');status.setAttribute('aria-label','Estado');status.innerHTML='<option value="all">Estado: Todos</option><option value="open">Estado: Pendientes</option><option value="process">Estado: En curso</option><option value="done">Estado: Realizadas</option>';status.value='all'}let dates=$('center-date-filter');if(!dates){dates=document.createElement('select');dates.id='center-date-filter';dates.innerHTML='<option value="all">Fecha: Todas</option><option value="overdue">Fecha: Vencidas</option><option value="soon">Fecha: Próximas</option><option value="nodate">Fecha: Sin fecha</option>';status?.parentNode?.insertBefore(dates,status)}dates.classList.remove('status-source');dates.setAttribute('aria-label','Fecha');dates.onchange=()=>setCenterDateFilter(dates.value);if(status)status.onchange=()=>{window.centerQuickFilter=null;renderCenter();if(typeof saveViewFilters==='function')saveViewFilters('center')};const style=document.createElement('style');style.textContent='.status-source{position:absolute!important;opacity:0!important;width:1px!important;height:1px!important;pointer-events:none!important}.metric-grid{grid-template-columns:repeat(2,1fr)!important}@media(max-width:620px){.metric-grid{grid-template-columns:1fr!important}}';document.head.appendChild(style);renderSimpleCenterSummary()}
separateCenterFilters();
const centerProcessFilter=$('center-status')?.querySelector('option[value="process"]');if(centerProcessFilter)centerProcessFilter.textContent='Estado: En curso';const centerProcessEditor=$('edit-status')?.querySelector('option[value="process"]');if(centerProcessEditor)centerProcessEditor.textContent='En curso';
// Conserva la categoría elegida aunque la vista se redibuje al sincronizar o filtrar.

document.querySelector('#pending-metrics')?.remove();
function ensurePendingControls(){const view=$('pending-view'),toolbar=view?.querySelector('.toolbar');if(!view||!toolbar)return;const peopleTabs=$('people-tabs');if(peopleTabs){peopleTabs.hidden=true;peopleTabs.setAttribute('aria-hidden','true');peopleTabs.innerHTML=''}let person=$('pending-person');if(!person){person=document.createElement('select');person.id='pending-person';person.setAttribute('aria-label','Persona o empresa');toolbar.insertBefore(person,toolbar.querySelector('#pending-priority')||null);person.addEventListener('change',event=>{window.person=event.target.value;renderPending()})}let sort=$('pending-sort');if(!sort){sort=document.createElement('select');sort.id='pending-sort';sort.setAttribute('aria-label','Ordenar seguimientos');sort.innerHTML='<option value="person">Ordenar: Persona</option><option value="priority">Ordenar: Prioridad</option><option value="date">Ordenar: Fecha objetivo</option>';toolbar.insertBefore(sort,toolbar.querySelector('[data-pending-reset]')||null);sort.addEventListener('change',renderPending)}const status=$('pending-status');if(status){const selectedStatus=status.value||'PENDIENTE';status.innerHTML='<option value="all">Todos los estados</option><option value="PENDIENTE">Pendientes</option><option value="EN PROCESO">En curso</option><option value="REALIZADO">Realizadas</option>';status.value=selectedStatus;status.setAttribute('aria-label','Estado')}view.querySelectorAll('.panel-heading p').forEach(node=>{if(/^Fuentes:/i.test(node.textContent||''))node.remove()});if(!toolbar.querySelector('[data-pending-reset]')){const button=document.createElement('button');button.type='button';button.className='secondary filter-reset';button.dataset.pendingReset='true';button.textContent='Limpiar filtros';button.addEventListener('click',resetPendingFilters);toolbar.appendChild(button)}}



function renderPending(){
  ensurePendingControls();refreshPendingPersonSelect();
  const table=$('pending-table');
  if(!table)return;
  const peopleTabs=$('people-tabs');
  if(peopleTabs){peopleTabs.hidden=true;peopleTabs.setAttribute('aria-hidden','true');peopleTabs.innerHTML=''}
  const statusSelect=$('pending-status');
  if(statusSelect){const selectedStatus=statusSelect.value||'PENDIENTE';statusSelect.innerHTML='<option value="all">Todos los estados</option><option value="PENDIENTE">Pendientes</option><option value="EN PROCESO">En curso</option><option value="REALIZADO">Realizadas</option>';statusSelect.value=selectedStatus}
  const q=String($('pending-search')?.value||'').trim().toLocaleLowerCase('es');
  const person=$('pending-person')?.value||window.person||'all';
  const priority=$('pending-priority')?.value||'all';
  const state=$('pending-status')?.value||'all';
  window.person=person;
  const rows=pendingRows.filter(r=>(person==='all'||String(r.person||'')===person)&&(priority==='all'||r.priority===priority)&&(state==='all'||r.status===state)&&[r.person,r.text,r.priority,r.date,r.comments].join(' ').toLocaleLowerCase('es').includes(q));
  const sortMode=$('pending-sort')?.value||'person';
  const priorityRank={ALTA:0,NORMAL:1};
  rows.sort((a,b)=>{if(sortMode==='priority')return (priorityRank[a.priority]??9)-(priorityRank[b.priority]??9)||String(a.person||'').localeCompare(String(b.person||''),'es');if(sortMode==='date'){const parse=v=>{const m=String(v||'').match(/(\d{2})\/(\d{2})\/(\d{4})/);return m?new Date(`${m[3]}-${m[2]}-${m[1]}`).getTime():Number.MAX_SAFE_INTEGER};return parse(a.date)-parse(b.date)||String(a.person||'').localeCompare(String(b.person||''),'es')}return String(a.person||'').localeCompare(String(b.person||''),'es')||String(a.date||'').localeCompare(String(b.date||''),'es')});
  table.innerHTML=rows.length?rows.map(r=>{
    const i=pendingRows.indexOf(r);
    const status=r.status==='REALIZADO'?'<span class="status done">REALIZADO</span>':r.status==='EN PROCESO'?'<span class="status process">EN CURSO</span>':'<span class="status open">PENDIENTE</span>';
    return `<tr class="group-colored" style="${groupColorStyle(r.person)}"><td>${status}</td><td>${htmlEscape(r.text||'')}</td><td><strong class="group-label">${htmlEscape(r.person||'Sin asignar')}</strong></td><td><span class="priority ${r.priority==='ALTA'?'priority-high':''}">${htmlEscape(r.priority||'NORMAL')}</span></td><td class="date">${htmlEscape(r.date||'Sin fecha')}</td><td class="date">${htmlEscape(r.updated||'Sin fecha')}</td><td>${htmlEscape(r.comments||'Sin comentarios')}</td><td><button type="button" class="edit-btn" onclick="openPendingEditor(${i})">Editar</button></td></tr>`;
  }).join(''):'<tr><td colspan="8" class="empty">No hay resultados con estos filtros.</td></tr>';
  if($('pending-heading'))$('pending-heading').textContent=person==='all'?'Toda la agenda':`Agenda con ${person}`;
  let summary=$('pending-filter-summary');if(!summary){summary=document.createElement('span');summary.id='pending-filter-summary';summary.className='filter-summary';$('pending-heading')?.parentElement?.appendChild(summary)}
  const active=[];if(person!=='all')active.push(person);if(priority!=='all')active.push(priority==='ALTA'?'Prioridad alta':'Prioridad normal');if(state!=='all')active.push(state==='PENDIENTE'?'Pendientes':state==='REALIZADO'?'Realizadas':'En curso');summary.textContent=active.length?`Filtrado: ${active.join(' · ')}`:'Mostrando todos los estados';
  if($('pending-count'))$('pending-count').textContent=`${rows.length} registros`;
  if($('pending-hero-summary'))$('pending-hero-summary').textContent=`· ${rows.length} registros${pendingRows.filter(row=>row.status==='PENDIENTE').length?` · ${pendingRows.filter(row=>row.status==='PENDIENTE').length} pendientes`:''}`;
}

function refreshPendingPersonSelect(){
 const select=$('pending-person');if(!select)return;
 const selected=window.person||'all';
 const people=[...new Set(pendingRows.map(r=>r.person).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
 select.innerHTML='<option value="all">Todas las personas</option>'+people.map(p=>`<option value="${htmlEscape(p)}">${htmlEscape(p)}</option>`).join('');
 select.value=people.includes(selected)?selected:'all';window.person=select.value;
}
function resetPendingFilters(){window.person='all';$('pending-search').value='';$('pending-priority').value='all';$('pending-status').value='all';if($('pending-person'))$('pending-person').value='all';if($('pending-sort'))$('pending-sort').value='person';renderPending();saveViewFilters('pending')}
function resetCenterFilters(){
 $('center-search').value='';$('center-category').value='all';$('center-status').value='all';
 if($('center-date-filter'))$('center-date-filter').value='all';if($('center-evidence-filter'))$('center-evidence-filter').value='all';window.centerQuickFilter=null;renderCenter();if(typeof saveViewFilters==='function')saveViewFilters('center');
}
function centerHasEvidence(row){return centerEvidenceItems(row).length>0}
function centerEvidenceLink(row){
 const items=centerEvidenceItems(row);
 const missing='<span class="center-evidence-link evidence-missing" role="img" aria-label="Sin evidencia" title="Sin evidencia">▤</span>';
 if(!items.length)return missing;
 return items.map((item,index)=>`<a class="center-evidence-link" href="${htmlEscape(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir evidencia: ${htmlEscape(item.name||`Evidencia ${index+1}`)}" title="${htmlEscape(item.name||`Evidencia ${index+1}`)}">▤</a>`).join('');
}
function renderCenter(){
 const category=canonicalCategory($('center-category')?.value)||'all';
 const cats=[...new Set(centerRows.map(r=>canonicalCategory(r.category)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
 const select=$('center-category');
 select.innerHTML='<option value="all">Todas las categorías</option>'+cats.map(c=>`<option value="${htmlEscape(c)}">${htmlEscape(c)}</option>`).join('');
 select.value=cats.includes(category)?category:'all';
 const q=($('center-search')?.value||'').trim().toLocaleLowerCase('es');
 const state=$('center-status')?.value||'all',date=$('center-date-filter')?.value||'all',evidence=$('center-evidence-filter')?.value||'all';
 const rows=centerRows.filter(r=>(select.value==='all'||canonicalCategory(r.category)===select.value)&&(state==='all'||effectiveStatus(r)===state)&&(evidence==='all'||evidence==='with'&&centerHasEvidence(r)||evidence==='without'&&!centerHasEvidence(r))&&[r.activity,r.category,r.frequency,r.last,r.next,r.owner,r.type,r.provider,r.action].join(' ').toLocaleLowerCase('es').includes(q)&&
 (date==='all'||date==='overdue'&&isOverdue(r)||date==='soon'&&dueTone(r)==='row-soon'||date==='nodate'&&!r.next||date==='dated'&&!!r.next)).sort((a,b)=>{const av=sortValue(a,'next'),bv=sortValue(b,'next');return av>bv?1:av<bv?-1:0});
 $('center-table').innerHTML=rows.length?rows.map(r=>`<tr class="${dueTone(r)}"><td>${htmlEscape(r.activity)}</td><td>${htmlEscape(canonicalCategory(r.category))}</td><td>${htmlEscape(displayFrequency(r.frequency))}</td><td><span class="maintenance-pill ${String(r.type||'').toLowerCase()}">${htmlEscape(r.type==='EXTERNO'?'EXTERNO':r.type==='INTERNO'?'INTERNO':'Sin indicar')}</span>${r.type==='EXTERNO'&&r.provider?`<small class="provider-name">${htmlEscape(canonicalProvider(r.provider))}</small>`:''}${r.type==="INTERNO"&&centerInternalContactName(r)?`<small class="provider-name">${htmlEscape(centerInternalContactName(r))}</small>`:""}</td><td class="date">${htmlEscape(displayDate(r.last)||'Sin fecha')}</td><td class="date">${htmlEscape(displayDate(r.next)||'Sin fecha')}${isOverdue(r)?' <span class="overdue-label">VENCIDA</span>':''}</td><td>${htmlEscape(canonicalOwner(r.owner)||'Sin asignar')}</td><td>${statusTag(effectiveStatus(r))}</td><td>${htmlEscape(r.action||'Sin comentarios')}</td><td><div class="center-row-actions"><button class="edit-btn" onclick="openCenterEditor(${centerRows.indexOf(r)})">Editar</button>${centerEvidenceLink(r)}</div></td></tr>`).join(''):'<tr><td colspan="10" class="empty">No hay resultados con estos filtros.</td></tr>';
 $('center-count').textContent=`${rows.length} registros`;
}
function centerInternalContactName(row){return (providerContactsByName[INTERNAL_CONTACTS_KEY]||[]).find(contact=>contact.id===row.providerContactId)?.name||""}
function refreshKURROMetrics(){renderSimpleCenterSummary()}
let dataLoadInFlight=null;
async function refreshKURROFromFirebase(silent=false){
 if(DEMO_MODE||window.TABLET_MODE)return false;
 if(!firebaseUser||editorBusy||directoryImportBusy||kurroRefreshInFlight||document.querySelector('.modal.open'))return false;
 const now=Date.now();
 if(silent&&now-lastSilentKurroCheck<15000)return true;
 if(silent)lastSilentKurroCheck=now;
 kurroRefreshInFlight=true;
 try{let ok=await loadRemoteData();if(ok)await ensureEvidenceTestLine();if($('directory-view')?.classList.contains('active-view')){if(!silent)directoryLoaded=false;ok=await loadDirectoryFromFirebase()&&ok}if(!silent&&ok)showSyncToast('Datos actualizados desde Firebase');return ok}finally{kurroRefreshInFlight=false}
}
try{init();ensureClientControls();ensurePendingControls()}catch(error){console.error('No se pudo preparar una vista inicial',error)}
$('pending-person').addEventListener('change',event=>{window.person=event.target.value;renderPending()});
$('client-filter-client').addEventListener('change',renderClients);
$('center-date-filter').addEventListener('change',renderCenter);
$('center-evidence-filter')?.addEventListener('change',()=>{renderCenter();saveViewFilters('center')});
$('center-sort')?.remove();
 if(!window.TABLET_MODE){renderCenter();renderPending();renderClients();renderCases();renderApplications();renderTemplates();renderWorkPermits();renderProcedures();renderImprovements()}
startFirebaseRest();
function init(){
 window.person='all';
 const accountLabelObserver=new MutationObserver(()=>{const account=$('firebase-auth-open');if(account&&account.textContent!=='Cuenta')account.textContent='Cuenta'});
 accountLabelObserver.observe(document.body,{childList:true,subtree:true});
 document.querySelectorAll('.nav-item').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.nav-item').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-current',b===button?'page':'false')});
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active-view',v.id===button.dataset.view+'-view'));
  $('page-title').textContent={center:'Control del centro',templates:'Plantillas',workPermits:'Permisos de trabajo',procedures:'Procedimientos',training:'Matriz de formación',pending:'Agenda de trabajo',clients:'Gestiones con clientes',cases:'Casos y acciones',presence:'Registro de presencia',directory:'Directorio',improvements:'Compras y mejoras',analysis:'Análisis económico'}[button.dataset.view];
  if(button.dataset.view==='directory')loadDirectoryFromFirebase();if(button.dataset.view==='providers')renderProviders();if(button.dataset.view==='applications')renderApplications();if(button.dataset.view==='training')renderTraining();
 }));
 ['center-search','center-category','center-status'].forEach(id=>$(id)?.addEventListener('input',()=>{renderCenter();saveViewFilters('center')}));
 ['pending-search','pending-priority','pending-status'].forEach(id=>$(id)?.addEventListener('input',()=>{renderPending();saveViewFilters('pending')}));
 ['client-search','client-filter-client','client-priority','client-status'].forEach(id=>$(id)?.addEventListener('input',()=>{renderClients();saveViewFilters('clients')}));
 document.addEventListener('change',event=>{if(event.target?.id==='pending-person'||event.target?.id==='pending-sort')saveViewFilters('pending')});
 ['analysis-year-filter','analysis-category-filter','analysis-status-filter','analysis-expense-filter','analysis-period-mode'].forEach(id=>$(id)?.addEventListener('change',renderEconomicAnalysis));
 $('analysis-clear-filters')?.addEventListener('click',()=>{['analysis-year-filter','analysis-category-filter','analysis-status-filter','analysis-expense-filter'].forEach(id=>{const node=$(id);if(node)node.value='all'});renderEconomicAnalysis()});
 if(EVIDENCE_ENABLED)ensureEvidenceControls();
 if(EVIDENCE_ENABLED)document.addEventListener('click',event=>{if(!$('center-editor')?.classList.contains('open'))return;const target=event.target?.closest?.('.edit-btn,[data-new-center]');if(!target)return;if(centerEditorIndex<0)window.pendingEvidenceMetadata=null;showEvidence(centerEditorIndex>=0?centerRows[centerEditorIndex]?.evidence:null)});
 if(EVIDENCE_ENABLED)document.addEventListener('click',async event=>{const link=event.target?.closest?.('#edit-evidence-view');if(!link||link.hidden)return;event.preventDefault();const popup=window.open('about:blank','_blank');try{const url=new URL(link.href);const prefix=`/v0/b/${FIREBASE_CONFIG.storageBucket}/o/`;if(url.hostname!=='firebasestorage.googleapis.com'||!url.pathname.startsWith(prefix))throw new Error();const response=await fetch(url.href,{headers:{Authorization:'Bearer '+restIdToken}});if(!response.ok)throw new Error();const blob=await response.blob();const objectUrl=URL.createObjectURL(blob);if(popup&&!popup.closed)popup.location.href=objectUrl;else window.location.href=objectUrl;setTimeout(()=>URL.revokeObjectURL(objectUrl),60000)}catch(error){if(popup&&!popup.closed)popup.close();showSyncToast('No se ha podido abrir la evidencia. Comprueba la sesión.')}});
 restoreViewFilters('center');restoreViewFilters('pending');restoreViewFilters('clients');restoreViewFilters('cases');
 $('pending-status').value='all';
 window.person=$('pending-person')?.value||'all';
 if(!window.TABLET_MODE){renderCenter();renderPending();renderClients();renderCases();renderApplications();renderTemplates();renderWorkPermits();renderProcedures();renderTraining();renderProviders();renderImprovements();renderDirectory()}
}

// Allocate colors from the complete canonical list, consistently on every device.
function groupColorStyle(name){
 const key=String(name||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('es');
 if(!key)return '--group-bg:#f4f6f7;--group-accent:#687980;--group-chip:#e8edef';
 const names=[...new Set([...pendingRows.map(r=>r.person),...clientRows.map(r=>r.client)]
  .map(v=>String(v||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('es')).filter(Boolean))].sort();
 const assigned=Object.fromEntries(names.map((name,index)=>[name,index]));
 const hues=[210,25,145,280,48,180,335,245,85,0,305,165];
 const index=assigned[key]??0,hue=hues[index%hues.length];
 const light=89-Math.floor(index/hues.length)%3*4;
 return `--group-bg:hsl(${hue} 65% ${light}%);--group-accent:hsl(${hue} 68% 32%);--group-chip:hsl(${hue} 65% 80%)`;
}

let templateEditorIndex=-1;
function renderTemplates(){
 const query=String($('template-search')?.value||'').trim().toLocaleLowerCase('es');
 const rows=templateRows.filter(row=>String(row.name||'').toLocaleLowerCase('es').includes(query));
 const body=$('template-table'); if(!body)return;
 body.innerHTML=rows.length?rows.map(row=>{const index=templateRows.indexOf(row);return `<article class="template-card" role="listitem"><div class="template-card-icon" aria-hidden="true">▤</div><div class="template-card-content"><h4>${htmlEscape(row.name||'Sin nombre')}</h4><div class="template-card-actions">${row.url?`<a class="center-evidence-link template-open-link" href="${htmlEscape(row.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir plantilla para descargar o imprimir" title="Abrir plantilla para descargar o imprimir">⇩</a>`:'<span class="center-evidence-link evidence-missing" role="img" aria-label="Enlace pendiente" title="Enlace pendiente">⇩</span>'}<button class="edit-btn" type="button" onclick="openTemplateEditor(${index})">Editar</button></div></div></article>`}).join(''):'<div class="empty template-empty">No hay plantillas que coincidan con la búsqueda.</div>';
 $('template-count').textContent=`${rows.length} plantillas`;
 if($('template-hero-summary'))$('template-hero-summary').textContent=`· ${rows.length} disponibles`;
}
function openTemplateEditor(index=-1){templateEditorIndex=index;const row=index<0?{}:templateRows[index]||{};$('template-edit-name').value=row.name||'';$('template-edit-url').value=row.url||'';$('template-editor-title').textContent=index<0?'Nueva plantilla':'Editar plantilla';$('delete-template-editor').hidden=index<0;$('template-editor').classList.add('open');$('template-editor').setAttribute('aria-hidden','false');$('template-edit-name').focus()}
function closeTemplateEditor(){if(!$('template-editor'))return;$('template-editor').classList.remove('open');$('template-editor').setAttribute('aria-hidden','true');templateEditorIndex=-1}
async function saveTemplateEditor(){
 if(!firebaseUser||!appRevision){showSyncToast('Actualiza los datos de Firebase antes de guardar.');return}
 const name=$('template-edit-name').value.trim(),url=$('template-edit-url').value.trim();
 if(!name){showSyncToast('Escribe el nombre de la plantilla.');return}
 if(url){try{if(new URL(url).protocol!=='https:')throw new Error()}catch{showSyncToast('Añade un enlace HTTPS válido de SharePoint.');return}}
 const next=structuredClone(templateRows);const item={id:templateEditorIndex<0?crypto.randomUUID():(next[templateEditorIndex]?.id||crypto.randomUUID()),name,url};if(templateEditorIndex<0)next.push(item);else next[templateEditorIndex]=item;
 const payload=structuredClone(appDocument);payload.templates=next;payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();
 try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);closeTemplateEditor();showSyncToast('Plantilla guardada')}catch(error){showSyncToast(error.message==='CONFLICT'?'Los datos han cambiado. Pulsa Actualizar e inténtalo de nuevo.':'No se ha podido guardar la plantilla.')}
}
async function deleteTemplateEditor(){if(templateEditorIndex<0||!confirm('¿Quieres eliminar esta plantilla?'))return;const next=templateRows.filter((_,index)=>index!==templateEditorIndex);const payload=structuredClone(appDocument);payload.templates=next;payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);closeTemplateEditor();showSyncToast('Plantilla eliminada')}catch(error){showSyncToast('No se ha podido eliminar la plantilla.')}}
document.querySelector('[data-new-template]')?.addEventListener('click',()=>openTemplateEditor());document.querySelectorAll('[data-close-template]').forEach(button=>button.addEventListener('click',closeTemplateEditor));$('save-template-editor')?.addEventListener('click',saveTemplateEditor);$('delete-template-editor')?.addEventListener('click',deleteTemplateEditor);$('template-search')?.addEventListener('input',renderTemplates);$('template-clear-search')?.addEventListener('click',()=>{$('template-search').value='';renderTemplates()});

let workPermitEditorIndex=-1;
function renderWorkPermits(){
 const query=String($('work-permit-search')?.value||'').trim().toLocaleLowerCase('es');
 const rows=workPermitRows.filter(row=>String(row.name||'').toLocaleLowerCase('es').includes(query));
 const body=$('work-permit-table'); if(!body)return;
 body.innerHTML=rows.length?rows.map(row=>{const index=workPermitRows.indexOf(row);return `<article class="template-card" role="listitem"><div class="template-card-icon" aria-hidden="true">🦺</div><div class="template-card-content"><h4>${htmlEscape(row.name||'Sin nombre')}</h4><div class="template-card-actions">${row.url?`<a class="center-evidence-link template-open-link" href="${htmlEscape(row.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir permiso de trabajo" title="Abrir permiso de trabajo">⇩</a>`:'<span class="center-evidence-link evidence-missing" role="img" aria-label="Enlace pendiente" title="Enlace pendiente">⇩</span>'}<button class="edit-btn" type="button" onclick="openWorkPermitEditor(${index})">Editar</button></div></div></article>`}).join(''):'<div class="empty template-empty">No hay permisos ni checklists que coincidan con la búsqueda.</div>';
 $('work-permit-count').textContent=`${rows.length} documentos`;
 if($('work-permit-hero-summary'))$('work-permit-hero-summary').textContent=`· ${rows.length} disponibles`;
}
function openWorkPermitEditor(index=-1){workPermitEditorIndex=index;const row=index<0?{}:workPermitRows[index]||{};$('work-permit-edit-name').value=row.name||'';$('work-permit-edit-url').value=row.url||'';$('work-permit-editor-title').textContent=index<0?'Nuevo permiso de trabajo':'Editar permiso de trabajo';$('delete-work-permit-editor').hidden=index<0;$('work-permit-editor').classList.add('open');$('work-permit-editor').setAttribute('aria-hidden','false');$('work-permit-edit-name').focus()}
function closeWorkPermitEditor(){if(!$('work-permit-editor'))return;$('work-permit-editor').classList.remove('open');$('work-permit-editor').setAttribute('aria-hidden','true');workPermitEditorIndex=-1}
async function saveWorkPermitEditor(){
 if(!firebaseUser||!appRevision){showSyncToast('Actualiza los datos de Firebase antes de guardar.');return}
 const name=$('work-permit-edit-name').value.trim(),url=$('work-permit-edit-url').value.trim();
 if(!name){showSyncToast('Escribe el nombre del permiso o checklist.');return}
 if(url){try{if(new URL(url).protocol!=='https:')throw new Error()}catch{showSyncToast('Añade un enlace HTTPS válido de SharePoint.');return}}
 const next=structuredClone(workPermitRows);const item={id:workPermitEditorIndex<0?crypto.randomUUID():(next[workPermitEditorIndex]?.id||crypto.randomUUID()),name,url};if(workPermitEditorIndex<0)next.push(item);else next[workPermitEditorIndex]=item;
 const payload=structuredClone(appDocument);payload.workPermits=next;payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();
 try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);closeWorkPermitEditor();showSyncToast('Permiso de trabajo guardado')}catch(error){showSyncToast(error.message==='CONFLICT'?'Los datos han cambiado. Pulsa Actualizar e inténtalo de nuevo.':'No se ha podido guardar el permiso de trabajo.')}
}
async function deleteWorkPermitEditor(){if(workPermitEditorIndex<0||!confirm('¿Quieres eliminar este permiso de trabajo?'))return;const next=workPermitRows.filter((_,index)=>index!==workPermitEditorIndex);const payload=structuredClone(appDocument);payload.workPermits=next;payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);closeWorkPermitEditor();showSyncToast('Permiso de trabajo eliminado')}catch(error){showSyncToast('No se ha podido eliminar el permiso de trabajo.')}}
document.querySelector('[data-new-work-permit]')?.addEventListener('click',()=>openWorkPermitEditor());document.querySelectorAll('[data-close-work-permit]').forEach(button=>button.addEventListener('click',closeWorkPermitEditor));$('save-work-permit-editor')?.addEventListener('click',saveWorkPermitEditor);$('delete-work-permit-editor')?.addEventListener('click',deleteWorkPermitEditor);$('work-permit-search')?.addEventListener('input',renderWorkPermits);$('work-permit-clear-search')?.addEventListener('click',()=>{$('work-permit-search').value='';renderWorkPermits()});

let procedureEditorIndex=-1;
function procedureStatusClass(status){return {'Implementado':'done','Aceptado':'process','Enviado':'process','En proceso':'process','Pendiente':'open'}[status]||'open'}
let improvementEditorIndex=-1;
function improvementStatusClass(status){return {'Necesidad detectada':'open','Presupuesto solicitado':'process','Presupuesto recibido':'process','Solicitud creada':'process','Pendiente de aprobación':'process','Pedido emitido':'process','En ejecución':'process','Finalizado':'done','Descartado':'done'}[status]||'open'}
function improvementRequestLabel(row){const request=row.requestNumber||row.request||'',order=row.orderNumber||'';return [request,order].filter(Boolean).join(' · ')||'Sin tramitar'}
function improvementAmount(value){return formatMoneyValue(value)||'Sin indicar'}
function renderImprovements(){
 const query=String($('improvement-search')?.value||'').trim().toLocaleLowerCase('es'),category=$('improvement-category-filter')?.value||'all',filter=$('improvement-status-filter')?.value||'all',year=$('improvement-year-filter')?.value||'all',providerFilter=$('improvement-provider-filter')?.value||'all';
 const categories=[...new Set(improvementRows.map(row=>String(row.category||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es',{sensitivity:'base'}));
 const categorySelect=$('improvement-category-filter');if(categorySelect){const current=categorySelect.value;categorySelect.innerHTML='<option value="all">Todas las categorías</option>'+categories.map(item=>`<option value="${htmlEscape(item)}">${htmlEscape(item)}</option>`).join('');categorySelect.value=categories.includes(current)?current:'all'}
 const years=[...new Set(improvementRows.map(row=>String(row.orderDate||row.date||'').match(/(?:^|\/)(\d{4})$/)?.[1]).filter(Boolean))].sort((a,b)=>Number(b)-Number(a));
 const yearSelect=$('improvement-year-filter');if(yearSelect){const current=yearSelect.value;yearSelect.innerHTML='<option value="all">Todos los años</option>'+years.map(item=>`<option value="${item}">${item}</option>`).join('');yearSelect.value=years.includes(current)?current:'all'}
 const providers=[...new Set(improvementRows.map(row=>canonicalProvider(row.provider)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es',{sensitivity:'base'}));const providerSelect=$('improvement-provider-filter');if(providerSelect){const current=providerSelect.value;providerSelect.innerHTML='<option value="all">Todos los proveedores</option>'+providers.map(item=>`<option value="${htmlEscape(item)}">${htmlEscape(item)}</option>`).join('');providerSelect.value=providers.includes(current)?current:'all'}
 const rows=improvementRows.filter(row=>(category==='all'||String(row.category||'').trim()===category)&&(filter==='all'||String(row.status||'Necesidad detectada')===filter)&&(year==='all'||String(row.orderDate||row.date||'').endsWith(`/${year}`))&&(providerFilter==='all'||canonicalProvider(row.provider)===canonicalProvider(providerFilter))&&[row.name,row.category,row.expenseType,row.orderDate,row.date,row.provider,row.supplierNumber,row.contactName,row.contactEmail,row.requestNumber,row.request,row.orderNumber,row.amount,row.status,row.justification,row.action,row.result,row.observations].join(' ').toLocaleLowerCase('es').includes(query)).sort((a,b)=>{const ad=String(a.orderDate||a.date||'').trim(),bd=String(b.orderDate||b.date||'').trim(),parseDate=value=>{const m=value.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);return m?new Date(Number(m[3]),Number(m[2])-1,Number(m[1])).getTime():0},at=parseDate(ad),bt=parseDate(bd);if(!at&&!bt)return 0;if(!at)return 1;if(!bt)return -1;if(bt!==at)return bt-at;const ao=String(a.orderNumber||'').trim(),bo=String(b.orderNumber||'').trim();if(!ao&&!bo)return 0;if(!bo&&!ao)return 0;if(!ao)return 1;if(!bo)return -1;const an=Number(ao),bn=Number(bo);return Number.isFinite(an)&&Number.isFinite(bn)?bn-an:bo.localeCompare(ao,'es',{numeric:true,sensitivity:'base'})});
 const body=$('improvement-table');if(!body)return;
  body.innerHTML=rows.length?rows.map(row=>{const index=improvementRows.indexOf(row),supplier=String(row.supplierNumber||'').trim(),request=String(row.requestNumber||row.request||'').trim(),order=String(row.orderNumber||'').trim(),copyCell=(value,label)=>value?`<span class="copyable copyable-id" role="button" tabindex="0" data-copy-value="${htmlEscape(value)}" aria-label="Copiar ${label}" title="Copiar ${label}">${htmlEscape(value)}</span>`:'',photos=row.visible?[row.beforeUrl?`<a class="evidence-link evidence-present" href="${htmlEscape(row.beforeUrl)}" target="_blank" rel="noopener">Antes</a>`:'<span class="evidence-link evidence-missing" role="img" aria-label="Falta enlace de foto anterior">Antes</span>',row.afterUrl?`<a class="evidence-link evidence-present" href="${htmlEscape(row.afterUrl)}" target="_blank" rel="noopener">Después</a>`:'<span class="evidence-link evidence-missing" role="img" aria-label="Falta enlace de foto posterior">Después</span>'].join(' '):'',docs=[['PRES',row.budgetUrl],['ALB',row.deliveryNoteUrl],['FAC',row.invoiceUrl],['CERT',row.reportUrl]].map(([label,url])=>url?`<a class="evidence-link evidence-present" href="${htmlEscape(url)}" target="_blank" rel="noopener" title="Abrir ${label.toLowerCase()}">${label}</a>`:`<span class="evidence-link evidence-missing" role="img" aria-label="Falta enlace de ${label.toLowerCase()}" title="Falta enlace de ${label.toLowerCase()}">${label}</span>`).join(' ');return `<tr><td>${htmlEscape(row.name||'Sin indicar')}</td><td>${htmlEscape(row.category||'Sin indicar')}</td><td>${htmlEscape(row.expenseType||'Sin indicar')}</td><td class="date">${htmlEscape(row.orderDate||row.date||'Sin fecha')}</td><td class="copyable-cell">${copyCell(supplier,'el número de proveedor')}</td><td>${htmlEscape(canonicalProvider(row.provider)||'Sin indicar')}</td><td class="copyable-cell">${copyCell(request,'la solicitud')}</td><td class="copyable-cell">${copyCell(order,'el pedido')}</td><td>${htmlEscape(improvementAmount(row.amount))}</td><td><span class="status ${improvementStatusClass(row.status)}">${htmlEscape(row.status||'Necesidad detectada')}</span></td><td><button class="edit-btn" type="button" onclick="openImprovementEditor(${index})">Editar</button>${docs?`<div class="improvement-document-links">${docs}</div>`:''}${photos?`<div class="improvement-photo-links">${photos}</div>`:''}</td></tr>`}).join(''):'<tr><td colspan="11" class="empty">No hay registros que coincidan con los filtros.</td></tr>';
 body.querySelectorAll('[data-copy-value]').forEach(node=>{const copy=()=>copyImprovementValue(node.dataset.copyValue||'');node.addEventListener('click',copy);node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();copy()}})});
 $('improvement-count').textContent=`${rows.length} registros`;
 renderEconomicAnalysis();
}

function analysisAmount(value){return parseMoneyValue(value)||0}
function analysisDate(row){return String(row.orderDate||row.date||'').trim()}
function analysisYear(row){const match=analysisDate(row).match(/(\d{4})$/);return match?match[1]:'Sin año'}
function analysisCurrency(amount){return new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(amount||0)}
function renderAnalysisBars(nodeId,entries,total,emptyLabel){
 const node=$(nodeId);if(!node)return;
 if(!entries.length){node.innerHTML=`<p class="empty">${emptyLabel}</p>`;return}
 node.innerHTML=entries.slice(0,8).map(([label,value])=>{const percent=total?Math.max(3,(value/total)*100):0;return `<div class="analysis-bar-row"><div class="analysis-bar-label"><span>${htmlEscape(label)}</span><strong>${analysisCurrency(value)}</strong></div><div class="analysis-bar-track"><span class="analysis-bar-fill" style="width:${Math.min(100,percent)}%"></span></div></div>`}).join('');
}
function renderProviderAnalysisBars(entries,total,rows){
 const node=$('analysis-provider-chart');if(!node)return;
 if(!entries.length){node.innerHTML='<p class="empty">No hay proveedores para este filtro.</p>';return}
 const counts=new Map();rows.forEach(row=>{const label=String(row.provider||'Sin indicar').trim()||'Sin indicar';counts.set(label,(counts.get(label)||0)+1)});
 node.innerHTML=entries.slice(0,8).map(([label,value])=>{const percent=total?Math.max(3,(value/total)*100):0;const count=counts.get(label)||0;return `<div class="analysis-bar-row"><div class="analysis-bar-label"><button type="button" class="analysis-provider-link" data-provider-filter="${htmlEscape(label)}">${htmlEscape(label)}</button><strong>${analysisCurrency(value)} · ${count} registros</strong></div><div class="analysis-bar-track"><span class="analysis-bar-fill" style="width:${Math.min(100,percent)}%"></span></div></div>`}).join('');
 node.querySelectorAll('[data-provider-filter]').forEach(button=>button.addEventListener('click',()=>{const filter=$('improvement-provider-filter');if(filter){filter.value=button.dataset.providerFilter||'all';document.querySelector('[data-view="improvements"]')?.click();renderImprovements()}}));
}
function renderEconomicAnalysis(){
 const yearSelect=$('analysis-year-filter'),categorySelect=$('analysis-category-filter'),statusSelect=$('analysis-status-filter'),expenseSelect=$('analysis-expense-filter');
 if(!yearSelect||!categorySelect||!statusSelect||!expenseSelect)return;
 const years=[...new Set(improvementRows.map(analysisYear).filter(year=>year!=='Sin año'))].sort((a,b)=>Number(b)-Number(a));
 const categories=[...new Set(improvementRows.map(row=>String(row.category||'Sin categoría').trim()||'Sin categoría'))].sort((a,b)=>a.localeCompare(b,'es',{sensitivity:'base'}));
 const statuses=[...new Set(improvementRows.map(row=>String(row.status||'Necesidad detectada').trim()||'Necesidad detectada'))].sort((a,b)=>a.localeCompare(b,'es',{sensitivity:'base'}));
 const selected={year:yearSelect.value,category:categorySelect.value,status:statusSelect.value,expense:expenseSelect.value};
 yearSelect.innerHTML='<option value="all">Todos los años</option>'+years.map(year=>`<option value="${year}">${year}</option>`).join('');yearSelect.value=years.includes(selected.year)?selected.year:'all';
 categorySelect.innerHTML='<option value="all">Todas las categorías</option>'+categories.map(item=>`<option value="${htmlEscape(item)}">${htmlEscape(item)}</option>`).join('');categorySelect.value=categories.includes(selected.category)?selected.category:'all';
 statusSelect.innerHTML='<option value="all">Todos los estados</option>'+statuses.map(item=>`<option value="${htmlEscape(item)}">${htmlEscape(item)}</option>`).join('');statusSelect.value=statuses.includes(selected.status)?selected.status:'all';
 const filtered=improvementRows.filter(row=>{const rowYear=analysisYear(row),category=String(row.category||'Sin categoría').trim()||'Sin categoría',status=String(row.status||'Necesidad detectada').trim()||'Necesidad detectada',expense=String(row.expenseType||'Sin indicar').trim()||'Sin indicar';return (yearSelect.value==='all'||rowYear===yearSelect.value)&&(categorySelect.value==='all'||category===categorySelect.value)&&(statusSelect.value==='all'||status===statusSelect.value)&&(expenseSelect.value==='all'||expense.toLocaleLowerCase('es')===expenseSelect.value.toLocaleLowerCase('es'))});
 const total=filtered.reduce((sum,row)=>sum+analysisAmount(row.amount),0),fixed=filtered.filter(row=>String(row.expenseType||'').toLocaleLowerCase('es')==='fijo').reduce((sum,row)=>sum+analysisAmount(row.amount),0),extra=filtered.filter(row=>String(row.expenseType||'').toLocaleLowerCase('es')==='extra').reduce((sum,row)=>sum+analysisAmount(row.amount),0),finished=filtered.filter(row=>String(row.status||'').toLocaleLowerCase('es')==='finalizado').length,pending=filtered.filter(row=>!['finalizado','descartado'].includes(String(row.status||'').toLocaleLowerCase('es'))).length;
 const metrics=$('analysis-metrics');if(metrics)metrics.innerHTML=`<div class="metric"><span class="metric-label">Total filtrado</span><strong class="metric-value">${analysisCurrency(total)}</strong><small class="metric-note">${filtered.length} registros</small></div><div class="metric"><span class="metric-label">Gasto fijo</span><strong class="metric-value">${analysisCurrency(fixed)}</strong><small class="metric-note">Tipo fijo</small></div><div class="metric"><span class="metric-label">Gasto extra</span><strong class="metric-value">${analysisCurrency(extra)}</strong><small class="metric-note">Tipo extra</small></div><div class="metric"><span class="metric-label">Pendientes</span><strong class="metric-value">${pending}</strong><small class="metric-note">${finished} finalizadas</small></div>`;
 const aggregate=(key)=>{const map=new Map();filtered.forEach(row=>{const label=String(row[key]||'Sin indicar').trim()||'Sin indicar';map.set(label,(map.get(label)||0)+analysisAmount(row.amount))});return [...map.entries()].sort((a,b)=>b[1]-a[1])};
 const categoryEntries=aggregate('category');
 const palette=['#2f8069','#e47752','#6c8fbd','#c9a34e','#7c6db2','#4d9aa5','#d17a9c','#7c8d91'];
 const categoryNode=$('analysis-category-chart');
 if(categoryNode){if(!categoryEntries.length)categoryNode.innerHTML='<p class="empty">No hay importes para este filtro.</p>';else{let cursor=0;const stops=categoryEntries.slice(0,8).map(([label,value],i)=>{const start=cursor;cursor+=total?(value/total)*360:0;return `${palette[i%palette.length]} ${start}deg ${cursor}deg`}).join(',');categoryNode.innerHTML=`<div class="analysis-donut-wrap"><div class="analysis-donut" style="background:conic-gradient(${stops})"><span>${analysisCurrency(total)}</span></div><div class="analysis-legend">${categoryEntries.slice(0,8).map(([label,value],i)=>`<div><i style="background:${palette[i%palette.length]}"></i><span>${htmlEscape(label)}</span><strong>${analysisCurrency(value)} · ${Math.round(total?(value/total)*100:0)}%</strong></div>`).join('')}</div></div>`}}
 const selectedAnalysisYear=yearSelect.value,periodSelect=$('analysis-period-mode'),periodMode=periodSelect?.value||'extra';if(periodSelect){periodSelect.disabled=selectedAnalysisYear==='all';periodSelect.closest('.analysis-period-control')?.classList.toggle('is-hidden',selectedAnalysisYear==='all')}
 const yearTotals=new Map();filtered.forEach(row=>{const label=analysisYear(row);yearTotals.set(label,(yearTotals.get(label)||0)+analysisAmount(row.amount))});
 let periodEntries=[...yearTotals.entries()].sort((a,b)=>String(a[0]).localeCompare(String(b[0]))),periodEmpty='No hay años para este filtro.';
 const periodTitle=$('analysis-year-title'),periodSubtitle=$('analysis-year-subtitle');
 if(selectedAnalysisYear!=='all'){
  const monthNames=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const monthTotals=Array.from({length:12},(_,index)=>[monthNames[index],0]);
  const periodRows=periodMode==='total'?filtered:filtered.filter(row=>String(row.expenseType||'').toLocaleLowerCase('es')===(periodMode==='fixed'?'fijo':'extra'));
  periodRows.forEach(row=>{const match=analysisDate(row).match(/^\d{2}\/(\d{2})\/(\d{4})$/);if(match&&match[2]===selectedAnalysisYear)monthTotals[Number(match[1])-1][1]+=analysisAmount(row.amount)});
  periodEntries=monthTotals;periodEmpty=`No hay importes registrados en ${selectedAnalysisYear} para esta selección.`;
  const periodLabel=periodMode==='total'?'total':periodMode==='fixed'?'gastos fijos':'extras';
  if(periodTitle)periodTitle.textContent=`Evolución mensual de ${periodLabel} ${selectedAnalysisYear}`;if(periodSubtitle)periodSubtitle.textContent='Importes agrupados por mes según la fecha del pedido.';
 }else{if(periodTitle)periodTitle.textContent='Evolución por año';if(periodSubtitle)periodSubtitle.textContent='Importes agrupados por año según la fecha del pedido.';}
 const yearNode=$('analysis-year-chart');
 if(yearNode){if(!periodEntries.length)yearNode.innerHTML=`<p class="empty">${periodEmpty}</p>`;else{const maxYear=Math.max(...periodEntries.map(([,value])=>value),1);yearNode.innerHTML=`<div class="analysis-columns">${periodEntries.map(([label,value])=>`<div class="analysis-column"><strong>${analysisCurrency(value)}</strong><div class="analysis-column-track"><span style="height:${Math.max(value?5:0,(value/maxYear)*100)}%"></span></div><b>${htmlEscape(label)}</b></div>`).join('')}</div>`}}
 renderProviderAnalysisBars(aggregate('provider'),total,filtered);
 const expenseEntries=['Fijo','Extra'].map(label=>[label,filtered.filter(row=>String(row.expenseType||'').toLocaleLowerCase('es')===label.toLocaleLowerCase('es')).reduce((sum,row)=>sum+analysisAmount(row.amount),0)]).filter(([,value])=>value>0);
 const expenseNode=$('analysis-expense-chart');
 if(expenseNode){if(!expenseEntries.length)expenseNode.innerHTML='<p class="empty">Clasifica los registros como fijo o extra para ver este gráfico.</p>';else{let cursor=0;const expenseTotal=expenseEntries.reduce((sum,[,value])=>sum+value,0),expensePalette=['#2f8069','#e47752'],stops=expenseEntries.map(([label,value],i)=>{const start=cursor;cursor+=(value/expenseTotal)*360;return `${expensePalette[i]} ${start}deg ${cursor}deg`}).join(',');expenseNode.innerHTML=`<div class="analysis-donut-wrap"><div class="analysis-donut" style="background:conic-gradient(${stops})"><span>${analysisCurrency(expenseTotal)}</span></div><div class="analysis-legend">${expenseEntries.map(([label,value],i)=>`<div><i style="background:${expensePalette[i]}"></i><span>${label}</span><strong>${Math.round((value/expenseTotal)*100)}%</strong></div>`).join('')}</div></div>`}}
 const top=$('analysis-top-table');if(top){const rows=[...filtered].sort((a,b)=>analysisAmount(b.amount)-analysisAmount(a.amount)).slice(0,10);top.innerHTML=rows.length?rows.map(row=>`<tr><td>${htmlEscape(row.name||'Sin indicar')}</td><td>${htmlEscape(row.category||'Sin indicar')}</td><td>${htmlEscape(row.provider||'Sin indicar')}</td><td>${htmlEscape(row.orderNumber||'Sin indicar')}</td><td>${htmlEscape(analysisDate(row)||'Sin fecha')}</td><td>${htmlEscape(improvementAmount(row.amount))}</td><td>${htmlEscape(row.expenseType||'Sin indicar')}</td><td><span class="status ${improvementStatusClass(row.status)}">${htmlEscape(row.status||'Necesidad detectada')}</span></td></tr>`).join(''):'<tr><td colspan="8" class="empty">No hay compras que coincidan con los filtros.</td></tr>'}
}
function providerContactMatchKey(value){return canonicalProvider(value).toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')}
function purchaseProviderContactGroup(provider){const raw=canonicalProvider(provider);if(!raw)return'';const target=providerContactMatchKey(raw);const key=Object.keys(providerContactsByName||{}).find(name=>name!==INTERNAL_CONTACTS_KEY&&providerContactMatchKey(name)===target);return key||raw}
function purchaseProviderContacts(provider){const group=purchaseProviderContactGroup(provider);return group?(providerContactsByName[group]||[]):[]}
function purchaseProviderOptions(){return providerDirectoryRows().map(row=>row.name).filter(Boolean).sort((a,b)=>a.localeCompare(b,'es',{sensitivity:'base'}))}
function refreshImprovementProviderOptions(current=''){const select=$('improvement-edit-provider');if(!select)return;const value=current||select.value;select.innerHTML='<option value="">Sin proveedor seleccionado</option>'+purchaseProviderOptions().map(v=>`<option value="${htmlEscape(v)}">${htmlEscape(v)}</option>`).join('');if(value){const match=purchaseProviderOptions().find(v=>v.toLocaleLowerCase('es')===value.toLocaleLowerCase('es'));if(match)select.value=match;else{const option=document.createElement('option');option.value=value;option.textContent=value;select.append(option);select.value=value}}}
function refreshImprovementSupplierNumber(){const provider=canonicalProvider($('improvement-edit-provider')?.value),field=$('improvement-edit-supplier');if(!field||!provider)return;const row=providerDirectoryRows().find(item=>canonicalProvider(item.name)===provider);if(row?.supplierNumber)field.value=row.supplierNumber}
function renderImprovementContactDetails(){const details=$('improvement-edit-contact-details'),select=$('improvement-edit-contact'),contact=purchaseProviderContacts($('improvement-edit-provider')?.value).find(c=>c.id===select?.value);if(!details)return;if(!contact){details.innerHTML='<span class="provider-contact-empty">Elige un contacto del proveedor o completa los datos manualmente.</span>';return}details.innerHTML=[`<strong>${htmlEscape(contact.name||'Contacto')}</strong>`,contact.role?`<span class="provider-contact-role">${htmlEscape(contact.role)}</span>`:'',contact.phone?`<a href="tel:${htmlEscape(contact.phone)}">${htmlEscape(contact.phone)}</a>`:'',contact.email?contactEmailLinks(contact.email,'provider-contact-link',`Enviar correo a ${htmlEscape(contact.name||'Contacto')}`):''].filter(Boolean).join('<span> · </span>')||'<span class="provider-contact-empty">Sin datos de contacto guardados.</span>'}
function refreshImprovementContacts(selectedId=''){const select=$('improvement-edit-contact');if(!select)return;const contacts=purchaseProviderContacts($('improvement-edit-provider')?.value);select.innerHTML='<option value="">Sin contacto seleccionado</option>'+contacts.map(c=>`<option value="${htmlEscape(c.id)}" data-contact-meta="${htmlEscape([c.role,c.phone,c.email].filter(Boolean).join(' · '))}">${htmlEscape(c.name)}</option>`).join('');if(selectedId&&contacts.some(c=>c.id===selectedId))select.value=selectedId;renderImprovementContactDetails()}
function improvementPhotoValues(row,kind){const list=kind==='before'?row.beforeUrls:row.afterUrls;const legacy=kind==='before'?row.beforeUrl:row.afterUrl;return Array.isArray(list)?list.filter(Boolean):legacy?[legacy]:[]}
function renderImprovementPhotoFields(kind,values=[]){const list=$(kind==='before'?'improvement-before-list':'improvement-after-list');if(!list)return;const urls=values.length?values:[''];list.innerHTML=urls.map((url,index)=>`<div class="improvement-photo-editor-row"><input type="url" inputmode="url" data-photo-input="${kind}" data-photo-index="${index}" value="${htmlEscape(url)}" placeholder="Pega el enlace de la foto ${kind==='before'?'anterior':'posterior'}"><button type="button" class="secondary improvement-photo-remove" data-photo-remove="${kind}" ${urls.length===1?'hidden':''}>Quitar</button></div>`).join('')}
function readImprovementPhotoValues(kind){return [...document.querySelectorAll(`[data-photo-input="${kind}"]`)].map(input=>input.value.trim()).filter(Boolean)}
function addImprovementPhotoField(kind){const values=readImprovementPhotoValues(kind);values.push('');renderImprovementPhotoFields(kind,values);$(kind==='before'?'improvement-before-list':'improvement-after-list')?.lastElementChild?.querySelector('input')?.focus()}
function syncImprovementEvidenceFields(){const visible=!!$('improvement-edit-visible')?.checked;['improvement-before-field','improvement-after-field'].forEach(id=>{const node=$(id);if(node)node.hidden=!visible})}
function openImprovementEditor(index=-1){improvementEditorIndex=index;const r=index<0?{}:improvementRows[index]||{};editorMessage($('improvement-editor'),'');$('improvement-edit-name').value=r.name||'';$('improvement-edit-category').value=r.category||'';$('improvement-edit-status').value=r.status||'Necesidad detectada';$('improvement-edit-date').value=dateForEditor(r.date||r.detectionDate);$('improvement-edit-request-date').value=dateForEditor(r.requestDate);$('improvement-edit-order-date').value=dateForEditor(r.orderDate);$('improvement-edit-completion-date').value=dateForEditor(r.completionDate);$('improvement-edit-justification').value=r.justification||'';$('improvement-edit-action').value=r.action||'';$('improvement-edit-result').value=r.result||'';refreshImprovementProviderOptions(r.provider||'');$('improvement-edit-provider').value=canonicalProvider(r.provider||'');$('improvement-edit-supplier').value=r.supplierNumber||'';$('improvement-edit-request').value=r.requestNumber||r.request||'';$('improvement-edit-order').value=r.orderNumber||'';$('improvement-edit-amount').value=formatMoneyValue(r.amount)||'';$('improvement-edit-expense').value=r.expenseType||'';$('improvement-edit-contact').value='';refreshImprovementContacts(r.contactId||'');$('improvement-edit-budget').value=r.budgetUrl||'';$('improvement-edit-delivery').value=r.deliveryNoteUrl||'';$('improvement-edit-invoice').value=r.invoiceUrl||'';$('improvement-edit-report').value=r.reportUrl||'';$('improvement-edit-visible').checked=!!r.visible;renderImprovementPhotoFields('before',improvementPhotoValues(r,'before'));renderImprovementPhotoFields('after',improvementPhotoValues(r,'after'));syncImprovementEvidenceFields();$('improvement-edit-observations').value=r.observations||'';$('delete-improvement-editor').hidden=index<0;$('improvement-editor-title').textContent=index<0?'Nueva compra o mejora':'Editar compra o mejora';$('improvement-editor').classList.add('open');$('improvement-editor').setAttribute('aria-hidden','false');$('improvement-edit-name').focus()}

function closeImprovementEditor(){if(!$('improvement-editor')||!allowEditorClose('improvement-editor'))return;$('improvement-editor').classList.remove('open');$('improvement-editor').setAttribute('aria-hidden','true');improvementEditorIndex=-1}
async function saveImprovementEditor(){const name=sentenceCaseIfAllCaps($('improvement-edit-name').value.trim());if(!name){editorMessage($('improvement-editor'),'Escribe el concepto de la compra o mejora.');return}const provider=$('improvement-edit-provider').value.trim(),contact=purchaseProviderContacts(provider).find(c=>c.id===$('improvement-edit-contact').value),changes={name,category:sentenceCaseIfAllCaps($('improvement-edit-category').value.trim()),status:$('improvement-edit-status').value,date:$('improvement-edit-date').value?dateFromEditor($('improvement-edit-date').value):'',detectionDate:$('improvement-edit-date').value?dateFromEditor($('improvement-edit-date').value):'',requestDate:$('improvement-edit-request-date').value?dateFromEditor($('improvement-edit-request-date').value):'',orderDate:$('improvement-edit-order-date').value?dateFromEditor($('improvement-edit-order-date').value):'',completionDate:$('improvement-edit-completion-date').value?dateFromEditor($('improvement-edit-completion-date').value):'',justification:$('improvement-edit-justification').value.trim(),action:$('improvement-edit-action').value.trim(),result:$('improvement-edit-result').value.trim(),provider:canonicalProvider(provider),supplierNumber:$('improvement-edit-supplier').value.trim(),requestNumber:$('improvement-edit-request').value.trim(),orderNumber:$('improvement-edit-order').value.trim(),amount:formatMoneyValue($('improvement-edit-amount').value)||'',expenseType:$('improvement-edit-expense').value,contactId:$('improvement-edit-contact').value||'',contactName:contact?.name||'',contactEmail:contact?.email||'',budgetUrl:$('improvement-edit-budget').value.trim(),deliveryNoteUrl:$('improvement-edit-delivery').value.trim(),invoiceUrl:$('improvement-edit-invoice').value.trim(),reportUrl:$('improvement-edit-report').value.trim(),visible:$('improvement-edit-visible').checked,beforeUrls:readImprovementPhotoValues('before'),afterUrls:readImprovementPhotoValues('after'),beforeUrl:readImprovementPhotoValues('before')[0]||'',afterUrl:readImprovementPhotoValues('after')[0]||'',observations:$('improvement-edit-observations').value.trim()};return commitEditor('improvements',improvementEditorIndex,changes,'improvement-editor',closeImprovementEditor)}

async function deleteImprovementEditor(){if(improvementEditorIndex>=0&&confirm('¿Quieres eliminar esta solicitud o pedido?'))return commitEditor('improvements',improvementEditorIndex,null,'improvement-editor',closeImprovementEditor,true)}
document.querySelector('[data-new-provider]')?.addEventListener('click',()=>openProviderEditor());document.querySelectorAll('[data-close-provider]').forEach(button=>button.addEventListener('click',closeProviderEditor));$('save-provider-editor')?.addEventListener('click',saveProviderEditor);$('copy-provider-supplier')?.addEventListener('click',()=>copyImprovementValue($('provider-edit-supplier')?.value||''));$('provider-search')?.addEventListener('input',renderProviders);$('provider-clear-search')?.addEventListener('click',()=>{$('provider-search').value='';renderProviders()});$('provider-edit-name')?.addEventListener('input',renderProviderModalContacts);$('add-provider-modal-contact')?.addEventListener('click',()=>toggleProviderModalContactForm(true));$('cancel-provider-modal-contact')?.addEventListener('click',()=>toggleProviderModalContactForm(false));$('save-provider-modal-contact')?.addEventListener('click',saveProviderModalContact);document.addEventListener('click',event=>{const edit=event.target.closest('[data-provider-modal-contact-edit]');if(edit)toggleProviderModalContactForm(true,edit.dataset.providerModalContactEdit);const remove=event.target.closest('[data-provider-modal-contact-delete]');if(remove)deleteProviderModalContact(remove.dataset.providerModalContactDelete)});
document.querySelector('[data-new-improvement]')?.addEventListener('click',()=>openImprovementEditor());document.querySelector('#add-improvement-provider')?.addEventListener('click',()=>openProviderEditor('', 'improvement-edit-provider'));document.querySelectorAll('.improvement-add-photo').forEach(button=>button.addEventListener('click',()=>addImprovementPhotoField(button.dataset.photoKind)));document.addEventListener('click',event=>{const button=event.target.closest('[data-photo-remove]');if(!button)return;const kind=button.dataset.photoRemove,values=readImprovementPhotoValues(kind);values.splice(Number(button.closest('.improvement-photo-editor-row')?.querySelector('input')?.dataset.photoIndex||0),1);renderImprovementPhotoFields(kind,values)});document.querySelector('[data-import-sap]')?.addEventListener('click',()=>$('improvement-sap-import')?.click());$('improvement-sap-import')?.addEventListener('change',event=>{const file=event.target.files?.[0];if(file)importSapWorkbook(file)});document.querySelectorAll('[data-close-improvement]').forEach(button=>button.addEventListener('click',closeImprovementEditor));$('save-improvement-editor')?.addEventListener('click',saveImprovementEditor);$('delete-improvement-editor')?.addEventListener('click',deleteImprovementEditor);$('improvement-search')?.addEventListener('input',renderImprovements);$('improvement-edit-visible')?.addEventListener('change',syncImprovementEvidenceFields);$('improvement-edit-provider')?.addEventListener('change',()=>{refreshImprovementSupplierNumber();refreshImprovementContacts('')});$('improvement-edit-contact')?.addEventListener('change',renderImprovementContactDetails);$('improvement-category-filter')?.addEventListener('change',renderImprovements);$('improvement-status-filter')?.addEventListener('change',renderImprovements);$('improvement-year-filter')?.addEventListener('change',renderImprovements);$('improvement-provider-filter')?.addEventListener('change',renderImprovements);$('improvement-clear-search')?.addEventListener('click',()=>{$('improvement-search').value='';$('improvement-category-filter').value='all';$('improvement-status-filter').value='all';$('improvement-year-filter').value='all';$('improvement-provider-filter').value='all';renderImprovements()});
function providerDirectoryKey(name){return canonicalProvider(name).toLocaleLowerCase('es')}
function providerDirectoryRows(){const map=new Map();const add=(name)=>{const clean=canonicalProvider(name);if(!clean)return;const key=providerDirectoryKey(clean);if(!map.has(key))map.set(key,{name:clean});};(remoteKurroLists.provider||[]).forEach(add);centerRows.map(r=>r.provider).forEach(add);improvementRows.map(r=>r.provider).forEach(add);(providerDirectory||[]).forEach(row=>{const clean=canonicalProvider(row.name||'');if(!clean)return;const key=providerDirectoryKey(clean);map.set(key,{...map.get(key),...row,name:clean});});improvementRows.forEach(row=>{const key=providerDirectoryKey(row.provider);const item=map.get(key);if(item&&row.supplierNumber&&!item.supplierNumber)item.supplierNumber=String(row.supplierNumber).trim()});return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name,'es',{sensitivity:'base'}))}
 function renderProviders(){const body=$('provider-table');if(!body)return;const q=String($('provider-search')?.value||'').trim().toLocaleLowerCase('es');const rows=providerDirectoryRows().filter(row=>{const contacts=purchaseProviderContacts(row.name);const contactText=contacts.flatMap(contact=>[contact.name,contact.role,contact.phone,contact.email]).join(' ');return [row.name,row.supplierNumber,row.description,contactText].join(' ').toLocaleLowerCase('es').includes(q)});body.innerHTML=rows.length?rows.map(row=>{const contacts=purchaseProviderContacts(row.name);const contactCount=contacts.length?`${contacts.length} contacto${contacts.length===1?'':'s'}`:'Sin contactos';const contactHtml=contacts.length?`<div class="provider-contact-list">${contacts.map(contact=>{const name=htmlEscape(contact.name||'Contacto');const phone=String(contact.phone||'').trim();const email=String(contact.email||'').trim();return `<div class="provider-contact-card"><strong>${name}</strong>${phone?`<a class="provider-contact-link" href="tel:${htmlEscape(phone)}" title="Llamar a ${name}">${htmlEscape(phone)}</a>`:''}${email?contactEmailLinks(email,'provider-contact-link',`Enviar correo a ${name}`):''}${!phone&&!email?'<span class="provider-contact-empty">Sin teléfono ni correo</span>':''}</div>`}).join('')}</div>`:'<span class="provider-contact-empty">Sin contactos</span>';const contactFunctionHtml=contacts.length?`<div class="provider-contact-function-list">${contacts.map(contact=>`<div class="provider-contact-function">${htmlEscape(contact.role||'Sin función indicada')}</div>`).join('')}</div>`:'<span class="provider-contact-empty">Sin funciones</span>';return `<tr><td class="provider-directory-main"><span class="provider-directory-name">${htmlEscape(row.name)}</span></td><td class="provider-directory-sap-cell">${row.supplierNumber?`<button type="button" class="copyable copyable-id provider-sap-copy" data-copy-value="${htmlEscape(row.supplierNumber)}" title="Copiar número de proveedor SAP">${htmlEscape(row.supplierNumber)}</button>`:`<span class="provider-directory-sap muted">Sin indicar</span>`}</td><td class="provider-directory-activity">${htmlEscape(row.description||providerDescription(row.name)||'Pendiente de clasificar')}</td><td class="provider-directory-contacts">${contactHtml}</td><td class="provider-directory-contact-functions">${contactFunctionHtml}</td><td><button type="button" class="edit-btn" onclick="openProviderEditor('${htmlEscape(providerDirectoryKey(row.name))}')">Editar</button></td></tr>`}).join(''):'<tr><td colspan="6" class="empty">No hay proveedores que coincidan con la búsqueda.</td></tr>';body.querySelectorAll('[data-copy-value]').forEach(node=>{const copy=()=>copyImprovementValue(node.dataset.copyValue||'');node.addEventListener('click',copy);node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();copy()}})});$('provider-count').textContent=`${rows.length} proveedores`}
let providerEditorKey='';
function providerModalContactGroup(){const name=canonicalProvider($('provider-edit-name')?.value||'');return name&&name!=='Ninguno'?(purchaseProviderContactGroup(name)||name):''}
function providerModalContacts(){const group=providerModalContactGroup();return group?(providerContactsByName[group]||[]):[]}
function providerEditorMessage(message=''){const el=$('provider-editor-message');if(el)el.textContent=message||''}
function renderProviderModalContacts(){const list=$('provider-editor-contacts-list'),summary=$('provider-editor-contact-summary');if(!list)return;const contacts=providerModalContacts();if(summary)summary.textContent=contacts.length?`${contacts.length} contacto${contacts.length===1?'':'s'} guardado${contacts.length===1?'':'s'}.`:'Sin contactos guardados.';list.innerHTML=contacts.length?contacts.map(contact=>`<div class="provider-modal-contact-row"><div class="provider-modal-contact-info"><strong>${htmlEscape(contact.name||'Contacto')}</strong>${contact.role?`<span class="provider-contact-role"><span class="provider-contact-role-label">Gestión:</span> ${htmlEscape(contact.role)}</span>`:''}<small>${contact.phone?`<a class="provider-contact-link" href="tel:${htmlEscape(contact.phone)}">${htmlEscape(contact.phone)}</a>`:''}${contact.email?contactEmailLinks(contact.email,'provider-contact-link',`Enviar correo a ${htmlEscape(contact.name||'Contacto')}`):''}${!contact.phone&&!contact.email?'Sin teléfono ni correo guardados':''}</small></div><div class="provider-modal-contact-actions"><button type="button" class="secondary" data-provider-modal-contact-edit="${htmlEscape(contact.id)}">Editar</button><button type="button" class="danger-button" data-provider-modal-contact-delete="${htmlEscape(contact.id)}">Eliminar</button></div></div>`).join(''):'<p class="provider-contact-empty">Este proveedor todavía no tiene contactos.</p>'}
function toggleProviderModalContactForm(show,contactId=''){const form=$('provider-modal-contact-form');providerModalContactEditingId=show?contactId:'';if(form)form.hidden=!show;const contact=show?providerModalContacts().find(item=>item.id===contactId):null;if($('provider-modal-contact-name'))$('provider-modal-contact-name').value=contact?.name||'';if($('provider-modal-contact-role'))$('provider-modal-contact-role').value=contact?.role||'';if($('provider-modal-contact-phone'))$('provider-modal-contact-phone').value=contact?.phone||'';if($('provider-modal-contact-email'))$('provider-modal-contact-email').value=contact?.email||'';if($('save-provider-modal-contact'))$('save-provider-modal-contact').textContent=contact?'Guardar cambios':'Guardar contacto';if(show)$('provider-modal-contact-name')?.focus()}
async function saveProviderModalContact(){const group=providerModalContactGroup(),name=$('provider-modal-contact-name')?.value.trim(),role=$('provider-modal-contact-role')?.value.trim()||'',phone=$('provider-modal-contact-phone')?.value.trim()||'',email=$('provider-modal-contact-email')?.value.trim()||'',editingId=providerModalContactEditingId;if(!group){providerEditorMessage('Escribe primero el nombre del proveedor.');return}if(!name){providerEditorMessage('Escribe el nombre del contacto.');return}if(!firebaseUser||!appRevision){providerEditorMessage('Actualiza los datos de Firebase antes de guardar.');return}const contacts=providerModalContacts(),key=contact=>[contact.name,contact.phone,contact.email].map(value=>String(value||'').trim().toLocaleLowerCase('es')).join('|'),existing=contacts.find(contact=>contact.id!==editingId&&key(contact)===key({name,phone,email}));if(existing){providerEditorMessage('Ese contacto ya está guardado para este proveedor.');return}const original=contacts.find(contact=>contact.id===editingId),contact=editingId&&original?{...original,name,role,phone,email}:{id:crypto.randomUUID(),name,role,phone,email};const payload=structuredClone(appDocument);payload.providerContacts=structuredClone(providerContactsByName);payload.providerContacts[group]=editingId?contacts.map(item=>item.id===editingId?contact:item):[...contacts,contact];payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);providerModalContactEditingId='';toggleProviderModalContactForm(false);renderProviderModalContacts();renderProviders();providerEditorMessage(editingId?'Contacto actualizado.':'Contacto guardado.')}catch(error){providerEditorMessage(error.message==='CONFLICT'?'Los datos han cambiado. Pulsa Actualizar e inténtalo de nuevo.':'No se ha podido guardar el contacto. Comprueba la conexión y vuelve a intentarlo.')}}
async function deleteProviderModalContact(contactId){const group=providerModalContactGroup(),contacts=providerModalContacts();if(!group||!contacts.some(contact=>contact.id===contactId)||!confirm('¿Eliminar este contacto del proveedor?'))return;if(!firebaseUser||!appRevision){providerEditorMessage('Actualiza los datos de Firebase antes de guardar.');return}const payload=structuredClone(appDocument);payload.providerContacts=structuredClone(providerContactsByName);payload.providerContacts[group]=contacts.filter(contact=>contact.id!==contactId);payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);toggleProviderModalContactForm(false);renderProviderModalContacts();renderProviders();providerEditorMessage('Contacto eliminado.')}catch(error){providerEditorMessage('No se ha podido eliminar el contacto. Comprueba la conexión y vuelve a intentarlo.')}}
function bringModalToFront(modal){if(!modal)return;document.querySelectorAll('.modal.open').forEach(item=>{item.style.zIndex='20'});modal.style.zIndex='40'}
function openProviderEditor(key='',returnSelectId=''){const row=providerDirectoryRows().find(item=>providerDirectoryKey(item.name)===key)||{};providerEditorKey=key;providerEditorReturnSelectId=returnSelectId||'';$('provider-edit-name').value=row.name||'';$('provider-edit-supplier').value=row.supplierNumber||'';$('provider-edit-description').value=row.description||'';$('provider-editor-title').textContent=key?'Editar proveedor':'Nuevo proveedor';providerEditorMessage('');toggleProviderModalContactForm(false);renderProviderModalContacts();const modal=$('provider-editor');modal.classList.add('open');modal.setAttribute('aria-hidden','false');bringModalToFront(modal);$('provider-edit-name').focus()}
function closeProviderEditor(){const modal=$('provider-editor');if(!modal)return;modal.classList.remove('open');modal.setAttribute('aria-hidden','true');modal.style.zIndex='';providerEditorKey='';providerEditorReturnSelectId=''}
async function saveProviderEditor(){const name=canonicalProvider($('provider-edit-name').value),oldRow=providerDirectoryRows().find(row=>providerEditorKey&&providerDirectoryKey(row.name)===providerEditorKey),oldName=oldRow?.name||'',oldKey=providerDirectoryKey(oldName),oldGroup=canonicalProvider(oldName),newGroup=canonicalProvider(name);if(!name){showSyncToast('Escribe el nombre del proveedor');return}if(!firebaseUser||!appRevision){showSyncToast('Actualiza los datos de Firebase antes de guardar');return}const nextDirectory=providerDirectoryRows().filter(row=>!providerEditorKey||providerDirectoryKey(row.name)!==oldKey);nextDirectory.push({name,supplierNumber:$('provider-edit-supplier').value.trim(),description:$('provider-edit-description').value.trim()});const payload=structuredClone(appDocument);payload.providerDirectory=nextDirectory;payload.center=(centerRows||[]).map(row=>canonicalProvider(row.provider)===oldGroup?{...row,provider:newGroup}:row);payload.improvements=(improvementRows||[]).map(row=>canonicalProvider(row.provider)===oldGroup?{...row,provider:newGroup}:row);payload.lists=mergedKurroLists();payload.lists.provider=[...new Set([...(payload.lists.provider||[]).map(value=>canonicalProvider(value)===oldGroup?newGroup:canonicalProvider(value)),newGroup].filter(Boolean))];payload.providerContacts=structuredClone(providerContactsByName);if(oldGroup&&newGroup&&oldGroup!==newGroup&&payload.providerContacts[oldGroup]){payload.providerContacts[newGroup]=[...(payload.providerContacts[newGroup]||[]),...payload.providerContacts[oldGroup].filter(oldContact=>!(payload.providerContacts[newGroup]||[]).some(newContact=>[newContact.name,newContact.phone,newContact.email].map(value=>String(value||'').toLocaleLowerCase('es')).join('|')===[oldContact.name,oldContact.phone,oldContact.email].map(value=>String(value||'').toLocaleLowerCase('es')).join('|')))];delete payload.providerContacts[oldGroup]}payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);const returnSelectId=providerEditorReturnSelectId;closeProviderEditor();if(returnSelectId){refreshKurroPeopleOptions();refreshImprovementProviderOptions();const select=$(returnSelectId);if(select)select.value=newGroup}showSyncToast('Proveedor guardado')}catch(error){showSyncToast(error.message==='CONFLICT'?'Los datos han cambiado. Pulsa Actualizar y vuelve a intentarlo.':'No se ha podido guardar el proveedor')}}
const TRAINING_PREVIOUS_QUALIFICATION = {notApt: 'No apto', na: 'No aplica'};

function trainingPhase(record, phase) {
 const current = record?.[phase];
 const legacy = record?.state;
 const practical = ['formacion', 'practicas', 'apto', 'notApt'].includes(legacy);
 const useLegacyDate = phase === (practical ? 'qualification' : 'theory');
 let state = current?.state || (legacy === 'na' ? 'na' : useLegacyDate ? legacy : 'pending');
 let date = current?.date ?? (useLegacyDate ? record?.date || '' : '');
 if (phase === 'qualification' && (!state || state === 'pending') && record?.theory?.state === 'formacion') {
  state = 'formacion';
  date ||= record.theory.date || '';
 }
 if (!Object.hasOwn(TRAINING_PHASES[phase].states, state) &&
     !(phase === 'qualification' && Object.hasOwn(TRAINING_PREVIOUS_QUALIFICATION, state))) state = 'pending';
 return {state, date};
}

function trainingDateLabel(value) {
 return value.split('-').reverse().join('/');
}

function trainingDateAfterMonths(date, months) {
 const year = date.getUTCFullYear();
 const month = date.getUTCMonth() + months;
 const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
 return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)));
}

function trainingExpiry(date, today) {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
 const start = new Date(`${date}T00:00:00Z`);
 if (!Number.isFinite(start.getTime()) || start.toISOString().slice(0, 10) !== date) return null;
 const expires = trainingDateAfterMonths(start, 60);
 const days = (expires - new Date(`${today}T00:00:00Z`)) / 86400000;
 return {date: expires.toISOString().slice(0, 10), days};
}

function trainingData() {
 const saved = appDocument.training || {};
 const people = [...(saved.people || [])];
 const contacts = appDocument.providerContacts?.[INTERNAL_CONTACTS_KEY] || [];
 const normalizeName = name => name.trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
 for (const contact of contacts) {
  const company = presenceInternalCompany(contact.company);
  if (!company || contact.presenceInternal !== true || !contact.name?.trim()) continue;
  const name = contact.name.trim();
  const key = JSON.stringify([normalizeName(name), company]);
  const index = people.findIndex(person => person.internalKey === key ||
   (contact.id && person.internalContactId === contact.id) ||
   (!person.internalKey && normalizeName(person.name) === normalizeName(name)));
  const identity = {internalKey: key, internalContactId: contact.id || '', company};
  if (index >= 0) people[index] = {...people[index], ...identity};
  else people.push({id: `internal:${contact.id || key}`, ...identity, name, archived: false, records: {}});
 }
 return {...saved, people};
}

function proceduresByName() {
 return [...procedureRows].sort((a, b) => (a.name || '').trim().localeCompare((b.name || '').trim(), 'es', {
  sensitivity: 'base', numeric: true
 }));
}

function trainingEvidenceUrl(value) {
 try {
  const url = new URL(value);
  return url.protocol === 'https:' && url.hostname.endsWith('.sharepoint.com') &&
   !url.username && !url.password ? url.href : '';
 } catch {
  return '';
 }
}

const TRAINING_STUDENT_ORDER = new Map(
 ['AROA', 'ANTONIO', 'RAUL', 'ALVARO', 'CARLOS', 'JORGE', 'RICHAR'].map((name, index) => [name, index])
);

function compareTrainingStudents(first, second) {
 const rank = ({name}) => {
  const givenName = name.trim().split(/\s+/, 1)[0].toLocaleUpperCase('es')
   .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return TRAINING_STUDENT_ORDER.get(givenName) ?? TRAINING_STUDENT_ORDER.size;
 };
 return rank(first) - rank(second) || first.name.localeCompare(second.name, 'es');
}

function compareProcedureCodes(first, second) {
 const a = String(first.number || '').trim();
 const b = String(second.number || '').trim();
 if (!a || !b) return Number(!a) - Number(!b);
 return a.localeCompare(b, 'es', {sensitivity: 'base', numeric: true});
}

function renderTraining() {
 const grid = $('training-grid');
 if (!grid) return;
 const {people} = trainingData();
 const allProcedures = proceduresByName().sort(compareProcedureCodes);
 const columns = allProcedures.filter(row => row.showInTraining !== false);
 $('training-procedure-list').innerHTML = allProcedures.map(row => {
  const hidden = row.showInTraining === false;
  const name = htmlEscape(row.name || 'Procedimiento sin nombre');
  const label = hidden ? 'Mostrar' : 'Ocultar';
  return `<li><span>${name}</span><button class="edit-btn" type="button"
   data-procedure-visibility="${htmlEscape(row.id)}" aria-label="${label}: ${name}">${label}</button></li>`;
 }).join('') || '<li>El catálogo de procedimientos está vacío.</li>';
 const query = $('training-search').value.trim().toLocaleLowerCase('es');
 const showArchived = $('training-show-inactive').checked;
 const rows = people.filter(row => (showArchived || !row.archived) && row.name.toLocaleLowerCase('es').includes(query))
  .sort(compareTrainingStudents);
 const today = madridDateKey(new Date());
 const warningLimit = trainingDateAfterMonths(new Date(`${today}T00:00:00Z`), 1).toISOString().slice(0, 10);
 let expired = 0, expiring = 0;
 $('training-count').textContent = `${rows.length} personas · ${columns.length} procedimientos`;
 const heading = rows.map(person => `<th scope="col"><button class="edit-btn training-person" type="button" data-training-person="${htmlEscape(person.id)}" aria-label="Editar a ${htmlEscape(person.name)}">${htmlEscape(person.name)}</button>${person.company ? `<small class="training-company">${htmlEscape(person.company)}</small>` : ''}${person.archived ? '<small>Archivada</small>' : ''}</th>`).join('');
 const body = columns.map(procedure => {
  const metadata = [procedure.number, procedure.version && `Rev. ${procedure.version}`].filter(Boolean).join(' · ');
  const document = /^https:\/\//i.test(procedure.url || '')
   ? `<a class="training-document" href="${htmlEscape(procedure.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir o descargar ${htmlEscape(procedure.name)} en SharePoint">Abrir / descargar ↗</a>`
   : '<small>Sin enlace</small>';
  const cells = rows.map(person => {
   const personId = htmlEscape(person.id);
   const record = person.records?.[procedure.id];
   const evidence = trainingEvidenceUrl(record?.evidenceUrl);
   let cardStatus = '';
   const statuses = Object.entries(TRAINING_PHASES).map(([key, phase]) => {
    const {state, date} = trainingPhase(record, key);
    const formatted = key === 'theory' && date ? trainingDateLabel(date) : '';
    const completed = key === 'theory' && state === 'completed';
    const expiry = completed ? trainingExpiry(date, today) : null;
    const label = phase.states[state] || TRAINING_PREVIOUS_QUALIFICATION[state];
    let expiryLabel = '';
    if (expiry) {
     const when = trainingDateLabel(expiry.date);
     if (expiry.days < 0) {
      expired++;
      cardStatus = 'expired';
      expiryLabel = `<small class="training-expiry expired">Caducó el ${when}</small>`;
     } else if (expiry.date < warningLimit) {
      expiring++;
      cardStatus = 'soon';
      expiryLabel = `<small class="training-expiry soon">${expiry.days === 0 ? `Caduca hoy · ${when}` : `Próxima: ${when}`}</small>`;
     } else expiryLabel = `<small>Próxima: ${when}</small>`;
    } else if (completed) expiryLabel = '<small>Falta fecha de realización</small>';
    return `<span class="training-phase"><span>${phase.short}</span><span class="training-state ${state}">${label}</span>${formatted ? `<small>Fecha: ${htmlEscape(formatted)}</small>` : ''}${expiryLabel}</span>`;
   }).join('');
   return `<td><button class="edit-btn training-cell ${cardStatus}" type="button" data-training-person="${personId}" data-training-procedure="${htmlEscape(procedure.id)}" title="${htmlEscape(person.name + ' · ' + procedure.name)}">${statuses}</button>${evidence ? `<a class="training-document" href="${htmlEscape(evidence)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir evidencia firmada de ${htmlEscape(person.name)} para ${htmlEscape(procedure.name)}">Evidencia firmada ↗</a>` : ''}</td>`;
  }).join('');
  return `<tr><th scope="row">${htmlEscape(procedure.name)}${metadata ? `<small>${htmlEscape(metadata)}</small>` : ''}${document}</th>${cells || '<td>Sin alumnos visibles</td>'}</tr>`;
 }).join('');
 const alerts = $('training-expiry-alerts');
 alerts.hidden = !expired && !expiring;
 alerts.textContent = [
  expired ? `${expired} ${expired === 1 ? 'registro caducado' : 'registros caducados'}` : '',
  expiring ? `${expiring} ${expiring === 1 ? 'registro vence' : 'registros vencen'} hoy o en menos de un mes` : ''
 ].filter(Boolean).join(' · ');
 const empty = '<tr><td class="empty" colspan="' + (Math.max(1, rows.length) + 1) + '">Muestra al menos un procedimiento desde «Gestionar procedimientos de la matriz».</td></tr>';
 const peopleHeading = people.length ? 'Sin coincidencias' : 'Sin personal interno registrado';
 grid.innerHTML = `<table class="training-table" style="--training-columns:${Math.max(1, rows.length)}">
  <thead><tr><th scope="col">Procedimiento</th>${heading || `<th scope="col">${peopleHeading}</th>`}</tr></thead>
  <tbody>${body || empty}</tbody></table>`;
}

function openTrainingEditor(mode, personId, procedureId) {
 if (editorBusy || !firebaseUser || !appRevision) return;
 const {people} = trainingData();
 const person = people.find(row => row.id === personId);
 const procedure = procedureRows.find(row => row.id === procedureId);
 if ((personId && !person) || (procedureId && !procedure)) return;
 const modal = $('training-editor');
 trainingEditor = {mode, personId, procedureId, revision: appRevision, returnFocus: document.activeElement};
 const fields = $('training-fields');
 $('training-feedback').textContent = '';
 if (mode === 'record') {
  const record = person.records?.[procedureId];
  $('training-editor-title').textContent = person.name;
  const phaseFields = Object.entries(TRAINING_PHASES).map(([key, phase]) => {
   const {state, date} = trainingPhase(record, key);
   const choices = {...phase.states};
   if (!Object.hasOwn(choices, state)) choices[state] = TRAINING_PREVIOUS_QUALIFICATION[state];
   const expiry = key === 'theory' && state === 'completed' ? trainingExpiry(date, madridDateKey(new Date())) : null;
   const dateField = key === 'theory'
    ? `<label>Fecha de realización<input type="date" name="theoryDate" value="${htmlEscape(date)}"></label>`
    : '';
   return `<fieldset class="editor-wide training-phase-fields"><legend>${phase.label}</legend>
    <label>Estado<select name="${key}State">${Object.entries(choices).map(([value, label]) => `<option value="${value}" ${value === state ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
    ${dateField}${expiry ? `<small>Caduca el ${trainingDateLabel(expiry.date)}</small>` : ''}</fieldset>`;
  }).join('');
  fields.innerHTML = `<p class="editor-wide">${htmlEscape(procedure.name)}<br><small>La formación teórica caduca cinco años después de su fecha de realización.</small></p>${phaseFields}
   <label class="editor-wide">Enlace al documento firmado
    <input type="url" name="evidenceUrl" value="${htmlEscape(record?.evidenceUrl || '')}" placeholder="https://…sharepoint.com/…" aria-describedby="training-evidence-help">
   </label>
   <p class="editor-wide pending-editor-note" id="training-evidence-help">Pega el enlace de SharePoint al documento firmado por los alumnos. Si el mismo documento acredita a varias personas, puedes usar el mismo enlace en sus fichas.</p>`;
 } else {
  $('training-editor-title').textContent = 'Editar persona';
  fields.innerHTML = `<label class="editor-wide">Nombre y apellidos<input type="text" name="name" required maxlength="120" value="${htmlEscape(person?.name || '')}"></label>
   ${person ? `<label class="editor-wide training-check"><input type="checkbox" name="archived" ${person.archived ? 'checked' : ''}> Archivar de la matriz</label>` : ''}`;
 }
 modal.dataset.dirty = 'false';
 modal.classList.add('open');
 modal.setAttribute('aria-hidden', 'false');
 (fields.querySelector('input, select') || $('training-close')).focus();
}

function closeTrainingEditor() {
 if (!allowEditorClose('training-editor')) return;
 const modal = $('training-editor');
 modal.classList.remove('open');
 modal.setAttribute('aria-hidden', 'true');
 const previous = trainingEditor?.returnFocus;
 (previous?.isConnected ? previous : $('training-grid')).focus();
 trainingEditor = null;
}

async function saveTrainingEditor(event) {
 event.preventDefault();
 if (!trainingEditor || editorBusy || !firebaseUser) return;
 const {mode, personId, procedureId, revision} = trainingEditor;
 const modal = $('training-editor');
 const feedback = $('training-feedback');
 if (revision !== appRevision) {
  feedback.textContent = 'Los datos han cambiado. Cierra esta ficha y vuelve a abrirla.';
  return;
 }
 const fields = new FormData(event.currentTarget);
 const training = structuredClone(trainingData());
 if (mode === 'record') {
  const person = training.people.find(row => row.id === personId);
  person.records ??= {};
  const previousQualification = trainingPhase(person.records[procedureId], 'qualification');
  const phases = {
   theory: {state: fields.get('theoryState'), date: fields.get('theoryDate')},
   qualification: {...previousQualification, state: fields.get('qualificationState')}
  };
  const rawEvidence = String(fields.get('evidenceUrl') || '').trim();
  const evidenceUrl = trainingEvidenceUrl(rawEvidence);
  if (rawEvidence && !evidenceUrl) {
   feedback.textContent = 'Introduce un enlace HTTPS válido al documento en SharePoint.';
   return;
  }
  if (!evidenceUrl && Object.values(phases).every(phase => phase.state === 'pending' && !phase.date)) delete person.records[procedureId];
  else person.records[procedureId] = {...phases, ...(evidenceUrl ? {evidenceUrl} : {})};
 } else {
  const name = fields.get('name').trim();
  if (!name) {
   feedback.textContent = 'Escribe el nombre de la persona.';
   return;
  }
  const person = training.people.find(row => row.id === personId);
  Object.assign(person, {name, archived: fields.has('archived')});
 }
 const payload = structuredClone(appDocument);
 payload.training = training;
 payload.updated = new Date().toISOString();
 payload.lastMutation = crypto.randomUUID();
 setEditorBusy(modal, true);
 feedback.textContent = 'Guardando…';
 let saved = false;
 try {
  applyConfirmedDocument(await writeDocument('appState', 'main', payload, revision, false));
  saved = true;
 } catch (error) {
  feedback.textContent = error.message === 'CONFLICT'
   ? 'Los datos han cambiado. Cierra la ficha, actualiza la web y vuelve a abrirla.'
   : 'No se pudo confirmar el guardado. Vuelve a intentarlo.';
 } finally {
  setEditorBusy(modal, false);
 }
 if (saved) {
  modal.dataset.dirty = 'false';
  closeTrainingEditor();
  showSyncToast('Matriz de formación guardada');
 }
}

$('training-search')?.addEventListener('input', renderTraining);
$('training-show-inactive')?.addEventListener('change', renderTraining);
$('training-close')?.addEventListener('click', closeTrainingEditor);
$('training-cancel')?.addEventListener('click', closeTrainingEditor);
$('training-form')?.addEventListener('submit', saveTrainingEditor);
$('training-grid')?.addEventListener('click', event => {
 const button = event.target.closest('[data-training-person]');
 if (!button) return;
 const {trainingPerson, trainingProcedure} = button.dataset;
 openTrainingEditor(trainingProcedure ? 'record' : 'person', trainingPerson, trainingProcedure);
});

function renderProcedures(){
 const query=String($('procedure-search')?.value||'').trim().toLocaleLowerCase('es'), filter=$('procedure-status-filter')?.value||'all';
 const rows=proceduresByName().filter(row=>(filter==='all'||String(row.status||'Pendiente')===filter)&&[row.number,row.emocNumber,row.name,row.version,row.author,row.status,row.notes].join(' ').toLocaleLowerCase('es').includes(query));
 const body=$('procedure-table'); if(!body)return;
 body.innerHTML=rows.length?rows.map(row=>{const index=procedureRows.indexOf(row),status=row.status||'Pendiente';return `<tr><td><span class="procedure-number">${htmlEscape(row.number||'Sin indicar')}</span></td><td><span class="procedure-emoc">${htmlEscape(row.emocNumber||'Sin indicar')}</span></td><td><span class="procedure-name">${htmlEscape(row.name||'Sin nombre')}</span>${row.showInTraining === false ? '<small class="procedure-training-note">Oculto en la matriz</small>' : ''}</td><td>${htmlEscape(row.version||'Sin indicar')}</td><td>${htmlEscape(row.author||'Sin indicar')}</td><td><span class="status ${procedureStatusClass(status)}">${htmlEscape(status==='En proceso'?'En curso':status)}</span></td><td>${htmlEscape(row.notes||'Sin comentarios')}</td><td>${row.url?`<a class="center-evidence-link" href="${htmlEscape(row.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir procedimiento en SharePoint" title="Abrir procedimiento en SharePoint">▤</a>`:'<span class="center-evidence-link evidence-missing" role="img" aria-label="Enlace pendiente" title="Enlace pendiente">▤</span>'}</td><td><button class="edit-btn" type="button" onclick="openProcedureEditor(${index})">Editar</button></td></tr>`}).join(''):'<tr><td colspan="9" class="empty">No hay procedimientos que coincidan con los filtros.</td></tr>';
 if($('procedure-hero-summary'))$('procedure-hero-summary').textContent=`· ${rows.length} visibles${procedureRows.filter(row=>(row.status||'Pendiente')==='Pendiente').length?` · ${procedureRows.filter(row=>(row.status||'Pendiente')==='Pendiente').length} pendientes`:''}`;
 $('procedure-count').textContent=`${rows.length} procedimientos`;
}
async function toggleProcedureVisibility(button) {
 if (editorBusy || !firebaseUser || !appRevision) return;
 const id = button.dataset.procedureVisibility;
 const current = procedureRows.find(row => row.id === id);
 if (!current) return;
 const showInTraining = current.showInTraining === false;
 const feedback = $('training-visibility-feedback');
 editorBusy = true;
 button.disabled = true;
 feedback.textContent = 'Guardando visibilidad…';
 try {
  const latest = await readDocument('appState', 'main');
  if (!latest?.revision) throw new Error('No se pudo leer el registro de procedimientos.');
  const rows = Array.isArray(latest.value.procedures) ? latest.value.procedures : DEFAULT_PROCEDURE_ROWS;
  if (!rows.some(row => row.id === id)) throw new Error('El procedimiento ya no está disponible. Actualiza la lista.');
  const procedures = rows.map(row => row.id === id ? {...row, showInTraining} : row);
  const changes = {procedures, updated: new Date().toISOString(), lastMutation: crypto.randomUUID()};
  const confirmed = await writeDocument('appState', 'main', changes, latest.revision, false, Object.keys(changes));
  applyConfirmedDocument(confirmed);
  feedback.textContent = showInTraining ? 'Procedimiento visible en la matriz.' : 'Procedimiento oculto en la matriz.';
  [...$('training-procedure-list').querySelectorAll('[data-procedure-visibility]')]
   .find(action => action.dataset.procedureVisibility === id)?.focus();
 } catch (error) {
  feedback.textContent = error.message === 'CONFLICT'
   ? 'Los datos cambiaron durante el guardado. Vuelve a pulsar la opción.'
   : error.message;
 } finally {
  editorBusy = false;
  button.disabled = false;
 }
}
$('training-procedure-list')?.addEventListener('click', event => {
 const button = event.target.closest('[data-procedure-visibility]');
 if (button) toggleProcedureVisibility(button);
});

function openProcedureEditor(index=-1){procedureEditorIndex=index;const row=index<0?{}:procedureRows[index]||{};$('procedure-edit-number').value=row.number||'';$('procedure-edit-emoc').value=row.emocNumber||'';$('procedure-edit-name').value=row.name||'';$('procedure-edit-version').value=row.version||'';$('procedure-edit-author').value=row.author||'';$('procedure-edit-status').value=row.status||'Pendiente';$('procedure-edit-show-training').checked=row.showInTraining!==false;$('procedure-edit-url').value=row.url||'';$('procedure-edit-notes').value=row.notes||'';$('procedure-editor-title').textContent=index<0?'Nuevo procedimiento':'Editar procedimiento';$('delete-procedure-editor').hidden=index<0;$('procedure-editor').classList.add('open');$('procedure-editor').setAttribute('aria-hidden','false');$('procedure-edit-name').focus()}
function closeProcedureEditor(){if(!$('procedure-editor'))return;$('procedure-editor').classList.remove('open');$('procedure-editor').setAttribute('aria-hidden','true');procedureEditorIndex=-1}
async function saveProcedureEditor(){
 if(!firebaseUser||!appRevision){showSyncToast('Actualiza los datos de Firebase antes de guardar.');return}
 const name=$('procedure-edit-name').value.trim(),url=$('procedure-edit-url').value.trim(); if(!name){showSyncToast('Escribe el nombre del procedimiento.');return}
 if(url && url !== (procedureRows[procedureEditorIndex]?.url || '')){try{if(new URL(url).protocol!=='https:')throw new Error()}catch{showSyncToast('Añade un enlace HTTPS válido de SharePoint.');return}}
 const next=structuredClone(procedureRows),item={id:procedureEditorIndex<0?crypto.randomUUID():(next[procedureEditorIndex]?.id||crypto.randomUUID()),number:$('procedure-edit-number').value.trim(),emocNumber:$('procedure-edit-emoc').value.trim(),name,version:$('procedure-edit-version').value.trim(),author:$('procedure-edit-author').value.trim(),status:$('procedure-edit-status').value,notes:$('procedure-edit-notes').value.trim(),url,showInTraining:$('procedure-edit-show-training').checked};if(procedureEditorIndex<0)next.push(item);else next[procedureEditorIndex]=item;
 const payload=structuredClone(appDocument);payload.procedures=next;payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);closeProcedureEditor();showSyncToast('Procedimiento guardado')}catch(error){showSyncToast(error.message==='CONFLICT'?'Los datos han cambiado. Pulsa Actualizar e inténtalo de nuevo.':'No se ha podido guardar el procedimiento.')}
}
async function deleteProcedureEditor(){if(procedureEditorIndex<0||!confirm('¿Quieres eliminar este procedimiento?'))return;const next=procedureRows.filter((_,index)=>index!==procedureEditorIndex),payload=structuredClone(appDocument);payload.procedures=next;payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);closeProcedureEditor();showSyncToast('Procedimiento eliminado')}catch(error){showSyncToast('No se ha podido eliminar el procedimiento.')}}
document.querySelector('[data-new-procedure]')?.addEventListener('click',()=>openProcedureEditor());document.querySelectorAll('[data-close-procedure]').forEach(button=>button.addEventListener('click',closeProcedureEditor));$('save-procedure-editor')?.addEventListener('click',saveProcedureEditor);$('delete-procedure-editor')?.addEventListener('click',deleteProcedureEditor);$('procedure-search')?.addEventListener('input',renderProcedures);$('procedure-status-filter')?.addEventListener('change',renderProcedures);$('procedure-clear-search')?.addEventListener('click',()=>{$('procedure-search').value='';$('procedure-status-filter').value='all';renderProcedures()});

// Confirmed application state and conditional writes. Drafts remain in forms.
let uncertainSave=null,uncertainIntent=null;
function fireFields(value){return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,fsEncode(v)]))}
function documentURL(collection,id){return `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/${collection}/${id}`}
async function readDocument(collection,id){
 const response=await restFetch(documentURL(collection,id));
 if(response.status===404)return null;
 if(!response.ok)throw new Error(response.status===429?'Se ha alcanzado el límite de Firebase.':'No se pudo leer Firebase.');
 const doc=await response.json();
 return {value:fsDecode({mapValue:{fields:doc.fields||{}}}),revision:doc.updateTime};
}
function mergeConcurrentDocument(latest,next){
 const base=appDocument||{};
 const merged=structuredClone(latest||{});
 for(const key of new Set([...Object.keys(merged),...Object.keys(next||{})])){
  const nextValue=next?.[key],baseValue=base?.[key];
  if(JSON.stringify(nextValue)!==JSON.stringify(baseValue))merged[key]=structuredClone(nextValue);
 }
 return merged;
}
async function writeDocument(collection,id,value,revision,retry=true,fields=[]){
 if(DEMO_MODE)throw new Error('La demo no permite guardar datos reales.');
 const condition=revision?{'currentDocument.updateTime':revision}:{'currentDocument.exists':'false'};
 const params = new URLSearchParams(condition);
 for (const field of fields) params.append('updateMask.fieldPaths',field);
 const response=await restFetch(documentURL(collection,id)+'?'+params,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:fireFields(value)})});
 if(!response.ok){
  let firebaseDetail='';try{firebaseDetail=await response.clone().text()}catch(detailError){}
  const versionConflict=[409,412].includes(response.status)||(response.status===400&&/FAILED_PRECONDITION|stored version|required base version/i.test(firebaseDetail));
  if(versionConflict&&retry&&revision){
   const latest=await readDocument(collection,id);
   if(latest?.revision)return writeDocument(collection,id,mergeConcurrentDocument(latest.value,value),latest.revision,false);
  }
  const error=new Error(versionConflict?'CONFLICT':'No se pudo confirmar el guardado.');error.status=response.status;throw error
 }
 const doc=await response.json();
 return {value:fsDecode({mapValue:{fields:doc.fields||{}}}),revision:doc.updateTime};
}
function applyConfirmedDocument(doc){
 const value=doc.value;
 const previousPresence=Array.isArray(appDocument?.presenceRecords)?appDocument.presenceRecords:[];
 if(!doc.revision||!['center','pending','clients'].every(key=>Array.isArray(value[key])))throw new Error('Los datos recibidos están incompletos.');
 appRevision=doc.revision;appDocument=structuredClone(value);const storedTemplates=Array.isArray(appDocument.templates)?appDocument.templates:[];const legacyTemplateSeed=storedTemplates.length>0&&storedTemplates.every(row=>/^template-\d+$/.test(String(row.id||'')))&&!storedTemplates.some(row=>row.id==='template-15');if(storedTemplates.length===0||legacyTemplateSeed){const byId=new Map(storedTemplates.map(row=>[row.id,row]));appDocument.templates=DEFAULT_TEMPLATE_ROWS.map(row=>byId.has(row.id)?{id:row.id,name:byId.get(row.id).name||row.name,url:byId.get(row.id).url||''}:structuredClone(row));}else appDocument.templates=storedTemplates.map(row=>({id:row.id||crypto.randomUUID(),name:row.name||'',url:row.url||''}));
 const storedProcedures=Array.isArray(appDocument.procedures)?appDocument.procedures:DEFAULT_PROCEDURE_ROWS, procedureById=new Map(storedProcedures.map(row=>[row.id,row]));
 appDocument.procedures=storedProcedures.map(row=>{const saved=procedureById.get(row.id)||row;return {id:saved.id||crypto.randomUUID(),number:saved.number||row.number||'',emocNumber:saved.emocNumber||row.emocNumber||'',name:saved.name||row.name||'',version:saved.version||row.version||'',author:saved.author||row.author||'',status:saved.status||row.status||'Pendiente',notes:saved.notes||row.notes||'',url:saved.url||row.url||'',showInTraining:saved.showInTraining!==false}});
 centerRows.splice(0,centerRows.length,...value.center);pendingRows.splice(0,pendingRows.length,...value.pending);clientRows.splice(0,clientRows.length,...value.clients);caseRows.splice(0,caseRows.length,...(Array.isArray(value.cases)?value.cases:[]));appDocument.cases=structuredClone(caseRows);applicationRows.splice(0,applicationRows.length,...(Array.isArray(value.applications)?value.applications:[]));appDocument.applications=structuredClone(applicationRows);
 improvementRows.splice(0,improvementRows.length,...(Array.isArray(value.improvements)?value.improvements:[]));
 templateRows.splice(0,templateRows.length,...appDocument.templates);
 workPermitRows.splice(0,workPermitRows.length,...(appDocument.workPermits||[]));
 procedureRows.splice(0,procedureRows.length,...appDocument.procedures);
 remoteKurroLists=structuredClone(value.lists||{});providerContactsByName=structuredClone(value.providerContacts||{});providerDirectory=Array.isArray(value.providerDirectory)?structuredClone(value.providerDirectory):[];clientsLoading=false;
 refreshKurroPeopleOptions();refreshClientOptions();refreshKURROMetrics();renderCenter();renderPending();renderClients();renderCases();renderApplications();renderTemplates();renderWorkPermits();renderProcedures();renderTraining();renderProviders();renderImprovements();renderEconomicAnalysis();renderAccessLogs();
 markSyncSuccess();setDataAlert('');announcePresenceChanges(previousPresence,Array.isArray(value.presenceRecords)?value.presenceRecords:[]);
}
function sapCategory(provider){const name=String(provider||'').toLocaleUpperCase('es');if(/ESTRUCTURAS/.test(name))return 'Mejora';if(/NOVODINAMICA/.test(name))return 'Equipamiento';if(/ORION/.test(name))return 'Formación';if(/CYRASA|RISC|APAVE|EUROCONTROL|MOVISTAR|WATERFIRE|ESPAIS DE SALUT/.test(name))return 'Seguridad / cumplimiento';if(/LINDE|PROPERVALL|MANTENIMIENTOS|PUERTAS|BRICOLAJES/.test(name))return 'Reparación / mantenimiento';if(/DOMENECH|KALAMAZOO|VIVA AQUA|FIC SUMINISTROS/.test(name))return 'Suministro / consumible';if(/ANTICIMEX|ISS FACILITY|DIAGONAL|VITALIS|E COORDINA|IPAT/.test(name))return 'Servicio';return 'Otro'}
function excelSerialDate(value){const n=Number(value);if(!Number.isFinite(n))return '';const d=new Date(Date.UTC(1899,11,30)+Math.round(n)*86400000);return `${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')}/${d.getUTCFullYear()}`}
async function mergeImportedImprovementRows(importRows){const sapByOrder=new Map(importRows.map(row=>[String(row.orderNumber||'').trim(),row]));const mergedRows=improvementRows.map(row=>{const order=String(row.orderNumber||row.request||'').trim(),sap=sapByOrder.get(order);if(!sap)return row;const imported=String(row.id||'').startsWith('sap');return {...row,provider:sap.provider,supplierNumber:sap.supplierNumber,orderNumber:sap.orderNumber,amount:sap.amount,date:sap.date,name:row.name||sap.name,category:row.category||sap.category,status:row.status||sap.status,observations:imported?sap.observations:(row.observations||sap.observations),source:imported?sap.source:row.source}});const existingOrders=new Set(mergedRows.map(row=>String(row.orderNumber||'').trim()).filter(Boolean));const nextImprovements=[...mergedRows,...importRows.filter(row=>!existingOrders.has(String(row.orderNumber||'').trim()))];if(JSON.stringify(nextImprovements)===JSON.stringify(improvementRows))return 0;const changeCount=nextImprovements.length-improvementRows.length;const payload=structuredClone(appDocument);payload.improvements=nextImprovements;payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed);return changeCount}
async function importSapWorkbook(file){if(!firebaseUser){showSyncToast('Inicia sesión para importar el Excel');openFirebaseAuth();return}if(typeof XLSX==='undefined'){showSyncToast('Excel todavía está cargando. Espera un momento y vuelve a intentarlo');return}try{const data=await file.arrayBuffer(),book=XLSX.read(data,{type:'array',cellDates:false}),sheet=book.Sheets[book.SheetNames[0]],matrix=XLSX.utils.sheet_to_json(sheet,{header:1,defval:''});const headers=(matrix.shift()||[]).map(v=>String(v).trim()),idx=key=>headers.indexOf(key),z=idx('Documento de compras'),supplier=idx('Acreedor'),provider=idx('Nombre del proveedor'),reference=idx('Referencia'),gross=idx('Impte.bruto factura'),posted=idx('Fecha contabiliz.'),invoice=idx('Nº documento factura MM');if([z,supplier,provider,reference,gross,posted].some(i=>i<0))throw new Error('No se han encontrado las columnas SAP necesarias.');const groups=new Map();matrix.forEach(row=>{const order=String(row[z]??'').trim();if(!/^4\d{6,}$/.test(order))return;if(!groups.has(order))groups.set(order,[]);groups.get(order).push(row)});const rows=[...groups.entries()].map(([order,items])=>{const first=items[0],refs=[...new Set(items.map(r=>String(r[reference]??'').trim()).filter(Boolean))],invoices=invoice>=0?[...new Set(items.map(r=>String(r[invoice]??'').trim()).filter(Boolean))]:[],amount=items.reduce((sum,r)=>sum+(Number(String(r[gross]??'').replace(',','.'))||0),0),notes=`Importado del export SAP; referencias de factura: ${refs.join(', ')}`+(invoices.length?`; documentos factura MM: ${invoices.join(', ')}`:'');return{id:`sapx-${order}`,name:`Factura ${refs[0]||order}`,category:sapCategory(first[provider]),status:'Finalizado',date:excelSerialDate(first[posted]),provider:String(first[provider]??'').trim(),supplierNumber:String(first[supplier]??'').trim(),orderNumber:order,amount:`${amount.toFixed(2).replace('.',',')} €`,observations:notes,source:'sap-export-importado'}});const count=await mergeImportedImprovementRows(rows);showSyncToast(`${rows.length} pedidos leídos; ${count} líneas nuevas o actualizadas`)}catch(error){showSyncToast(error.message||'No se ha podido importar el Excel')}finally{if($('improvement-sap-import'))$('improvement-sap-import').value=''}}
function normalizeImprovementOrderDates(){let changed=false;const rows=improvementRows.map(row=>{const order=String(row.orderNumber||'').trim(),documentDate=SAP_DOCUMENT_DATES[order];if(!documentDate)return row;const next={...row};/* SAP supplies a default only for empty fields; manual dates must remain editable. */if(!String(next.date||'').trim()){next.date=documentDate;next.detectionDate=next.detectionDate||documentDate;changed=true}if(!String(next.orderDate||'').trim()){next.orderDate=documentDate;changed=true}return next});return{rows,changed}}
async function loadRemoteData(){
 if(DEMO_MODE)return true;
 if(!firebaseUser||editorBusy||document.querySelector('#center-editor.open,#pending-editor.open,#client-editor.open,#case-editor.open,#application-editor.open,#training-editor.open'))return false;
 if(dataLoadInFlight)return dataLoadInFlight;
 const revisionBefore=appRevision;
 dataLoadInFlight=(async()=>{try{
  const doc=await readDocument('appState','main');if(!doc)throw new Error('Firebase no contiene el documento de datos.');
  if(appRevision!==revisionBefore||editorBusy||document.querySelector('#center-editor.open,#pending-editor.open,#client-editor.open,#case-editor.open,#application-editor.open,#training-editor.open'))return false;
  if(doc.revision===appRevision)return true;
  applyConfirmedDocument(doc);
  const dated=normalizeImprovementOrderDates();
  if(dated.changed){const payload=structuredClone(appDocument);payload.improvements=dated.rows;payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed)}catch(error){console.warn('No se pudieron actualizar las fechas de pedido',error)}}
  if(SAP_IMPORT_ROWS.length)await mergeImportedImprovementRows(SAP_IMPORT_ROWS);
  const seen={}; const restored=centerRows.map(row=>{const meta=maintenanceMetaFor(row,seen);if(!meta)return row;const next={...row};if(!String(next.type||'').trim()&&meta[0])next.type=meta[0];if(next.type==='INTERNO')next.provider='';else if(!String(next.provider||'').trim()&&meta[1])next.provider=meta[1];return next});
  const contactsBefore=structuredClone(providerContactsByName);const normalized=moveEmbeddedPeopleToContacts(restored,providerContactsByName);normalized.center=normalized.center.map(row=>({...row,category:canonicalCategory(row.category),provider:canonicalProvider(row.provider)}));providerContactsByName=normalized.contacts;const contactsChanged=JSON.stringify(normalized.contacts)!==JSON.stringify(contactsBefore);const canonicalLists=structuredClone(remoteKurroLists);if(Array.isArray(canonicalLists.category))canonicalLists.category=[...new Set(canonicalLists.category.map(canonicalCategory).filter(Boolean))];
  const providers=normalizeProviderData();providers.center=normalized.center;
  if(JSON.stringify(normalized.center)!==JSON.stringify(centerRows)||contactsChanged||JSON.stringify(canonicalLists)!==JSON.stringify(remoteKurroLists)||providers.changed){const payload=structuredClone(appDocument);payload.center=providers.changed?providers.center:normalized.center;payload.improvements=providers.changed?providers.improvements:improvementRows;payload.lists=providers.changed?providers.lists:canonicalLists;payload.providerContacts=providers.changed?providers.contacts:normalized.contacts;payload.providerDirectory=providers.changed?providers.directory:providerDirectory;payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();try{const confirmed=await writeDocument('appState','main',payload,appRevision);applyConfirmedDocument(confirmed)}catch(error){console.warn('No se pudieron normalizar los contactos y proveedores',error)}}
  return true;
 }catch(error){clientsLoading=false;renderClients();markSyncFailure();setDataAlert('No se han podido actualizar los datos de Firebase. Se conserva la última lectura de esta sesión. Pulsa Actualizar para reintentarlo.');return false}
 finally{dataLoadInFlight=null}})();return dataLoadInFlight;
}
function editorMessage(modal,text){
 if(text==='')modal.dataset.dirty='false';
 let node=modal.querySelector('.save-feedback');
 if(!node){node=document.createElement('p');node.className='save-feedback';node.setAttribute('role','status');modal.querySelector('.modal-actions').before(node)}
 node.classList.remove('success','error','info');if(text)node.classList.add(feedbackTone(text));node.textContent=text;
}
function setEditorBusy(modal,busy){
 editorBusy=busy;modal.setAttribute('aria-busy',String(busy));
 modal.querySelectorAll('button,input,select,textarea').forEach(node=>{if(busy){node.dataset.wasDisabled=String(node.disabled);node.disabled=true}else{node.disabled=node.dataset.wasDisabled==='true';delete node.dataset.wasDisabled}});
}
async function commitEditor(kind,index,changes,modalId,close,remove=false){
 if(editorBusy)return;
 const modal=$(modalId);
 if(!firebaseUser||!appRevision){editorMessage(modal,'Actualiza los datos de Firebase antes de guardar.');return}
 const rows={center:centerRows,pending:pendingRows,clients:clientRows,improvements:improvementRows,cases:caseRows,applications:applicationRows}[kind];
 const oldEvidence=kind==='center'&&index>=0?rows[index]?.evidence:null;
 if(index>=0&&!rows[index]){editorMessage(modal,'Este registro ya no está disponible.');return}
 const payload=structuredClone(appDocument);
 if(kind==='center'&&window.pendingEvidenceMetadata)changes.evidence=window.pendingEvidenceMetadata;
 if(kind==='center'&&window._centerEvidencesToSave!==undefined){changes.evidences=window._centerEvidencesToSave;changes.sharepointUrl=window._sharepointUrlToSave||'';changes.evidence=null;window._centerEvidencesToSave=undefined;window._sharepointUrlToSave=undefined}
 if(kind==='center'&&index<0&&!changes.id)changes.id=crypto.randomUUID();
 payload[kind]=(Array.isArray(rows)?rows:[]).map(row=>({...row}));
 if(remove)payload[kind].splice(index,1);
 else if(index<0)payload[kind].push({...changes,id:changes.id||crypto.randomUUID()});
 else payload[kind][index]={...payload[kind][index],...changes};
 payload.lists=mergedKurroLists();if(kind==='center'&&Array.isArray(payload.lists.category))payload.lists.category=payload.lists.category.filter(value=>!retiredCenterCategories.includes(value));payload.providerContacts=structuredClone(providerContactsByName);payload.updated=new Date().toISOString();payload.lastMutation=crypto.randomUUID();
 const revision=appRevision,intent=JSON.stringify({kind,index,changes,remove});
 setEditorBusy(modal,true);editorMessage(modal,remove?'Eliminando…':'Guardando…');
 try{
  if(uncertainSave){
   const current=await readDocument('appState','main');
   if(current?.value.lastMutation===uncertainSave.lastMutation){
    const sameIntent=uncertainIntent===intent;
    uncertainSave=null;uncertainIntent=null;
    if(!sameIntent){
     appRevision=null;
     editorMessage(modal,'El intento anterior sí se guardó. Conserva los cambios posteriores de este formulario, cancela y pulsa Actualizar antes de volver a editar.');return;
    }
    applyConfirmedDocument(current);setEditorBusy(modal,false);modal.dataset.dirty="false";close();showSyncToast('Guardado confirmado');return;
   }
   uncertainSave=null;
  }
  uncertainSave=payload;uncertainIntent=intent;
  const confirmed=await writeDocument('appState','main',payload,revision);
  if(oldEvidence&&changes.evidence&&oldEvidence.path!==changes.evidence.path)deleteEvidence(oldEvidence).catch(()=>{});
  uncertainSave=null;applyConfirmedDocument(confirmed);setEditorBusy(modal,false);modal.dataset.dirty="false";close();showSyncToast(remove?'Registro eliminado':'Cambios guardados');
 }catch(error){
  if(error.message==='CONFLICT')uncertainSave=null;
  markSyncFailure();
  const detail=error.status?` (${error.status})`:'';
  editorMessage(modal,error.message==='CONFLICT'?'Hay cambios más recientes en Firebase. Tu formulario sigue intacto: copia lo que necesites, cancela y pulsa Actualizar antes de volver a editar.':`No se ha confirmado el guardado${detail}. Tu formulario sigue intacto. Comprueba la conexión y vuelve a pulsar Guardar.`);
 }finally{setEditorBusy(modal,false)}
}
async function saveCenterEditorFlexible(){
 const frequency=$('edit-frequency').value==='custom'?$('edit-frequency-custom').value.trim():$('edit-frequency').value;
 const providerValue=$('edit-provider')?.value.trim()||'';const changes={activity:sentenceCaseIfAllCaps($('edit-activity').value),category:canonicalCategory($('edit-category').value)||'Otros',frequency:canonicalFrequency(frequency),last:$('edit-last').value?dateFromEditor($('edit-last').value):'',next:$('edit-next').value?dateFromEditor($('edit-next').value):'',owner:canonicalOwner($('edit-owner').value),type:$('edit-type')?.value||'INTERNO',provider:providerValue==='Ninguno'?'':canonicalProvider(providerValue),providerContactId:$('edit-provider-contact')?.value||'',action:sentenceCaseIfAllCaps($('edit-action').value),status:$('edit-status').value};
 if(!changes.activity){editorMessage($('center-editor'),'Escribe una actividad.');return}
 return commitEditor('center',centerEditorIndex,changes,'center-editor',closeCenterEditor);
}
async function savePendingEditor(){
 const text=sentenceCaseIfAllCaps($('pending-edit-text').value);if(!text){editorMessage($('pending-editor'),'Escribe el pendiente.');return}
 return commitEditor('pending',pendingEditorIndex,{text,person:$('pending-edit-person').value,priority:$('pending-edit-priority').value,status:$('pending-edit-status').value,date:$('pending-edit-date').value?pendingDateFromEditor($('pending-edit-date').value):'',comments:sentenceCaseIfAllCaps($('pending-edit-comments').value),updated:$('pending-edit-updated').value?pendingDateFromEditor($('pending-edit-updated').value):formatDate(new Date())},'pending-editor',closePendingEditor);
}
async function saveClientEditor(){
 const text=$('client-edit-text').value.trim();if(!text){editorMessage($('client-editor'),'Escribe la gestión.');return}
 return commitEditor('clients',clientEditorIndex,{text:sentenceCaseIfAllCaps(text),clientNumber:$('client-edit-number').value.trim(),client:$('client-edit-client').value,contact:$('client-edit-contact').value.trim(),priority:$('client-edit-priority').value,status:$('client-edit-status').value,date:$('client-edit-date').value?clientDateFromEditor($('client-edit-date').value):'',comments:sentenceCaseIfAllCaps($('client-edit-comments').value),updated:formatDate(new Date())},'client-editor',closeClientEditor);
}
async function deleteCenterEditor(){if(centerEditorIndex>=0&&confirm('¿Quieres eliminar esta actividad?'))return commitEditor('center',centerEditorIndex,null,'center-editor',closeCenterEditor,true)}
async function deleteClientEditor(){if(clientEditorIndex>=0&&confirm('¿Quieres eliminar esta gestión?'))return commitEditor('clients',clientEditorIndex,null,'client-editor',closeClientEditor,true)}
async function importDirectoryWorkbook(){return}

async function fetchWithTimeout(url,options={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 try{return await fetch(url,{...options,signal:options.signal||controller.signal})}finally{clearTimeout(timer)}
}
function allowEditorClose(id){
 if(editorBusy)return false;
 const modal=$(id);
 if(modal.dataset.dirty==='true'&&!confirm('Hay cambios sin guardar. ¿Quieres descartarlos y cerrar?'))return false;
 modal.dataset.dirty='false';uncertainSave=null;uncertainIntent=null;return true;
}
for(const id of ['center-editor','pending-editor','client-editor','case-editor','application-editor','improvement-editor','provider-editor','template-editor','procedure-editor','training-editor','firebase-auth']){
 const modal=$(id);for(const event of ['input','change'])modal.addEventListener(event,()=>{modal.dataset.dirty='true'});
}
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 const open=[...document.querySelectorAll('.modal.open')];
 const modal=open[open.length-1];
 if(!modal)return;
 const close=modal.querySelector('.modal-close');
 if(close){
  const dirty=modal.dataset.dirty==='true';
  const message=dirty?'Hay cambios sin guardar. ¿Quieres salir y perderlos?':'¿Quieres salir de esta ventana?';
  if(!confirm(message))return;
  event.preventDefault();
  modal.dataset.dirty='false';
  close.click();
 }
});

window.addEventListener('beforeunload',event=>{
 if(editorBusy||directoryImportBusy||document.querySelector('.modal.open[data-dirty="true"]')){event.preventDefault();event.returnValue=''}
});

async function deletePendingEditor(){if(editorBusy)return;if(pendingEditorIndex>=0&&confirm('¿Quieres eliminar este seguimiento? Esta acción no se puede deshacer.'))return commitEditor('pending',pendingEditorIndex,null,'pending-editor',closePendingEditor,true)}

function madridDateKey(timestamp) {
 const date = new Date(timestamp);
 if (!timestamp || !Number.isFinite(date.getTime())) return '';
 const parts = Object.fromEntries(madridDateFormat.formatToParts(date).map(({type, value}) => [type, value]));
 return `${parts.year}-${parts.month}-${parts.day}`;
}
function validPresenceCleanupDate(value) {
 return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  madridDateKey(`${value}T12:00:00Z`) === value;
}
function presenceCleanupMatches(row, start, end) {
 const day = madridDateKey(row.entry);
 return !row.annulledAt && Boolean(row.exit || row.correction) && day >= start && day <= end;
}

let tabletPresenceDocument=null;
window.addEventListener('message', async event => {
 const frame = document.getElementById('presence-frame');
 if (!frame || event.origin !== location.origin || event.source !== frame.contentWindow) return;
 const {request, operation, movement} = event.data || {};
 if (!request || !['load', 'save', 'directory-save', 'export-snapshot', 'cleanup'].includes(operation)) return;
 const respond = data => event.source.postMessage({presenceReply: request, ...data}, location.origin);
 try {
  if (DEMO_MODE || !firebaseUser || !appRevision || document.body.classList.contains('auth-locked')) {
   throw new Error('Inicia sesión en la web para acceder al registro.');
  }
  if (window.TABLET_MODE && ['export-snapshot', 'cleanup'].includes(operation)) {
   throw new Error('Esta operación está disponible en la web de escritorio.');
  }
  let doc = operation === 'load' && window.TABLET_MODE && tabletPresenceDocument
   ? tabletPresenceDocument : await readDocument('appState', 'main');
  if(operation==='load'&&window.TABLET_MODE)tabletPresenceDocument=null;
  if (!doc?.revision) throw new Error('No se pudo abrir el registro en Firebase.');
  const providers = purchaseProviderOptions();
  const uppercasePresenceValue = value => typeof value === 'string' ? value.toLocaleUpperCase('es-ES') : value;
  const key = value => String(value || '').trim().toLocaleLowerCase('es');
  const companyKey = presenceCompanyKey;
  let savedAt;
  let removed = 0;
  if (operation === 'cleanup') {
   const {start, end, revision} = movement || {};
   if (!validPresenceCleanupDate(start) || !validPresenceCleanupDate(end) || start > end) {
    throw new Error('Selecciona un tramo de fechas válido.');
   }
   if (revision !== doc.revision) {
    throw new Error('Los datos han cambiado desde la descarga. Descarga un Excel actualizado antes de limpiar.');
   }
   const records = doc.value.presenceRecords || [];
   const remaining = records.filter(row => !presenceCleanupMatches(row, start, end));
   removed = records.length - remaining.length;
   if (removed) {
    savedAt = new Date().toISOString();
    const payload = {...doc.value, presenceRecords: remaining, updated: savedAt, lastMutation: crypto.randomUUID()};
    doc = await writeDocument('appState', 'main', payload, doc.revision, false);
    applyConfirmedDocument(doc);
   }
  }
  if (operation === 'directory-save') {
   if (window.TABLET_MODE) throw new Error('La gestión del personal se realiza desde la web de escritorio.');
   const requestedCompany = uppercasePresenceValue(movement?.company);
   const company = presenceInternalCompany(requestedCompany);
   const requestedNames = Array.isArray(movement?.names) ? movement.names : [];
   const names = [...new Set(requestedNames.map(uppercasePresenceValue).map(name => String(name || '').trim()).filter(Boolean))];
   if (!company || !names.length || names.length > 50 || names.some(name => name.length > 100)) throw new Error('Revisa la empresa y los nombres (máximo 50 personas).');
   const payload = structuredClone(doc.value);
   const people = payload.providerContacts ||= {};
   const contacts = people[INTERNAL_CONTACTS_KEY] ||= [];
   let added = 0;
   for (const name of names) {
    let existing = contacts.find(person => key(person.name) === key(name) && companyKey(person.company || '') === companyKey(company));
    if (!existing) {
     contacts.push({id: crypto.randomUUID(), name, company, identification: '', role: '', phone: '', email: '', presenceInternal: true});
     added++;
    } else {
     existing.name = name;
     existing.company = company;
     existing.presenceInternal = true;
     if (!existing.identification) existing.identification = '';
    }
   }
   payload.updated = new Date().toISOString();
   payload.lastMutation = crypto.randomUUID();
   doc = await writeDocument('appState', 'main', payload, doc.revision, false);
   savedAt = payload.updated;
   if (window.TABLET_MODE) { appRevision = doc.revision; appDocument = structuredClone(doc.value); tabletPresenceDocument = doc; }
   else applyConfirmedDocument(doc);
   respond({records: doc.value.presenceRecords || [], names: Object.entries(doc.value.providerContacts || {}).flatMap(([group, entries]) =>
    (Array.isArray(entries) ? entries : []).filter(contact => contact.name).map(contact => {
     const internalCompany = presenceInternalCompany(contact.company || group);
     const habitual = group === INTERNAL_CONTACTS_KEY && contact.presenceInternal === true && internalCompany;
     return {name: contact.name, identification: contact.identification || '', company: internalCompany || contact.company || (group === INTERNAL_CONTACTS_KEY ? '' : group), type: habitual ? 'Internos' : 'Externos'};
    })), providers, savedAt, directoryAdded: added, directorySaved: names.length});
   return;
  }
  if (operation === 'load') {
   const normalized = structuredClone(doc.value);
   const recordFields = ['name', 'company', 'identification', 'escort', 'badge', 'vehicle', 'host'];
   for (const row of normalized.presenceRecords || []) {
    for (const field of recordFields) if (typeof row[field] === 'string') row[field] = uppercasePresenceValue(row[field]);
   }
   for (const contacts of Object.values(normalized.providerContacts || {})) {
    if (!Array.isArray(contacts)) continue;
    for (const contact of contacts) {
     for (const field of ['name', 'role', 'company', 'identification']) {
      if (typeof contact[field] === 'string') contact[field] = uppercasePresenceValue(contact[field]);
     }
    }
   }
   if (JSON.stringify(normalized) !== JSON.stringify(doc.value)) {
    normalized.updated = new Date().toISOString();
    normalized.lastMutation = crypto.randomUUID();
    try {
     doc = await writeDocument('appState', 'main', normalized, doc.revision, false);
     if (window.TABLET_MODE) { appRevision = doc.revision; appDocument = structuredClone(doc.value); tabletPresenceDocument = doc; }
     else applyConfirmedDocument(doc);
    } catch (error) {
     console.warn('No se pudieron convertir a mayúsculas los datos de presencia', error);
    }
   }
  }
  if (operation === 'save') {
   const {type, entry, leaflet, signature, isNew, correctPending} = movement || {};
   const name = uppercasePresenceValue(movement?.name);
   const company = uppercasePresenceValue(movement?.company);
   const identification = uppercasePresenceValue(movement?.identification);
   const escort = uppercasePresenceValue(movement?.escort);
   const badge = uppercasePresenceValue(movement?.badge);
   const vehicle = uppercasePresenceValue(movement?.vehicle);
   const host = uppercasePresenceValue(movement?.host);
   if (!['Internos', 'Externos'].includes(type) || typeof entry !== 'boolean' || typeof name !== 'string' ||
       !name.trim() || name.length > 100 || typeof company !== 'string' || company.length > 100 ||
       typeof escort !== 'string' || escort.length > 100 || typeof badge !== 'string' || badge.length > 40 ||
       typeof identification !== 'string' || !identification.trim() || identification.length > 35 ||
       typeof vehicle !== 'string' || vehicle.length > 20 || typeof host !== 'string' || host.length > 100 ||
       !['', 'Sí', 'No'].includes(leaflet) ||
       ((entry || type === 'Internos') && !company.trim()) ||
       (type === 'Internos' && !PRESENCE_INTERNAL_COMPANIES.includes(company)) ||
       ((typeof signature !== 'string' || signature.length > 60000 ||
       !/^data:image\/png;base64,[a-z0-9+/]+=*$/i.test(signature)))) {
    throw new Error('Revisa los datos del registro y la firma.');
   }
   const payload = structuredClone(doc.value);
   const contacts = payload.providerContacts ||= {};
   const records = payload.presenceRecords ||= [];
   const open = records.filter(row => row.type === type && key(row.name) === key(name) &&
    companyKey(row.company) === companyKey(company) && !row.exit && !row.correction && !row.annulledAt);
   if (open.length > 1) throw new Error('Hay varias entradas abiertas para esta persona.');
   const current = open[0];
   const now = new Date().toISOString();
   if (entry && current) {
    if (correctPending !== current.entry) throw new Error('La entrada pendiente ha cambiado. Actualiza el registro.');
    current.correction = now;
   }
   if (entry) {
    records.push({type, name, company, identification, escort, badge, vehicle, host, leaflet, entry: now, entrySignature: signature || ''});
    if (isNew || type === 'Internos' || identification) {
     const provider = providers.find(item => companyKey(item) === companyKey(company));
     const group = type === 'Internos' ? INTERNAL_CONTACTS_KEY :
      (provider && (Object.keys(contacts).find(item => companyKey(item) === companyKey(provider)) || provider)) || canonicalProvider(company);
     if (group) {
      const people = contacts[group] ||= [];
      const existing = people.find(person => key(person.name) === key(name) &&
        (type === 'Externos' || !person.company || companyKey(person.company) === companyKey(company)));
      if (!existing) {
       people.push({id: crypto.randomUUID(), name, company, identification, role: '', phone: '', email: '',
        ...(type === 'Internos' ? {presenceInternal: true} : {})});
      } else {
       if (!existing.identification && identification) existing.identification = identification;
       if (!existing.company && company) existing.company = company;
       if (type === 'Internos' && isNew) {
        existing.company = company;
        existing.presenceInternal = true;
       }
      }
     }
    }
   } else {
    if (!current) throw new Error('No hay una entrada abierta para esta persona.');
    current.exit = now;
    if (type === 'Internos') {
     if (!current.escort && escort) current.escort = escort;
     if (!current.badge && badge) current.badge = badge;
     if (!current.vehicle && vehicle) current.vehicle = vehicle;
    }
    if (!current.identification && identification) current.identification = identification;
    if (type === 'Externos') {
     if (!current.host && host) current.host = host;
     if (!current.leaflet && leaflet) current.leaflet = leaflet;
    }
    current.exitSignature = signature || '';
   }
   payload.updated = now;
   payload.lastMutation = crypto.randomUUID();
   doc = await writeDocument('appState', 'main', payload, doc.revision, false);
   savedAt = now;
   if(window.TABLET_MODE){appRevision=doc.revision;appDocument=structuredClone(doc.value);tabletPresenceDocument=doc}
   else applyConfirmedDocument(doc);
  }
  const names = Object.entries(doc.value.providerContacts || {}).flatMap(([group, entries]) =>
   (Array.isArray(entries) ? entries : []).filter(contact => contact.name).map(contact => {
    const internalCompany = presenceInternalCompany(contact.company || group);
    const habitual = group === INTERNAL_CONTACTS_KEY && contact.presenceInternal === true && internalCompany;
    return {name: contact.name, identification: contact.identification || '',
     company: internalCompany || contact.company || (group === INTERNAL_CONTACTS_KEY ? '' : group),
     type: habitual ? 'Internos' : 'Externos'};
   }));
  respond({records: doc.value.presenceRecords || [], names: names.filter(person => person.company), providers, savedAt, revision: doc.revision, removed});
 } catch (error) {
  respond({error: error.message === 'CONFLICT' ? (operation === 'cleanup' ? 'El registro ha cambiado. Descarga de nuevo antes de limpiar.' : 'El registro ha cambiado. Actualiza e inténtalo de nuevo.') : error.message});
 }
});

document.getElementById('presence-nav')?.addEventListener('click', () => {
 const frame = document.getElementById('presence-frame');
 const source = window.TABLET_MODE ? `${frame?.dataset.source}&terminal=1` : frame?.dataset.source;
 if (frame && firebaseUser && source && frame.getAttribute('src') !== source) frame.src = source;
});
