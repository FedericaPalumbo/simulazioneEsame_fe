import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Assegnazione } from '../../entities';
import { AssegnazioneService } from '../../services/assegnazione.service';
import { ConfirmModalComponent } from '../../components/confirm-modal/confirm-modal.component';
import { StatoBadgeComponent } from '../../components/stato-badge/stato-badge.component';
import { ItDatePipe } from '../../utils/it-date.pipe';
import { errorMessage } from '../../utils/http-error';

/* Dettaglio di un corso assegnato al dipendente loggato (404 se l'assegnazione è di un altro). */
@Component({
  selector: 'app-assegnazione-dettaglio',
  imports: [RouterLink, StatoBadgeComponent, ItDatePipe],
  templateUrl: './assegnazione-dettaglio.component.html',
})
export class AssegnazioneDettaglioComponent {
  private assegnazioneSrv = inject(AssegnazioneService);
  private modalService = inject(NgbModal);
  private id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  assegnazione = signal<Assegnazione | null>(null);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  constructor() {
    this.load();
  }

  private load() {
    this.assegnazioneSrv.get(this.id).subscribe({
      next: (a) => this.assegnazione.set(a),
      error: (response) => this.errorMessage.set(errorMessage(response)),
    });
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
          next: (updated) => {
            this.errorMessage.set(null);
            this.successMessage.set('Corso segnato come completato.');
            this.assegnazione.set(updated);
          },
          error: (response) => this.errorMessage.set(errorMessage(response)),
        }),
      () => {},
    );
  }
}
