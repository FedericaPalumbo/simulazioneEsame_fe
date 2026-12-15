import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap } from 'rxjs';
import { StatisticaAcademy, User } from '../../entities';
import { CorsoService } from '../../services/corso.service';
import { StatisticheService } from '../../services/statistiche.service';
import { UserService } from '../../services/user.service';
import { monthLabel } from '../../utils/date';
import { errorMessage } from '../../utils/http-error';

type Filters = { meseDal: string; meseAl: string; categoria: string; dipendente: string };
const NO_FILTERS: Filters = { meseDal: '', meseAl: '', categoria: '', dipendente: '' };

/* Riepilogo della formazione (solo referenti Academy): assegnazioni, completamenti e percentuale
per mese e categoria, filtrabili per periodo, categoria e dipendente. */
@Component({
  selector: 'app-statistiche',
  templateUrl: './statistiche.component.html',
})
export class StatisticheComponent {
  private statisticheSrv = inject(StatisticheService);
  private corsoSrv = inject(CorsoService);
  private userSrv = inject(UserService);

  monthLabel = monthLabel;

  errorMessage = signal<string | null>(null);
  filters = signal<Filters>({ ...NO_FILTERS });

  righe = toSignal(
    toObservable(this.filters).pipe(
      switchMap((filters) => {
        this.errorMessage.set(null);
        return this.statisticheSrv.academy(filters).pipe(
          catchError((response) => {
            this.errorMessage.set(errorMessage(response));
            return of([] as StatisticaAcademy[]);
          }),
        );
      }),
    ),
    { initialValue: null },
  );

  categories = toSignal(this.corsoSrv.categories().pipe(catchError(() => of([] as string[]))), {
    initialValue: [] as string[],
  });
  dipendenti = toSignal(
    this.userSrv.find('dipendente').pipe(catchError(() => of([] as User[]))),
    { initialValue: [] as User[] },
  );

  totali = computed(() => {
    const righe = this.righe() ?? [];
    const assegnazioni = righe.reduce((sum, r) => sum + r.numeroAssegnazioni, 0);
    const completamenti = righe.reduce((sum, r) => sum + r.numeroCompletamenti, 0);
    return {
      assegnazioni,
      completamenti,
      percentuale: assegnazioni ? (completamenti / assegnazioni) * 100 : 0,
    };
  });

  setFilter(key: keyof Filters, value: string) {
    this.filters.update((filters) => ({ ...filters, [key]: value }));
  }

  resetFilters() {
    this.filters.set({ ...NO_FILTERS });
  }

  // una cifra decimale al massimo: 66.7
  round(value: number): number {
    return Math.round(value * 10) / 10;
  }
}
