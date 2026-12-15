import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Assegnazione, AssignmentState } from '../../entities';
import { AuthService } from '../../services/auth.service';
import { AssegnazioneService } from '../../services/assegnazione.service';
import { StatoBadgeComponent } from '../../components/stato-badge/stato-badge.component';
import { ItDatePipe } from '../../utils/it-date.pipe';
import { errorMessage } from '../../utils/http-error';

/* Dashboard dopo il login: contatori e scorciatoie coerenti con il ruolo.
Il dipendente vede le proprie assegnazioni, il referente tutte (stessa api, filtra il backend). */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, StatoBadgeComponent, ItDatePipe],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  private authSrv = inject(AuthService);
  private assegnazioneSrv = inject(AssegnazioneService);

  user = this.authSrv.currentUser;
  isReferente = computed(() => this.authSrv.hasRole('referente_academy'));

  errorMessage = signal<string | null>(null);

  assegnazioni = toSignal(
    this.assegnazioneSrv.find().pipe(
      catchError((response) => {
        this.errorMessage.set(errorMessage(response));
        return of([] as Assegnazione[]);
      }),
    ),
    { initialValue: null },
  );

  counts = computed(() => {
    const list = this.assegnazioni();
    if (!list) return null;
    const count = (stato: AssignmentState) => list.filter((a) => a.stato === stato).length;
    return {
      totale: list.length,
      assegnati: count('assegnato'),
      scaduti: count('scaduto'),
      completati: count('completato'),
      annullati: count('annullato'),
    };
  });

  // le prossime scadenze da rispettare (prima quelle già scadute)
  urgenti = computed(() =>
    (this.assegnazioni() ?? [])
      .filter((a) => a.stato === 'assegnato' || a.stato === 'scaduto')
      .sort((a, b) => a.dataScadenza.localeCompare(b.dataScadenza))
      .slice(0, 5),
  );
}
