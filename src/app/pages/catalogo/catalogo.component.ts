import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { catchError, of, switchMap } from 'rxjs';
import { Corso, User } from '../../entities';
import { CorsoService } from '../../services/corso.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';
import { ConfirmModalComponent } from '../../components/confirm-modal/confirm-modal.component';
import {
  CorsoFormComponent,
  CorsoFormResult,
} from '../../components/corso-form/corso-form.component';
import { AssegnazioneService, describeBulk } from '../../services/assegnazione.service';
import { UserService } from '../../services/user.service';
import { errorMessage } from '../../utils/http-error';
import { PAGE_SIZE } from '../../app.constants';

type Filters = { categoria: string; attivo: string };

/* Catalogo corsi (solo referenti Academy): filtri per categoria e stato, crea, modifica, disattiva, elimina.
Il backend rifiuta l'eliminazione di un corso con assegnazioni: il suo messaggio viene mostrato così com'è. */
@Component({
  selector: 'app-catalogo',
  imports: [PaginationComponent],
  templateUrl: './catalogo.component.html',
})
export class CatalogoComponent {
  private corsoSrv = inject(CorsoService);
  private assegnazioneSrv = inject(AssegnazioneService);
  private userSrv = inject(UserService);
  private modalService = inject(NgbModal);

  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  warningMessage = signal<string | null>(null);

  filters = signal<Filters>({ categoria: '', attivo: '' });
  page = signal(1);
  private reload = signal(0);

  // ricarica a ogni cambio di filtro o dopo una modifica (null = in caricamento)
  corsi = toSignal(
    toObservable(computed(() => ({ filters: this.filters(), reload: this.reload() }))).pipe(
      switchMap(({ filters }) => {
        this.errorMessage.set(null);
        return this.corsoSrv.find(filters).pipe(
          catchError((response) => {
            this.errorMessage.set(errorMessage(response));
            return of([] as Corso[]);
          }),
        );
      }),
    ),
    { initialValue: null },
  );

  categories = toSignal(
    toObservable(this.reload).pipe(
      switchMap(() => this.corsoSrv.categories().pipe(catchError(() => of([] as string[])))),
    ),
    { initialValue: [] as string[] },
  );

  // per assegnare subito il nuovo corso ai dipendenti
  dipendenti = toSignal(this.userSrv.find('dipendente').pipe(catchError(() => of([] as User[]))), {
    initialValue: null,
  });

  totalPages = computed(() => Math.max(1, Math.ceil((this.corsi() ?? []).length / PAGE_SIZE)));

  pageItems = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return (this.corsi() ?? []).slice(start, start + PAGE_SIZE);
  });

  setFilter(key: keyof Filters, value: string) {
    this.filters.update((filters) => ({ ...filters, [key]: value }));
    this.page.set(1);
  }

  resetFilters() {
    this.filters.set({ categoria: '', attivo: '' });
    this.page.set(1);
  }

  openForm(corso?: Corso) {
    CorsoFormComponent.open(this.modalService, this.categories(), corso, this.dipendenti() ?? []).then(
      (result) => this.save(result, corso),
      () => {},
    );
  }

  private save({ corso: input, assegna }: CorsoFormResult, corso?: Corso) {
    if (corso) {
      this.corsoSrv.update(corso.id, input).subscribe({
        next: () => this.done('Corso aggiornato.'),
        error: (response) => this.fail(response),
      });
      return;
    }
    this.corsoSrv.create(input).subscribe({
      next: (creato) => {
        if (!assegna) {
          this.done('Corso creato.');
          return;
        }
        // il corso esiste: lo assegno ai dipendenti scelti (una assegnazione ciascuno)
        const scelti = (this.dipendenti() ?? []).filter((d) => assegna.dipendenti.includes(d.id));
        this.assegnazioneSrv
          .createMany({ corso: creato.id, dataScadenza: assegna.dataScadenza }, scelti)
          .subscribe((bulk) => {
            const { success, error } = describeBulk(bulk);
            this.done(`Corso creato.${success ? ' ' + success : ''}`);
            this.warningMessage.set(error);
          });
      },
      error: (response) => this.fail(response),
    });
  }

  disattiva(corso: Corso) {
    ConfirmModalComponent.open(this.modalService, {
      title: 'Disattiva corso',
      message: `Disattivare "${corso.titolo}"? Non potrà più essere assegnato, le assegnazioni esistenti restano.`,
      confirmLabel: 'Disattiva',
    }).then(
      () =>
        this.corsoSrv.disattiva(corso.id).subscribe({
          next: () => this.done('Corso disattivato.'),
          error: (response) => this.fail(response),
        }),
      () => {},
    );
  }

  elimina(corso: Corso) {
    ConfirmModalComponent.open(this.modalService, {
      title: 'Elimina corso',
      message: `Eliminare definitivamente "${corso.titolo}"?`,
      confirmLabel: 'Elimina',
    }).then(
      () =>
        this.corsoSrv.remove(corso.id).subscribe({
          next: () => this.done('Corso eliminato.'),
          error: (response) => this.fail(response),
        }),
      () => {},
    );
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
