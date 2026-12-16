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
import { CorsoFormComponent, CorsoFormResult } from '../../components/corso-form/corso-form.component';
import { AssegnazioneFormComponent } from '../../components/assegnazione-form/assegnazione-form.component';
import { StatoBadgeComponent } from '../../components/stato-badge/stato-badge.component';
import { ItDatePipe } from '../../utils/it-date.pipe';
import { errorMessage } from '../../utils/http-error';

const MESI_BREVI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
const DONUT_RADIUS = 70;
const DONUT_LENGTH = 2 * Math.PI * DONUT_RADIUS;
const RING_RADIUS = 78;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const MAX_CORSI_TABELLA = 5;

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
    toObservable(this.reload).pipe(
      switchMap(() =>
        this.isReferente() ? this.corsoSrv.find().pipe(catchError(() => of([] as Corso[]))) : of([] as Corso[]),
      ),
    ),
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

  // ---------- dashboard del dipendente ----------

  // tutti i corsi ancora da completare (in corso o scaduti), per scadenza
  private daCompletare = computed(() =>
    (this.assegnazioni() ?? [])
      .filter((a) => a.stato === 'assegnato' || a.stato === 'scaduto')
      .sort((a, b) => a.dataScadenza.localeCompare(b.dataScadenza)),
  );

  // nella tabella finale solo i primi 5 corsi ancora da completare
  corsiTabella = computed(() => this.daCompletare().slice(0, MAX_CORSI_TABELLA));
  altriCorsi = computed(() => Math.max(0, this.daCompletare().length - MAX_CORSI_TABELLA));
  corsoDaRiprendere = computed(() => this.daCompletare()[0] ?? null);

  empStats = computed(() => {
    const list = this.assegnazioni();
    if (!list) return null;
    const attive = list.filter((a) => a.stato !== 'annullato');
    const completati = attive.filter((a) => a.stato === 'completato');
    const oggi = new Date();
    const oreTotali = completati.reduce((tot, a) => tot + (a.corso.durataOre ?? 0), 0);
    const oreMese = completati
      .filter((a) => {
        const d = a.dataCompletamento ? new Date(a.dataCompletamento) : null;
        return !!d && d.getMonth() === oggi.getMonth() && d.getFullYear() === oggi.getFullYear();
      })
      .reduce((tot, a) => tot + (a.corso.durataOre ?? 0), 0);
    const prossima = this.daCompletare()[0] ?? null;
    return {
      assegnati: attive.length,
      daCompletare: this.daCompletare().length,
      completati: completati.length,
      oreTotali,
      oreMese,
      perc: attive.length ? Math.round((completati.length / attive.length) * 100) : 0,
      prossima,
      giorni: prossima ? this.giorniA(prossima.dataScadenza) : null,
    };
  });

  // anello di avanzamento del banner
  ring = computed(() => {
    const s = this.empStats();
    if (!s) return null;
    const length = (s.perc / 100) * RING_LENGTH;
    return { raggio: RING_RADIUS, dash: `${length} ${RING_LENGTH - length}`, perc: s.perc };
  });

  giorniA(data: string): number {
    const oggi = new Date();
    oggi.setHours(0, 0, 0, 0);
    const scad = new Date(data);
    scad.setHours(0, 0, 0, 0);
    return Math.round((scad.getTime() - oggi.getTime()) / 86400000);
  }

  // etichetta e colore della scadenza di una riga della tabella
  scadenzaInfo(a: Assegnazione): { testo: string; classe: string } {
    const g = this.giorniA(a.dataScadenza);
    if (g < 0) return { testo: `Scaduto da ${-g} gg`, classe: 'late' };
    if (g === 0) return { testo: 'Scade oggi', classe: 'late' };
    if (g <= 7) return { testo: `Tra ${g} gg`, classe: 'soon' };
    return { testo: `Tra ${g} gg`, classe: 'ok' };
  }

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

  // stesso modal del Catalogo: crea il corso e, se richiesto, lo assegna subito ai dipendenti scelti
  openNewCorso() {
    const categorie = [...new Set((this.corsi() ?? []).map((c) => c.categoria))];
    CorsoFormComponent.open(this.modalService, categorie, undefined, this.dipendenti() ?? []).then(
      (result) => this.saveCorso(result),
      () => {},
    );
  }

  private saveCorso({ corso: input, assegna }: CorsoFormResult) {
    this.corsoSrv.create(input).subscribe({
      next: (creato) => {
        if (!assegna) {
          this.done('Corso creato.', null);
          return;
        }
        const scelti = (this.dipendenti() ?? []).filter((d) => assegna.dipendenti.includes(d.id));
        this.assegnazioneSrv
          .createMany({ corso: creato.id, dataScadenza: assegna.dataScadenza }, scelti)
          .subscribe((bulk) => {
            const { success, error } = describeBulk(bulk);
            this.done(`Corso creato.${success ? ' ' + success : ''}`, error);
          });
      },
      error: (response) => {
        this.successMessage.set(null);
        this.errorMessage.set(errorMessage(response));
      },
    });
  }

  private done(success: string | null, warning: string | null) {
    this.errorMessage.set(null);
    this.successMessage.set(success);
    this.warningMessage.set(warning);
    this.reload.update((n) => n + 1);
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
