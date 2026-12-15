import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { map, of, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';

// Per /login e /register: se c'è già un utente loggato lo disconnette prima di mostrare la pagina,
// così non si può fare login/registrazione "sopra" un account già aperto.
// Dopo un refresh (o scrivendo l'url nella barra) l'utente non è ancora stato ricaricato dal token:
// in quel caso aspetto fetchUser(). Se il token non è valido fetchUser lo elimina e restituisce null.
export const guestGuard: CanActivateFn = () => {
  const authSrv = inject(AuthService);

  const logoutAndContinue = () => authSrv.logout().pipe(map(() => true));

  if (authSrv.isAuthenticated()) {
    return logoutAndContinue();
  }

  return authSrv.fetchUser().pipe(switchMap((user) => (user ? logoutAndContinue() : of(true))));
};