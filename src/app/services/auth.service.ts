import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, shareReplay, tap } from 'rxjs';
import { User, UserRole } from '../entities';
import { JwtService } from './jwt.service';

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: UserRole;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  protected http = inject(HttpClient);
  protected jwtSrv = inject(JwtService);

  // richiesta di fetchUser() in corso: condivisa tra chi la chiama (constructor e guard)
  protected pendingFetch$: Observable<User | null> | null = null;

  protected _currentUser = signal<User | null>(null);
  currentUser = this._currentUser.asReadonly();

  isAuthenticated = computed(() => !!this.currentUser());

  constructor() {
    this.fetchUser().subscribe();
  }

  // true se l'utente loggato ha uno dei ruoli indicati: authSrv.hasRole('referente_academy')
  hasRole(...roles: UserRole[]): boolean {
    const user = this.currentUser();
    return !!user && roles.includes(user.role);
  }

  // GET /api/utenti/me: ricostruisce l'utente loggato dal token salvato (es. dopo un refresh)
  fetchUser(): Observable<User | null> {
    if (!this.jwtSrv.hasToken()) {
      return of(null);
    }
    if (!this.pendingFetch$) {
      this.pendingFetch$ = this.http.get<User>('/api/utenti/me').pipe(
        catchError(() => {
          this.jwtSrv.removeToken();
          return of(null);
        }),
        tap((user) => this._currentUser.set(user)),
        finalize(() => (this.pendingFetch$ = null)),
        shareReplay(1),
      );
    }
    return this.pendingFetch$;
  }

  login(email: string, password: string) {
    return this.http
      .post<{ user: User; token: string }>('/api/utenti/login', { email, password })
      .pipe(
        tap((res) => this.jwtSrv.setToken(res.token)),
        map((res) => res.user),
        tap((user) => this._currentUser.set(user)),
      );
  }

  register(data: RegisterData) {
    return this.http.post<User>('/api/utenti/register', data);
  }

  // POST /api/utenti/logout e poi pulizia locale. Se il server non risponde si esce comunque.
  logout() {
    return this.http.post<void>('/api/utenti/logout', {}).pipe(
      catchError(() => of(null)),
      tap(() => this.clearSession()),
    );
  }

  // Solo pulizia locale (token + utente): usata anche dall'interceptor quando il token non è più valido
  clearSession() {
    this.jwtSrv.removeToken();
    this._currentUser.set(null);
  }
}
