import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDayMonthShort,
  formatDateDMY,
  getRoleDisplayLabel,
  getAttendanceStatusPresentation,
  getEventTypeLabel,
  getViewTitleMeta,
} from './formatters';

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

test('getRoleDisplayLabel maps system roles to consistent institutional labels', () => {
  assert.equal(getRoleDisplayLabel('directivo'), 'Dirección');
  assert.equal(getRoleDisplayLabel('personal'), 'Profesor');
  assert.equal(getRoleDisplayLabel('administrativo'), 'Administrativo');
  assert.equal(getRoleDisplayLabel('obrero'), 'Obrero');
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
