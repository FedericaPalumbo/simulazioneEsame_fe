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
