// Righe del rapporto delle ore da farsi pagare: un turno per riga, in ordine
// di giorno e di orario ("Lun 15 settembre dalle 16:00 alle 18:00", "… ASSENTE
// sostituito da X", "… note: …"). Le ore private non ci sono (le paga il
// cliente); nemmeno le parti eliminate e le assenze senza sostituto.
import { GIORNI_BREVI, MESI, isoDow, minutiToTime } from '../time-grid.ts';
import { segmentiPeriodo } from './segmenti.ts';
import type { Eccezione, TurnoPrevisto } from './types';

export interface RigaRapporto {
  data: string;
  inizio: number;
  fine: number;
  /** lavorato: turno fisso; extra: sostituzione o ora in più; assente: non conta. */
  tipo: 'lavorato' | 'extra' | 'assente';
  /** Chi è stato sostituito (extra) o chi ha sostituito (assente). */
  assente_id?: string | null;
  sostituto_id?: string | null;
  note?: string | null;
}

export function righeRapporto(
  staffId: string,
  previsti: TurnoPrevisto[],
  eccezioni: Eccezione[],
  /** Note del giorno: vanno sulla prima riga di quel giorno. */
  noteGiorno: Map<string, string> = new Map(),
): RigaRapporto[] {
  const righe: RigaRapporto[] = [];
  for (const s of segmentiPeriodo(staffId, previsti, eccezioni, false)) {
    if (s.tipo !== 'lavorato' && s.tipo !== 'extra' && s.tipo !== 'assente') continue;
    const e = s.eccezione;
    if (e?.privata) continue;
    // Le assenze vanno nel rapporto solo se qualcuno ha sostituito (non quelle dedotte, es. dal CSV).
    if (s.tipo === 'assente' && !e?.sostituto_id) continue;
    righe.push({
      data: s.data,
      inizio: s.inizio,
      fine: s.fine,
      tipo: s.tipo,
      ...(s.tipo === 'extra' ? { assente_id: e?.assente_id ?? null } : {}),
      ...(s.tipo === 'assente' ? { sostituto_id: e?.sostituto_id ?? null } : {}),
      note: e?.note || null,
    });
  }
  righe.sort((a, b) => a.data.localeCompare(b.data) || a.inizio - b.inizio || a.fine - b.fine);

  const fatte = new Set<string>();
  for (const r of righe) {
    const nota = noteGiorno.get(r.data);
    if (!nota || fatte.has(r.data)) continue;
    fatte.add(r.data);
    r.note = r.note ? `${nota} · ${r.note}` : nota;
  }
  return righe;
}

/** "Lun 15 settembre" */
export function fmtGiornoRapporto(iso: string): string {
  return `${GIORNI_BREVI[isoDow(iso) - 1]} ${Number(iso.slice(8, 10))} ${MESI[Number(iso.slice(5, 7)) - 1]}`;
}

/** Dalla prima ora contata all'ultima (le assenze non contano), o null se non ce ne sono. */
export function periodoContato(righe: RigaRapporto[]): { dal: string; inizio: number; al: string; fine: number } | null {
  const contate = righe.filter((r) => r.tipo !== 'assente');
  if (!contate.length) return null;
  const prima = contate[0];
  const ultima = contate.reduce((u, r) => (r.data > u.data || (r.data === u.data && r.fine > u.fine) ? r : u));
  return { dal: prima.data, inizio: prima.inizio, al: ultima.data, fine: ultima.fine };
}

/** "Lun 15 settembre alle 16:00" */
export const fmtMomento = (data: string, minuti: number) => `${fmtGiornoRapporto(data)} alle ${minutiToTime(minuti)}`;
