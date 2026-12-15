import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap } from 'rxjs';
import { ROLE_LABELS, USER_ROLES, UserRole } from '../../entities';
import { UserService } from '../../services/user.service';
import { UserCardComponent } from '../../components/user-card/user-card.component';
import { PaginationComponent } from '../../components/pagination/pagination.component';
import { errorMessage } from '../../utils/http-error';
import { PAGE_SIZE } from '../../app.constants';

/* Lista degli utenti con filtro per ruolo, ricerca per nome e paginazione.
È anche l'esempio da copiare per ogni nuova pagina con lista:
  - il dato arriva da un service e diventa un signal (toSignal)
  - ricerca e paginazione sono calcolate lato client con computed()
  - le card e la paginazione sono componenti riusabili */
@Component({
  selector: 'app-user-list',
  imports: [UserCardComponent, PaginationComponent],
  templateUrl: './user-list.component.html',
})
export class UserListComponent {
  protected userSrv = inject(UserService);

  roles = USER_ROLES;
  roleLabels = ROLE_LABELS;

  // ruolo selezionato: GET /api/utenti?type=… (pagina riservata ai referenti Academy)
  role = signal<UserRole>(USER_ROLES[0]);

  errorMessage = signal<string | null>(null);

  // ogni volta che cambia il ruolo la lista viene ricaricata (null = in caricamento)
  users = toSignal(
    toObservable(this.role).pipe(
      switchMap((role) => {
        this.errorMessage.set(null);
        return this.userSrv.find(role).pipe(
          catchError((response) => {
            this.errorMessage.set(errorMessage(response));
            return of([]);
          }),
        );
      }),
    ),
    { initialValue: null },
  );

  // testo scritto nella barra di ricerca e pagina attuale (parte da 1)
  search = signal('');
  page = signal(1);

  // utenti il cui nome contiene il testo cercato
  visible = computed(() => {
    const text = this.search().trim().toLowerCase();
    return (this.users() ?? []).filter((user) => user.fullName.toLowerCase().includes(text));
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.visible().length / PAGE_SIZE)));

  // solo gli utenti della pagina attuale
  pageItems = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.visible().slice(start, start + PAGE_SIZE);
  });

  setRole(role: UserRole) {
    this.role.set(role);
    this.search.set('');
    this.page.set(1);
  }

  // quando si cerca si riparte dalla prima pagina
  onSearch(text: string) {
    this.search.set(text);
    this.page.set(1);
  }
}
