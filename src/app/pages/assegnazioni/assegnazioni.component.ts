import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { catchError, of, switchMap } from 'rxjs';
import { Assegnazione, Corso, User } from '../../entities';
import { AssegnazioneService, BulkResult, describeBulk } from '../../services/assegnazione.service';
import { CorsoService } from '../../services/corso.service';
import { UserService } from '../../services/user.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';
import { ConfirmModalComponent } from '../../components/confirm-modal/confirm-modal.component';
import { AssegnazioneFormComponent } from '../../components/assegnazione-form/assegnazione-form.component';
import { StatoBadgeComponent } from '../../components/stato-badge/stato-badge.component';
import { ItDatePipe } from '../../utils/it-date.pipe';
import { errorMessage } from '../../utils/http-error';
import { PAGE_SIZE } from '../../app.constants';

type Filters = {
  stato: string;
  categoria: string;
  corso: string;
  dipendente: string;
  scadenzaDal: string;
  scadenzaAl: string;
};
const NO_FILTERS: Filters = {
  stato: '',
  categoria: '',
  corso: '',
  dipendente: '',
  scadenzaDal: '',
  scadenzaAl: '',
};

/* Assegnazioni (solo referenti Academy): tutte le assegnazioni con filtri per stato, categoria, corso e dipendente
(i filtri sono applicati dal backend), assegnazione di un corso, modifica delle date e annullamento. */
@Component({
  selector: 'app-assegnazioni',
  imports: [PaginationComponent, StatoBadgeComponent, ItDatePipe],
  templateUrl: './assegnazioni.component.html',
})
export class AssegnazioniComponent {
  private assegnazioneSrv = inject(AssegnazioneService);
  private corsoSrv = inject(CorsoService);
  private userSrv = inject(UserService);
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
  warningMessage = signal<string | null>(null);

  filters = signal<Filters>({ ...NO_FILTERS });
  page = signal(1);
  private reload = signal(0);

  assegnazioni = toSignal(
    toObservable(computed(() => ({ filters: this.filters(), reload: this.reload() }))).pipe(
      switchMap(({ filters }) => {
        this.errorMessage.set(null);
        return this.assegnazioneSrv.find(filters).pipe(
          catchError((response) => {
            this.errorMessage.set(errorMessage(response));
            return of([] as Assegnazione[]);
          }),
        );
      }),
    ),
    { initialValue: null },
  );

  // dati per i filtri e per il form di assegnazione
  corsi = toSignal(this.corsoSrv.find().pipe(catchError(() => of([] as Corso[]))), {
    initialValue: null,
  });
  dipendenti = toSignal(
    this.userSrv.find('dipendente').pipe(catchError(() => of([] as User[]))),
    { initialValue: null },
  );
  categories = computed(() => [...new Set((this.corsi() ?? []).map((c) => c.categoria))].sort());

  totalPages = computed(() => Math.max(1, Math.ceil((this.assegnazioni() ?? []).length / PAGE_SIZE)));

  pageItems = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return (this.assegnazioni() ?? []).slice(start, start + PAGE_SIZE);
  });

  setFilter(key: keyof Filters, value: string) {
    this.filters.update((filters) => ({ ...filters, [key]: value }));
    this.page.set(1);
  }

  resetFilters() {
    this.filters.set({ ...NO_FILTERS });
    this.page.set(1);
  }

  isOpen(a: Assegnazione): boolean {
    return a.stato === 'assegnato' || a.stato === 'scaduto';
  }

  openNew() {
    // un corso non attivo non si può assegnare: nel form solo i corsi attivi
    const attivi = (this.corsi() ?? []).filter((c) => c.attivo);
    AssegnazioneFormComponent.openNew(this.modalService, attivi, this.dipendenti() ?? []).then(
      ({ dipendenti: ids, ...base }) => {
        const scelti = (this.dipendenti() ?? []).filter((d) => ids.includes(d.id));
        this.assegnazioneSrv.createMany(base, scelti).subscribe((result) => this.doneBulk(result));
      },
      () => {},
    );
  }

  openEdit(a: Assegnazione) {
    AssegnazioneFormComponent.openEdit(this.modalService, a).then(
      (modifica) =>
        this.assegnazioneSrv.update(a.id, modifica).subscribe({
          next: () => this.done('Assegnazione aggiornata.'),
          error: (response) => this.fail(response),
        }),
      () => {},
    );
  }

  cancel(a: Assegnazione) {
    ConfirmModalComponent.open(this.modalService, {
      title: 'Annulla assegnazione',
      message: `Annullare l'assegnazione di "${a.corso.titolo}" a ${a.dipendente.fullName}?`,
      confirmLabel: 'Annulla assegnazione',
    }).then(
      () =>
        this.assegnazioneSrv.cancel(a.id).subscribe({
          next: () => this.done('Assegnazione annullata.'),
          error: (response) => this.fail(response),
        }),
      () => {},
    );
  }

  // assegnazione a più dipendenti: i fallimenti (es. già assegnato) vanno in un avviso separato
  private doneBulk(result: BulkResult) {
    const { success, error } = describeBulk(result);
    this.errorMessage.set(null);
    this.successMessage.set(success);
    this.warningMessage.set(error);
    this.reload.update((n) => n + 1);
  }

  private done(message: string) {
    this.warningMessage.set(null);
    this.errorMessage.set(null);
    this.successMessage.set(message);
    this.reload.update((n) => n + 1);
  }

  private fail(response: unknown) {
    this.successMessage.set(null);
    this.errorMessage.set(errorMessage(response as { error?: { message?: string } }));
  }
}
