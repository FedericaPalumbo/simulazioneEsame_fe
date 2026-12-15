import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { StatisticaAcademy } from '../entities';
import { toParams } from '../utils/params';

export type StatisticheFilters = {
  meseDal?: string; // yyyy-MM
  meseAl?: string; // yyyy-MM
  categoria?: string;
  dipendente?: string; // id
};

@Injectable({
  providedIn: 'root',
})
export class StatisticheService {
  private http = inject(HttpClient);

  // riservata ai referenti Academy: una riga per ogni coppia mese + categoria
  academy(filters: StatisticheFilters = {}) {
    return this.http.get<StatisticaAcademy[]>('/api/statistiche/academy', {
      params: toParams(filters),
    });
  }
}
