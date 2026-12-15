import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { catchError, of, switchMap } from 'rxjs';
import { Assegnazione } from '../../entities';
import { AssegnazioneService } from '../../services/assegnazione.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';
import { ConfirmModalComponent } from '../../components/confirm-modal/confirm-modal.component';
import { StatoBadgeComponent } from '../../components/stato-badge/stato-badge.component';
import { ItDatePipe } from '../../utils/it-date.pipe';
import { toDateInput } from '../../utils/date';
import { errorMessage } from '../../utils/http-error';
import { PAGE_SIZE } from '../../app.constants';

type Filters = { stato: string; categoria: string; scadenzaDal: string; scadenzaAl: string };
const NO_FILTERS: Filters = { stato: '', categoria: '', scadenzaDal: '', scadenzaAl: '' };

/* Area dipendente: i propri corsi con filtri per stato, categoria e scadenza.
Le assegnazioni sono poche e già limitate dal backend all'utente loggato: carico tutto e filtro con computed(). */
@Component({
  selector: 'app-miei-corsi',
  imports: [RouterLink, PaginationComponent, StatoBadgeComponent, ItDatePipe],
  templateUrl: './miei-corsi.component.html',
})
export class MieiCorsiComponent {
  private assegnazioneSrv = inject(AssegnazioneService);
  private modalService = inject(NgbModal);

  statoOptions = [
    { value: '', label: 'Tutti' },
    { value: 'da_completare', label: 'Non ancora completati' },
    { value: 'assegnato', label: 'Assegnati' },
    { value: 'scaduto', label: 'Scaduti' },
    { value: 'completato', label: 'Completati' },
    { value: 'annullato', label: 'Annullati' },
  ];

  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  private reload = signal(0);

  assegnazioni = toSignal(
    toObservable(this.reload).pipe(
      switchMap(() => {
        this.errorMessage.set(null);
        return this.assegnazioneSrv.find().pipe(
          catchError((response) => {
            this.errorMessage.set(errorMessage(response));
            return of([] as Assegnazione[]);
          }),
        );
      }),
    ),
    { initialValue: null },
  );

  filters = signal<Filters>({ ...NO_FILTERS });
  page = signal(1);

  categories = computed(() =>
    [...new Set((this.assegnazioni() ?? []).map((a) => a.corso.categoria))].sort(),
  );

  visible = computed(() => {
    const { stato, categoria, scadenzaDal, scadenzaAl } = this.filters();
    return (this.assegnazioni() ?? []).filter((a) => {
      if (stato === 'da_completare' && a.stato !== 'assegnato' && a.stato !== 'scaduto') return false;
      if (stato && stato !== 'da_completare' && a.stato !== stato) return false;
      if (categoria && a.corso.categoria !== categoria) return false;
      const scadenza = toDateInput(a.dataScadenza);
      if (scadenzaDal && scadenza < scadenzaDal) return false;
      if (scadenzaAl && scadenza > scadenzaAl) return false;
      return true;
    });
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.visible().length / PAGE_SIZE)));

  pageItems = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.visible().slice(start, start + PAGE_SIZE);
  });

  setFilter(key: keyof Filters, value: string) {
    this.filters.update((filters) => ({ ...filters, [key]: value }));
    this.page.set(1);
  }

  resetFilters() {
    this.filters.set({ ...NO_FILTERS });
    this.page.set(1);
  }

  canComplete(a: Assegnazione): boolean {
    return a.stato === 'assegnato' || a.stato === 'scaduto';
  }

  complete(a: Assegnazione) {
    ConfirmModalComponent.open(this.modalService, {
      title: 'Completa corso',
      message: `Vuoi segnare "${a.corso.titolo}" come completato?`,
      confirmLabel: 'Completa',
    }).then(
      () =>
        this.assegnazioneSrv.complete(a.id).subscribe({
          next: () => {
            this.successMessage.set(`"${a.corso.titolo}" segnato come completato.`);
            this.reload.update((n) => n + 1);
          },
          error: (response) => {
            this.successMessage.set(null);
            this.errorMessage.set(errorMessage(response));
          },
        }),
      () => {},
    );
  }
}
