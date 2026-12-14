// Tipi condivisi tra servizi e componenti: rispecchiano le entity del backend.
// Le nuove risorse della simulazione (es. Product, Classroom...) vanno aggiunte qui sotto.

// TODO: adattare i ruoli alla simulazione (stessi valori di USER_ROLES in user.entity.ts del backend).
// Cambiando questi due oggetti si aggiornano da soli registrazione, filtri e direttiva ifRole.
export const USER_ROLES = ['student', 'teacher'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Studente',
  teacher: 'Docente',
};

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  picture: string;
  fullName: string;
  role: UserRole;
}
