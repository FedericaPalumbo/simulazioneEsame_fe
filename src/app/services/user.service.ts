import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { User, UserRole } from '../entities';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private http = inject(HttpClient);

  // GET /api/users?type=… : il query param type è obbligatorio nel backend (400 se manca o non è valido)
  find(type: UserRole) {
    return this.http.get<User[]>('/api/users', { params: { type } });
  }
}
