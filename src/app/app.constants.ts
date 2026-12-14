// Costanti dell'app in un unico punto, così si cambia tutto da qui.

// nome mostrato in navbar
export const APP_NAME = 'Simulazione';

// pagina a cui si arriva dopo login/registrazione (e cliccando il logo da loggati)
export const HOME_ROUTE = '/users';

// elementi per pagina nelle liste con paginazione
export const PAGE_SIZE = 6;

// link mostrati in navbar quando l'utente è loggato.
// Nuova pagina? Aggiungi qui una riga e la rotta in app.routes.ts
export type NavLink = { label: string; path: string };

export const NAV_LINKS: NavLink[] = [{ label: 'Utenti', path: '/users' }];
