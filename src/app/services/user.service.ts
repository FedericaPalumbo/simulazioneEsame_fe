import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { User, UserRole } from '../entities';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private http = inject(HttpClient);

  // GET /api/utenti?type=… : riservata ai referenti Academy (403 per i dipendenti); type facoltativo ma, se presente, deve essere valido
  find(type: UserRole) {
    return this.http.get<User[]>('/api/utenti', { params: { type } });
  }
}
