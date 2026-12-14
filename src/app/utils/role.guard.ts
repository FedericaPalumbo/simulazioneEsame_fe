import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../entities';
import { AuthService } from '../services/auth.service';
import { HOME_ROUTE } from '../app.constants';

// Da usare DOPO authGuard, per le pagine accessibili solo ad alcuni ruoli:
//   { path: 'admin', component: ..., canActivate: [authGuard, roleGuard('teacher')] }
export const roleGuard = (...roles: UserRole[]): CanActivateFn => {
  return () => {
    const authSrv = inject(AuthService);
    const router = inject(Router);
    return authSrv.hasRole(...roles) ? true : router.createUrlTree([HOME_ROUTE]);
  };
};
