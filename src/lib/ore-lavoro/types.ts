// Tipi condivisi tra API e componenti delle ore di lavoro. Date "AAAA-MM-GG",
// orari "HH:MM" o "HH:MM:SS" come li restituisce Postgres.

import type { RigaRapporto } from './rapporto';

export type Ruolo = 'maestro' | 'collaboratore';
export type Club = 'cingoli' | 'poggio';
export type Attivita = 'tennis' | 'atletica';

export const CLUB: Record<Club, string> = { cingoli: 'Cingoli', poggio: 'Poggio' };
export const ATTIVITA: Record<Attivita, string> = { tennis: 'Tennis', atletica: 'Atletica' };

export interface Staff {
  id: string;
  nome: string;
  ruolo: Ruolo;
  colore: string;
  sono_io: boolean;
  attivo: boolean;
  note: string | null;
  /** Persona affiancata (es. il partner): i suoi turni si possono mostrare sempre. */
  affiancato_id?: string | null;
  /** Lavora al tennis (false: ha solo impegni personali). Assente prima della migrazione 20261128. */
  tennis?: boolean;
}

/** Colori degli impegni personali (chiave salvata nel database → colore). */
export const COLORI_IMPEGNO = {
  rosso: '#fca5a5',
  arancio: '#fdba74',
  giallo: '#fef08a',
  verde: '#d9f99d',
  acqua: '#99f6e4',
  azzurro: '#bfdbfe',
  viola: '#ddd6fe',
  rosa: '#fbcfe8',
} as const;

export type ColoreImpegno = keyof typeof COLORI_IMPEGNO;

export function isColoreImpegno(value: unknown): value is ColoreImpegno {
  return typeof value === 'string' && Object.hasOwn(COLORI_IMPEGNO, value);
}

/** Impegno personale (non di lavoro, non conta nelle ore). */
export interface Impegno {
  id: string;
  staff_id: string;
  data: string;
  ora_inizio: string;
  ora_fine: string;
  titolo: string;
  colore: ColoreImpegno;
  note: string | null;
  gruppo_id: string | null;
}

/** Colore fisso di una persona (per i suoi blocchi nella vista dell'altra). */
export function coloreDi(s: Staff | null | undefined): string {
  return s && /^#[0-9a-f]{6}$/i.test(s.colore) && s.colore.toLowerCase() !== '#000000' ? s.colore : COLORI.affiancato;
}

export interface TurnoPrevisto {
  data: string;
  ora_inizio: string;
  ora_fine: string;
  staff_id: string;
  club: Club;
  attivita: Attivita;
  /** Il turno dell'orario ricorrente da cui nasce. */
  slot_id: string;
}

export interface Eccezione {
  id: string;
  data: string;
  ora_inizio: string;
  ora_fine: string;
  assente_id: string | null;
  sostituto_id: string | null;
  club: Club;
  attivita: Attivita;
  note: string | null;
  /** Ora privata: pagata dal cliente, non conta nelle ore (assente null). Manca prima della migrazione 20261129. */
  privata?: boolean;
  /** Eccezioni create insieme da una ripetizione. Manca prima della migrazione 20261130. */
  gruppo_id?: string | null;
  /** Parte di turno eliminata: conta come assenza ma non si disegna. Manca prima della migrazione 20261130. */
  eliminata?: boolean;
}

/** Un pagamento ricevuto dal datore di lavoro: le ore si contano da quel giorno. */
export interface Pagamento {
  id: string;
  data: string;
  note: string | null;
}

/** Ore dall'ultimo pagamento a oggi, da farsi pagare. */
export interface DaPagare {
  dal: string;
  al: string;
  minuti_previsti: number;
  minuti_lavorati: number;
  minuti_sostituzioni: number;
  minuti_assenza: number;
  /** I turni del periodo, uno per riga (per il rapporto da stampare). */
  righe?: RigaRapporto[];
}

/** Un turno dell'orario ricorrente. giorno_settimana: 1=lunedì ... 7=domenica. */
export interface TurnoOrario {
  id: string;
  giorno_settimana: number;
  ora_inizio: string;
  ora_fine: string;
  club: Club;
  attivita: Attivita;
}

/** Un periodo di validità dell'orario di un maestro (valido_al null = in corso). */
export interface PeriodoOrario {
  id: string;
  valido_dal: string;
  valido_al: string | null;
  note: string | null;
  turni: TurnoOrario[];
}

export type OperazioneOrario =
  | { op: 'add'; giorno_settimana: number; ora_inizio: string; ora_fine: string; club: Club; attivita: Attivita }
  | { op: 'update'; slot_id: string; ora_inizio?: string; ora_fine?: string; club?: Club; attivita?: Attivita }
  | { op: 'delete'; slot_id: string };

export interface SostitutoMinuti {
  sostituto_id: string;
  sostituto: string;
  minuti: number;
}

export interface GiornoOre {
  data: string;
  minuti_previsti: number;
  minuti_lavorati: number;
  minuti_assenza: number;
  minuti_sostituito: number;
  minuti_assente_senza_sostituto: number;
  minuti_sostituzioni: number;
  minuti_differenza: number;
  da_verificare: boolean;
  nota_giorno: string | null;
  /** Chi l'ha sostituito quel giorno e per quanti minuti (dentro i suoi turni). */
  sostituito_da: { sostituto_id: string | null; sostituto: string | null; minuti: number }[];
  /** Chi ha sostituito lui (assente null = ore extra), minuti della fascia. */
  sostituzioni: { assente_id: string | null; assente: string | null; minuti: number }[];
}

export interface RiepilogoOre {
  periodo_inizio: string;
  minuti_previsti: number;
  minuti_lavorati: number;
  minuti_assenza: number;
  minuti_sostituito: number;
  minuti_assente_senza_sostituto: number;
  minuti_sostituzioni: number;
  minuti_differenza: number;
  giorni_da_verificare: number;
  sostituito_da: SostitutoMinuti[];
}

/** Tutto quello che serve per disegnare un periodo di un maestro. */
export interface DatiPeriodo {
  staff_id: string;
  dal: string;
  al: string;
  /** Filtro per club (null = tutti). */
  club: Club | null;
  /** Turni previsti di tutti i maestri (per mostrare anche i colleghi). */
  previsti: TurnoPrevisto[];
  /** Tutte le eccezioni del periodo (anche tra colleghi). */
  eccezioni: Eccezione[];
  giorni: GiornoOre[];
  /** Totali per settimana o per mese, calcolati in SQL (work_hours_summary). */
  riepiloghi: RiepilogoOre[];
  /** Solo raggruppando per mese: anche i totali delle settimane del periodo. */
  settimane?: RiepilogoOre[];
  /** Impegni personali del periodo (di tutti). */
  impegni?: Impegno[];
  /** Ultimi pagamenti ricevuti (dal più recente) e ore da farsi pagare da allora. */
  pagamenti?: Pagamento[];
  daPagare?: DaPagare | null;
}

export const COLORI = {
  lavorato: '#86efac',
  extra: '#f0abfc',
  assente: '#fde047',
  verifica: '#7dd3fc',
  collega: '#e2e8f0',
  affiancato: '#c7d2fe',
  privata: '#fdba74',
} as const;
