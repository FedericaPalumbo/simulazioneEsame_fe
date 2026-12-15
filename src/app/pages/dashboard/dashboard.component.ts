import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { catchError, of, switchMap } from 'rxjs';
import { Assegnazione, AssignmentState, Corso, StatisticaAcademy, User } from '../../entities';
import { AuthService } from '../../services/auth.service';
import { AssegnazioneService, describeBulk } from '../../services/assegnazione.service';
import { CorsoService } from '../../services/corso.service';
import { StatisticheService } from '../../services/statistiche.service';
import { UserService } from '../../services/user.service';
import { AssegnazioneFormComponent } from '../../components/assegnazione-form/assegnazione-form.component';
import { StatoBadgeComponent } from '../../components/stato-badge/stato-badge.component';
import { ItDatePipe } from '../../utils/it-date.pipe';
import { errorMessage } from '../../utils/http-error';

const MESI_BREVI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
const DONUT_RADIUS = 70;
const DONUT_LENGTH = 2 * Math.PI * DONUT_RADIUS;

/* Dashboard dopo il login: contatori e scorciatoie coerenti con il ruolo.
Il dipendente vede le proprie assegnazioni (stessa api, filtra il backend).
Il referente vede una dashboard grafica: KPI, andamento mensile, stato complessivo e ultime assegnazioni. */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, StatoBadgeComponent, ItDatePipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  private authSrv = inject(AuthService);
  private assegnazioneSrv = inject(AssegnazioneService);
  private corsoSrv = inject(CorsoService);
  private userSrv = inject(UserService);
  private statisticheSrv = inject(StatisticheService);
  private modalService = inject(NgbModal);

  user = this.authSrv.currentUser;
  isReferente = computed(() => this.authSrv.hasRole('referente_academy'));

  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  warningMessage = signal<string | null>(null);
  private reload = signal(0);

  // si ricarica quando `reload` cambia (es. dopo una nuova assegnazione)
  assegnazioni = toSignal(
    toObservable(this.reload).pipe(
      switchMap(() =>
        this.assegnazioneSrv.find().pipe(
          catchError((response) => {
            this.errorMessage.set(errorMessage(response));
            return of([] as Assegnazione[]);
          }),
        ),
      ),
    ),
    { initialValue: null },
  );

  // le api seguenti sono riservate ai referenti: i dipendenti non le chiamano
  corsi = toSignal(
    this.isReferente() ? this.corsoSrv.find().pipe(catchError(() => of([] as Corso[]))) : of([] as Corso[]),
    { initialValue: null },
  );
  dipendenti = toSignal(
    this.isReferente()
      ? this.userSrv.find('dipendente').pipe(catchError(() => of([] as User[])))
      : of([] as User[]),
    { initialValue: null },
  );
  statistiche = toSignal(
    toObservable(this.reload).pipe(
      switchMap(() =>
        this.isReferente()
          ? this.statisticheSrv.academy().pipe(catchError(() => of([] as StatisticaAcademy[])))
          : of([] as StatisticaAcademy[]),
      ),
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

  // ---------- dashboard del referente ----------

  saluto = computed(() => {
    const hour = new Date().getHours();
    return hour < 13 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera';
  });

  // le assegnazioni annullate non contano nelle percentuali
  private attive = computed(() => (this.assegnazioni() ?? []).filter((a) => a.stato !== 'annullato'));

  kpi = computed(() => {
    const c = this.counts();
    if (!c) return null;
    const attive = this.attive();
    const coinvolti = new Set(attive.map((a) => a.dipendente.id)).size;
    const team = this.dipendenti()?.length ?? 0;
    const limite = new Date();
    limite.setDate(limite.getDate() + 7);
    const inScadenza = attive.filter(
      (a) => a.stato === 'assegnato' && new Date(a.dataScadenza) <= limite,
    ).length;
    return {
      corsiAttivi: (this.corsi() ?? []).filter((corso) => corso.attivo).length,
      dipendenti: coinvolti,
      percTeam: team ? Math.round((coinvolti / team) * 100) : null,
      percCompletamenti: attive.length ? Math.round((c.completati / attive.length) * 100) : 0,
      inScadenza,
    };
  });

  // percentuale di completamento per mese (ultimi 6 mesi con dati), somma di tutte le categorie
  trend = computed(() => {
    const perMese = new Map<string, { assegnate: number; completate: number }>();
    for (const r of this.statistiche() ?? []) {
      const m = perMese.get(r.mese) ?? { assegnate: 0, completate: 0 };
      m.assegnate += r.numeroAssegnazioni;
      m.completate += r.numeroCompletamenti;
      perMese.set(r.mese, m);
    }
    return [...perMese.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([mese, m]) => ({
        label: MESI_BREVI[Number(mese.split('-')[1]) - 1] ?? mese,
        perc: m.assegnate ? Math.round((m.completate / m.assegnate) * 100) : 0,
      }));
  });

  yTicks = [100, 75, 50, 25, 0];

  // ciambella SVG: un arco per ogni stato (completati, in corso, in ritardo)
  donut = computed(() => {
    const c = this.counts();
    if (!c) return null;
    const totale = c.totale - c.annullati;
    const parti = [
      { label: 'Completati', valore: c.completati, classe: 'ok' },
      { label: 'In corso', valore: c.assegnati, classe: 'run' },
      { label: 'In ritardo', valore: c.scaduti, classe: 'late' },
    ];
    let offset = 0;
    const archi = parti.map((p) => {
      const length = totale ? (p.valore / totale) * DONUT_LENGTH : 0;
      const arco = { ...p, dash: `${length} ${DONUT_LENGTH - length}`, offset: -offset };
      offset += length;
      return arco;
    });
    return {
      totale,
      perc: totale ? Math.round((c.completati / totale) * 100) : 0,
      archi,
      raggio: DONUT_RADIUS,
    };
  });

  recenti = computed(() =>
    [...(this.assegnazioni() ?? [])]
      .sort((a, b) => b.dataAssegnazione.localeCompare(a.dataAssegnazione))
      .slice(0, 4),
  );

  iniziali(user: User): string {
    return `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase();
  }

  // stesso modal della pagina Assegnazioni: un corso attivo a uno o più dipendenti
  openNew() {
    const attivi = (this.corsi() ?? []).filter((c) => c.attivo);
    const dipendenti = this.dipendenti() ?? [];
    AssegnazioneFormComponent.openNew(this.modalService, attivi, dipendenti).then(
      ({ dipendenti: ids, ...base }) => {
        const scelti = dipendenti.filter((d) => ids.includes(d.id));
        this.assegnazioneSrv.createMany(base, scelti).subscribe((result) => {
          const { success, error } = describeBulk(result);
          this.errorMessage.set(null);
          this.successMessage.set(success);
          this.warningMessage.set(error);
          this.reload.update((n) => n + 1);
        });
      },
      () => {},
    );
  }
}
