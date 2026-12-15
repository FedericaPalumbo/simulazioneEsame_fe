import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Corso, CorsoInput } from '../entities';
import { toParams } from '../utils/params';

export type CorsoFilters = { categoria?: string; attivo?: string };

// Tutte le api /api/corsi sono riservate ai referenti Academy (403 per i dipendenti)
@Injectable({
  providedIn: 'root',
})
export class CorsoService {
  private http = inject(HttpClient);

  find(filters: CorsoFilters = {}) {
    return this.http.get<Corso[]>('/api/corsi', { params: toParams(filters) });
  }

  categories() {
    return this.http.get<string[]>('/api/corsi/categorie');
  }

  create(corso: CorsoInput) {
    return this.http.post<Corso>('/api/corsi', corso);
  }

  update(id: string, corso: CorsoInput) {
    return this.http.put<Corso>(`/api/corsi/${id}`, corso);
  }

  disattiva(id: string) {
    return this.http.put<Corso>(`/api/corsi/${id}/disattiva`, {});
  }

  // 400 se il corso ha assegnazioni collegate
  remove(id: string) {
    return this.http.delete<void>(`/api/corsi/${id}`);
  }
}
