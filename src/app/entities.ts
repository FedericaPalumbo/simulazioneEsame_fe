// Tipi condivisi tra servizi e componenti: rispecchiano le entity del backend.
// Le nuove risorse (Corso, Assegnazione...) vanno aggiunte qui sotto.

// Stessi valori di USER_ROLES in user.entity.ts del backend.
// Cambiando questi due oggetti si aggiornano da soli registrazione, filtri e direttiva ifRole.
export const USER_ROLES = ['dipendente', 'referente_academy'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  dipendente: 'Dipendente',
  referente_academy: 'Referente Academy',
};

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: UserRole;
}

// ---- Academy: corsi, assegnazioni, statistiche ----

export const ASSIGNMENT_STATES = ['assegnato', 'completato', 'scaduto', 'annullato'] as const;
export type AssignmentState = (typeof ASSIGNMENT_STATES)[number];

export const STATE_LABELS: Record<AssignmentState, string> = {
  assegnato: 'Assegnato',
  completato: 'Completato',
  scaduto: 'Scaduto',
  annullato: 'Annullato',
};

export interface Corso {
  id: string;
  titolo: string;
  descrizione?: string;
  categoria: string;
  durataOre: number;
  obbligatorio: boolean;
  attivo: boolean;
  createdBy?: User;
  createdAt?: string;
  updatedAt?: string;
}

export interface CorsoInput {
  titolo: string;
  descrizione?: string;
  categoria: string;
  durataOre: number;
  obbligatorio: boolean;
  attivo: boolean;
}

export interface Assegnazione {
  id: string;
  corso: Corso;
  dipendente: User;
  dataAssegnazione: string;
  dataScadenza: string;
  stato: AssignmentState;
  dataCompletamento?: string;
  scaduta: boolean;
}

export interface NuovaAssegnazione {
  corso: string;
  dipendente: string;
  dataAssegnazione?: string;
  dataScadenza: string;
}

export interface ModificaAssegnazione {
  dataAssegnazione?: string;
  dataScadenza: string;
}

export interface StatisticaAcademy {
  mese: string;
  categoria: string;
  numeroAssegnazioni: number;
  numeroCompletamenti: number;
  percentualeCompletamento: number;
}
