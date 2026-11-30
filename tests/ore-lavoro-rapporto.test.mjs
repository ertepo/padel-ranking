import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmtGiornoRapporto, periodoContato, righeRapporto } from '../src/lib/ore-lavoro/rapporto.ts';

const IO = 'io', LUDO = 'ludo';
const t = (data, i, f, staff_id = IO) => ({ data, ora_inizio: i, ora_fine: f, staff_id, club: 'cingoli', attivita: 'tennis' });
const e = (id, data, i, f, assente_id, sostituto_id, extra = {}) => ({
  id, data, ora_inizio: i, ora_fine: f, assente_id, sostituto_id, club: 'cingoli', attivita: 'tennis', note: null, privata: false, ...extra,
});

test('righe in ordine, con assenze, sostituzioni, note; niente private né eliminate', () => {
  const previsti = [t('2026-09-15', '16:00:00', '18:00:00'), t('2026-09-16', '16:00:00', '18:00:00'), t('2026-09-14', '17:00:00', '19:00:00')];
  const eccezioni = [
    e('a', '2026-09-16', '16:00:00', '18:00:00', IO, LUDO),
    e('b', '2026-09-17', '18:00:00', '20:00:00', LUDO, IO, { note: 'campo 2' }),
    e('c', '2026-09-17', '15:00:00', '16:00:00', null, IO, { privata: true }),
    e('d', '2026-09-14', '18:00:00', '19:00:00', IO, null, { eliminata: true }),
  ];
  const righe = righeRapporto(IO, previsti, eccezioni, new Map([['2026-09-15', 'pioggia']]));
  assert.deepEqual(
    righe.map((r) => [r.data, r.inizio, r.fine, r.tipo, r.assente_id ?? r.sostituto_id ?? null, r.note]),
    [
      ['2026-09-14', 1020, 1080, 'lavorato', null, null],
      ['2026-09-15', 960, 1080, 'lavorato', null, 'pioggia'],
      ['2026-09-16', 960, 1080, 'assente', LUDO, null],
      ['2026-09-17', 1080, 1200, 'extra', LUDO, 'campo 2'],
    ],
  );
  assert.deepEqual(periodoContato(righe), { dal: '2026-09-14', inizio: 1020, al: '2026-09-17', fine: 1200 });
  assert.equal(fmtGiornoRapporto('2026-09-14'), 'Lun 14 settembre');
});

test('assenze senza sostituto: fuori dal rapporto', () => {
  const righe = righeRapporto(IO, [t('2026-09-15', '16:00:00', '18:00:00')], [e('a', '2026-09-15', '16:00:00', '18:00:00', IO, null, { note: 'dedotta da CSV' })]);
  assert.deepEqual(righe, []);
  assert.equal(periodoContato(righe), null);
});

test('solo assenze sostituite: nessuna ora contata', () => {
  const righe = righeRapporto(IO, [t('2026-09-15', '16:00:00', '18:00:00')], [e('a', '2026-09-15', '16:00:00', '18:00:00', IO, LUDO)]);
  assert.equal(righe.length, 1);
  assert.equal(periodoContato(righe), null);
});
