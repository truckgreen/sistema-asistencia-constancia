import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLocalIsoDate,
  formatDayMonthShort,
  formatDateDMY,
  getRoleDisplayLabel,
  getAttendanceStatusPresentation,
  getEventTypeLabel,
  getViewTitleMeta,
  filterAssignmentsForUser,
  getAssignmentScopeLabel,
} from './formatters';
import {
  isPdfFilenameAndMime,
  isValidPdfDataUrl,
  serializePdfAttachment,
  parsePdfAttachment,
  validateServerPdfAttachment,
} from './attachments';

const SAMPLE_PDF_BASE64 = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF').toString('base64');
const SAMPLE_PDF_DATA_URL = `data:application/pdf;base64,${SAMPLE_PDF_BASE64}`;

test('getLocalIsoDate formats local calendar date as YYYY-MM-DD', () => {
  assert.equal(getLocalIsoDate(new Date(2026, 10, 30, 23, 55, 0)), '2026-11-30');
  assert.equal(getLocalIsoDate(new Date(2026, 0, 5, 0, 5, 0)), '2026-01-05');
});

test('formatDayMonthShort formats localized Spanish day and month accurately (never hardcoded oct)', () => {
  assert.equal(formatDayMonthShort(new Date(2026, 0, 5)), '5 ene');
  assert.equal(formatDayMonthShort(new Date(2026, 9, 14)), '14 oct');
  assert.equal(formatDayMonthShort(new Date(2026, 10, 29)), '29 nov');
  assert.equal(formatDayMonthShort(new Date(2026, 11, 24)), '24 dic');
});

test('formatDateDMY converts ISO dates to DD/MM/YYYY cleanly', () => {
  assert.equal(formatDateDMY('2026-11-29'), '29/11/2026');
  assert.equal(formatDateDMY('2026-03-08T07:35:00Z'), '08/03/2026');
  assert.equal(formatDateDMY(''), '—');
});

test('getRoleDisplayLabel maps system roles including general to consistent institutional labels', () => {
  assert.equal(getRoleDisplayLabel('general'), 'General (Todo el personal)');
  assert.equal(getRoleDisplayLabel('directivo'), 'Dirección');
  assert.equal(getRoleDisplayLabel('personal'), 'Profesor');
  assert.equal(getRoleDisplayLabel('administrativo'), 'Administrativo');
  assert.equal(getRoleDisplayLabel('obrero'), 'Obrero');
});

test('filterAssignmentsForUser matches general, role, department, and individual assignments sorted by priority', () => {
  const assignments = [
    { id: 1, plantilla_id: 10, rol: 'general', fecha_inicio: '2026-01-01', prioridad: 5, creada_en: '' },
    { id: 2, plantilla_id: 20, rol: 'administrativo', fecha_inicio: '2026-01-01', prioridad: 10, creada_en: '' },
    { id: 3, plantilla_id: 30, departamento: 'Ciencias', fecha_inicio: '2026-01-01', prioridad: 20, creada_en: '' },
    { id: 4, plantilla_id: 40, usuario_id: 7, fecha_inicio: '2026-01-01', prioridad: 30, creada_en: '' },
    { id: 5, plantilla_id: 50, usuario_id: 99, fecha_inicio: '2026-01-01', prioridad: 30, creada_en: '' },
  ];

  const profMatches = filterAssignmentsForUser(assignments, { id: 7, rol: 'personal', departamento: 'Ciencias' });
  assert.deepEqual(profMatches.map(a => a.id), [4, 3, 1]);

  const adminMatches = filterAssignmentsForUser(assignments, { id: 8, rol: 'administrativo', departamento: 'Secretaría' });
  assert.deepEqual(adminMatches.map(a => a.id), [2, 1]);

  const obreroMatches = filterAssignmentsForUser(assignments, { id: 9, rol: 'obrero', departamento: 'Portería' });
  assert.deepEqual(obreroMatches.map(a => a.id), [1]);

  assert.equal(getAssignmentScopeLabel({ rol: 'general' }), 'General · Todo el personal');
});

test('PDF attachment validation rejects non-PDFs and accepts genuine PDF payloads', () => {
  assert.equal(isPdfFilenameAndMime('constancia.pdf', 'application/pdf'), true);
  assert.equal(isPdfFilenameAndMime('foto.png', 'image/png'), false);
  assert.equal(isPdfFilenameAndMime('fake.pdf', 'image/jpeg'), false);

  assert.equal(isValidPdfDataUrl(SAMPLE_PDF_DATA_URL), true);
  assert.equal(isValidPdfDataUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isValidPdfDataUrl('javascript:alert(1)'), false);

  const encoded = serializePdfAttachment('reposo.pdf', SAMPLE_PDF_DATA_URL);
  const parsed = parsePdfAttachment(encoded);
  assert.equal(parsed?.name, 'reposo.pdf');
  assert.equal(parsed?.dataUrl, SAMPLE_PDF_DATA_URL);

  assert.equal(parsePdfAttachment('javascript:alert(1)')?.dataUrl, null);
  assert.equal(validateServerPdfAttachment(encoded).ok, true);
  assert.equal(validateServerPdfAttachment('constancia.jpg').ok, false);
  assert.equal(
    validateServerPdfAttachment(JSON.stringify({ name: 'bad.pdf', dataUrl: 'data:text/plain;base64,aG9sYQ==' })).ok,
    false
  );
});

test('getAttendanceStatusPresentation maps status strings to label + semantic tone', () => {
  assert.deepEqual(getAttendanceStatusPresentation('A tiempo'), {
    label: 'A tiempo',
    tone: 'success',
  });
  assert.deepEqual(getAttendanceStatusPresentation('Tarde'), {
    label: 'Con retraso',
    tone: 'warning',
  });
  assert.deepEqual(getAttendanceStatusPresentation('Inasistencia Reportada'), {
    label: 'Por revisar',
    tone: 'info',
  });
  assert.deepEqual(getAttendanceStatusPresentation('Inasistencia Rechazada'), {
    label: 'Rechazada',
    tone: 'danger',
  });
});

test('getEventTypeLabel & getViewTitleMeta return valid titles', () => {
  assert.equal(getEventTypeLabel('clase'), 'Cátedra');
  assert.equal(getEventTypeLabel('feriado'), 'Feriado');
  assert.equal(getViewTitleMeta('qr_station').title, 'Estación QR de Portería');
});
