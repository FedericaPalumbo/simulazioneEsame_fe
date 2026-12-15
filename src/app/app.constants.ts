import { UserRole } from './entities';

// Costanti dell'app in un unico punto, così si cambia tutto da qui.

// nome mostrato in navbar
export const APP_NAME = 'Academy';

// pagina a cui si arriva dopo login/registrazione (e cliccando il logo da loggati)
export const HOME_ROUTE = '/home';

// elementi per pagina nelle liste con paginazione
export const PAGE_SIZE = 6;

// link mostrati in navbar quando l'utente è loggato.
// `roles` (facoltativo): il link compare solo a quei ruoli. Senza `roles` lo vedono tutti.
// Nuova pagina? Aggiungi qui una riga e la rotta in app.routes.ts (con lo stesso roleGuard)
export type NavLink = { label: string; path: string; roles?: UserRole[] };

export const NAV_LINKS: NavLink[] = [
  { label: 'Home', path: '/home' },
  { label: 'I miei corsi', path: '/miei-corsi', roles: ['dipendente'] },
  { label: 'Catalogo', path: '/catalogo', roles: ['referente_academy'] },
  { label: 'Assegnazioni', path: '/assegnazioni', roles: ['referente_academy'] },
  { label: 'Statistiche', path: '/statistiche', roles: ['referente_academy'] },
  { label: 'Utenti', path: '/users', roles: ['referente_academy'] },
];
