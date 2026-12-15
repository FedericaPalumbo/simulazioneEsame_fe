import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import { Assegnazione, ModificaAssegnazione, NuovaAssegnazione, User } from '../entities';
import { errorMessage } from '../utils/http-error';
import { toParams } from '../utils/params';

export type AssegnazioneFilters = {
  stato?: string; // assegnato | scaduto | completato | annullato | da_completare
  categoria?: string;
  corso?: string; // id
  dipendente?: string; // id (solo referenti)
  scadenzaDal?: string; // yyyy-MM-dd
  scadenzaAl?: string;
};

export type BulkFailure = { nome: string; message: string };
export type BulkResult = { created: number; failed: BulkFailure[] };

// Testi pronti da mostrare dopo un'assegnazione multipla
export function describeBulk(result: BulkResult): { success: string | null; error: string | null } {
  const { created, failed } = result;
  return {
    success: created
      ? created === 1
        ? 'Corso assegnato a 1 dipendente.'
        : `Corso assegnato a ${created} dipendenti.`
      : null,
    error: failed.length
      ? `Non assegnato a: ${failed.map((f) => `${f.nome} (${f.message})`).join('; ')}`
      : null,
  };
}

@Injectable({
  providedIn: 'root',
})
export class AssegnazioneService {
  private http = inject(HttpClient);

  // dipendente: solo le proprie assegnazioni · referente: tutte
  find(filters: AssegnazioneFilters = {}) {
    return this.http.get<Assegnazione[]>('/api/assegnazioni-corsi', {
      params: toParams(filters),
    });
  }

  get(id: string) {
    return this.http.get<Assegnazione>(`/api/assegnazioni-corsi/${id}`);
  }

  create(assegnazione: NuovaAssegnazione) {
    return this.http.post<Assegnazione>('/api/assegnazioni-corsi', assegnazione);
  }

  // Il backend assegna a un dipendente per volta: una POST per ciascuno, in parallelo.
  // Se per qualcuno fallisce (es. già assegnato) gli altri vengono assegnati comunque e l'errore finisce in `failed`.
  createMany(base: Omit<NuovaAssegnazione, 'dipendente'>, dipendenti: User[]): Observable<BulkResult> {
    if (!dipendenti.length) return of({ created: 0, failed: [] });
    return forkJoin(
      dipendenti.map((d) =>
        this.create({ ...base, dipendente: d.id }).pipe(
          map((): BulkFailure | null => null),
          catchError((response) =>
            of<BulkFailure | null>({ nome: d.fullName, message: errorMessage(response) }),
          ),
        ),
      ),
    ).pipe(
      map((results) => {
        const failed = results.filter((r): r is BulkFailure => r !== null);
        return { created: results.length - failed.length, failed };
      }),
    );
  }

  update(id: string, modifica: ModificaAssegnazione) {
    return this.http.put<Assegnazione>(`/api/assegnazioni-corsi/${id}`, modifica);
  }

  // solo dipendenti, solo le proprie assegnazioni
  complete(id: string) {
    return this.http.put<Assegnazione>(`/api/assegnazioni-corsi/${id}/completa`, {});
  }

  // solo referenti
  cancel(id: string) {
    return this.http.put<Assegnazione>(`/api/assegnazioni-corsi/${id}/annulla`, {});
  }
}
