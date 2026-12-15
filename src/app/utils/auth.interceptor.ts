import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { JwtService } from '../services/jwt.service';

// Aggiunge il token JWT a ogni richiesta (header Authorization: Bearer <token>).
// Se il backend risponde 401 con un token presente (scaduto o non valido) pulisce la sessione e manda al login.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authToken = inject(JwtService).getToken();
  // AuthService usa HttpClient: lo prendo solo quando serve per evitare una dipendenza circolare
  const injector = inject(Injector);

  const request = authToken
    ? req.clone({ headers: req.headers.set('Authorization', `Bearer ${authToken}`) })
    : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      if (authToken && error instanceof HttpErrorResponse && error.status === 401) {
        injector.get(AuthService).clearSession();
        injector.get(Router).navigate(['/login']);
      }
      return throwError(() => error);
    }),
  );
};
