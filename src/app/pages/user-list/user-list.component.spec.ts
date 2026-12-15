import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { User } from '../../entities';
import { UserListComponent } from './user-list.component';

const user = (id: string, firstName: string, role: User['role']): User => ({
  id,
  firstName,
  lastName: 'Rossi',
  fullName: `${firstName} Rossi`,
  email: `${firstName.toLowerCase()}@azienda.it`,
  role,
});

describe('UserListComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UserListComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('carica i dipendenti, filtra con la ricerca e ricarica cambiando ruolo', async () => {
    const fixture = TestBed.createComponent(UserListComponent);
    fixture.detectChanges();

    http
      .expectOne('/api/utenti?type=dipendente')
      .flush([user('1', 'Anna', 'dipendente'), user('2', 'Marco', 'dipendente')]);
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-user-card').length).toBe(2);

    fixture.componentInstance.onSearch('anna');
    fixture.detectChanges();
    expect(el.querySelectorAll('app-user-card').length).toBe(1);

    fixture.componentInstance.setRole('referente_academy');
    fixture.detectChanges();
    http.expectOne('/api/utenti?type=referente_academy').flush([user('3', 'Luisa', 'referente_academy')]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelectorAll('app-user-card').length).toBe(1);
    expect(el.textContent).toContain('Luisa Rossi');
  });

  it('mostra il messaggio di errore del backend', async () => {
    const fixture = TestBed.createComponent(UserListComponent);
    fixture.detectChanges();

    http
      .expectOne('/api/utenti?type=dipendente')
      .flush(
        { error: 'Unauthorized', message: 'Non autorizzato' },
        { status: 401, statusText: 'x' },
      );
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Non autorizzato');
  });
});
