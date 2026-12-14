# Simulazione Esame – Frontend

Base di partenza Angular 21 + ng-bootstrap costruita sulla struttura di `EsameJavaScript_FE`.
Backend: [simulazioneEsame_be](https://github.com/FedericaPalumbo/simulazioneEsame_be) (Express + MongoDB).

Contiene già: registrazione (con modal di successo), login con JWT, navbar con utente loggato,
guard e interceptor, direttive `*ifAuthenticated` e `*ifRole`, pagina **Utenti** con filtro per ruolo,
ricerca e paginazione, modal di conferma riusabile.

## Avvio
```bash
npm install
npm start          # http://localhost:4200
```
Il backend deve girare su `http://localhost:3000` (`npm run dev` nella repo del backend):
`proxy.conf.json` inoltra ogni chiamata `/api/**` a quella porta, quindi nel codice si scrive sempre `/api/...`.

## Struttura
```
src/
|-- styles.css                     colori del brand + classi riusabili (vedi sotto)
`-- app/
    |-- app.constants.ts           APP_NAME, HOME_ROUTE, PAGE_SIZE, NAV_LINKS
    |-- app.routes.ts              rotte (le più specifiche per prime)
    |-- app.config.ts              router, HttpClient + interceptor, locale it-IT
    |-- entities.ts                USER_ROLES, ROLE_LABELS, User (+ le nuove entity)
    |-- services/
    |   |-- auth.service.ts        currentUser (signal), login, register, logout, hasRole, fetchUser
    |   |-- jwt.service.ts         token in localStorage
    |   `-- user.service.ts        GET /api/users?type=
    |-- utils/
    |   |-- auth.guard.ts          rotta protetta -> /login?dest=...
    |   |-- role.guard.ts          roleGuard('teacher') per pagine riservate a un ruolo
    |   |-- auth.interceptor.ts    aggiunge Bearer token, su 401 fa logout
    |   |-- if-authenticated.directive.ts   *ifAuthenticated
    |   |-- if-role.directive.ts            *ifRole="'teacher'"  /  *ifRole="['a','b']"
    |   |-- validators.ts          passwordValidator, urlValidator (come il DTO del backend)
    |   `-- http-error.ts          errorMessage(response) per i messaggi di errore
    |-- components/
    |   |-- navbar/ + nav-user/    logo, NAV_LINKS, utente loggato / pulsante Login
    |   |-- pagination/            < 1 2 3 > (input page, totalPages; output onPageChange)
    |   |-- user-card/             card di un utente
    |   |-- confirm-modal/         ConfirmModalComponent.open(modal, { message })
    |   |-- register-success/      modal "registrato con successo"
    |   `-- auth-brand-panel/      pannello blu di login/registrazione
    `-- pages/
        |-- welcome/   login/   register/
        `-- user-list/             lista utenti: esempio completo da copiare
```

## Prima cosa da fare con le specifiche della simulazione
1. **Ruoli**: modifica `USER_ROLES` e `ROLE_LABELS` in `src/app/entities.ts` (stessi valori del backend).
   Registrazione, filtro in `/users`, nav-user e `*ifRole` si adattano da soli.
2. **Nome app e home**: `APP_NAME` e `HOME_ROUTE` in `app.constants.ts`; titolo in `src/index.html`.
3. **Colori**: variabili `--brand-*` in `src/styles.css`.
4. Leggi le specifiche (yaml/swagger): campi required, status code, comportamenti per ruolo.

## Come aggiungere una nuova risorsa (es. `product`)
1. **Tipo** in `entities.ts`: `export type Product = { id: string; name: string; ... }`
2. **Service** `services/product.service.ts` (copia lo stile di `user.service.ts`):
   ```ts
   @Injectable({ providedIn: 'root' })
   export class ProductService {
     private http = inject(HttpClient);
     find() { return this.http.get<Product[]>('/api/products'); }
     create(p: CreateProductPayload) { return this.http.post<Product>('/api/products', p); }
   }
   ```
   Api annidate: `` `/api/products/${productId}/items` ``.
3. **Pagina lista** `pages/product-list/`: copia `user-list` (signal + `computed` per ricerca e paginazione).
4. **Card** `components/product-card/`: copia `user-card`. Per renderla cliccabile aggiungi
   `onDetail = output<Product>()` e `(click)="onDetail.emit(product())"`; la pagina fa `router.navigate(['/products', id])`.
5. **Rotta** in `app.routes.ts` con `canActivate: [authGuard]` (e `roleGuard(...)` se serve) e link in `NAV_LINKS`.
6. **Creazione con modal** (pattern della repo originale, 3 file):
   - `product-form` = contenuto del modal (usa `NgbActiveModal`, chiude con `activeModal.close(valori)`)
   - `product-addpulsante` = bottone che fa `modalService.open(ProductFormComponent, { modalDialogClass: 'modal-brand' })`
     e in `result.then(...)` emette `onAdd`; il modal con un solo campo usa `'modal-brand modal-brand-narrow'`
   - la pagina chiama `service.create(...)` e ricarica la lista (es. `BehaviorSubject` + `switchMap`)
7. **Eliminazione**: `ConfirmModalComponent.open(this.modalService, { message: 'Eliminare?' }).then(() => ..., () => {})`
8. **Mostrare/nascondere per ruolo**: `<button *ifRole="'teacher'">...</button>`, con alternativa
   `*ifRole="'teacher'; else vistaStudente"`. Da codice: `authSrv.hasRole('teacher')`.

## Classi riusabili in `styles.css`
| Classe | Uso |
|---|---|
| `.app-page` + `.page-container` | contenitore di una pagina con lista |
| `.page-header`, `.eyebrow`, `.page-title`, `.page-subtitle` | intestazione della pagina |
| `.toolbar`, `.search-box`, `.count` | barra di ricerca e conteggio |
| `.card-grid` | griglia responsive di card |
| `.btn-brand` | pulsante principale blu (`class="btn btn-brand"`) |
| `.pill-switch` | selettore a pillole (filtro, scelta ruolo) |
| `.modal-brand`, `.modal-brand-narrow` | stile dei modal ng-bootstrap (`modalDialogClass`) |
| `.auth-page` | layout a due colonne di login/registrazione |

## Promemoria dalla consegna originale
- Usare ng-bootstrap (modal, ecc.) e consultare gli esempi della documentazione.
- Suddividere in componenti: se un comportamento si ripete deve essere riusabile.
- Tutte le pagine (tranne welcome, login, register) richiedono autenticazione.
- Dopo il login si torna alla pagina richiesta (`?dest=`), altrimenti alla `HOME_ROUTE`.
- Lo stile conta poco, ma deve sembrare che ci si sia provato.

## Test
`npm test` (Vitest). Sono inclusi test su app, validatori e pagina Utenti (esempio di test con `HttpTestingController`).
