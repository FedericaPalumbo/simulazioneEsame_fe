import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

// Protegge le rotte: senza login si va a /login?dest=<url richiesto>.
// Dopo un refresh della pagina l'utente non è ancora stato ricaricato dal token:
// in quel caso aspetto fetchUser() invece di rimandare subito al login.
export const authGuard: CanActivateFn = (route, state) => {
  const authSrv = inject(AuthService);
  const router = inject(Router);

  if (authSrv.isAuthenticated()) {
    return true;
  }

  return authSrv
    .fetchUser()
    .pipe(
      map((user) =>
        user ? true : router.createUrlTree(['/login'], { queryParams: { dest: state.url } }),
      ),
    );
};
