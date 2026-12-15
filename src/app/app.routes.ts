import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { WelcomeComponent } from './pages/welcome/welcome.component';
import { UserListComponent } from './pages/user-list/user-list.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { MieiCorsiComponent } from './pages/miei-corsi/miei-corsi.component';
import { AssegnazioneDettaglioComponent } from './pages/assegnazione-dettaglio/assegnazione-dettaglio.component';
import { CatalogoComponent } from './pages/catalogo/catalogo.component';
import { AssegnazioniComponent } from './pages/assegnazioni/assegnazioni.component';
import { StatisticheComponent } from './pages/statistiche/statistiche.component';
import { authGuard } from './utils/auth.guard';
import { roleGuard } from './utils/role.guard';
import { guestGuard } from './utils/guest.guard';

// Le rotte più specifiche vanno PRIMA di quelle generiche
// (es. 'products/:productId/items/:id' prima di 'products/:id' prima di 'products').
// Pagina nuova? Aggiungi anche il link in NAV_LINKS (app.constants.ts).
// Pagina riservata a un ruolo? canActivate: [authGuard, roleGuard('referente_academy')] (e `roles` nel link).
export const routes: Routes = [
  {
    path: 'home',
    component: DashboardComponent,
    canActivate: [authGuard],
  },
  // area dipendente
  {
    path: 'miei-corsi/:id',
    component: AssegnazioneDettaglioComponent,
    canActivate: [authGuard, roleGuard('dipendente')],
  },
  {
    path: 'miei-corsi',
    component: MieiCorsiComponent,
    canActivate: [authGuard, roleGuard('dipendente')],
  },
  // area referente Academy
  {
    path: 'catalogo',
    component: CatalogoComponent,
    canActivate: [authGuard, roleGuard('referente_academy')],
  },
  {
    path: 'assegnazioni',
    component: AssegnazioniComponent,
    canActivate: [authGuard, roleGuard('referente_academy')],
  },
  {
    path: 'statistiche',
    component: StatisticheComponent,
    canActivate: [authGuard, roleGuard('referente_academy')],
  },
  {
    path: 'users',
    component: UserListComponent,
    canActivate: [authGuard, roleGuard('referente_academy')],
  },
  {
    path: 'welcome',
    component: WelcomeComponent,
  },
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [guestGuard],
  },
  {
    path: 'register',
    component: RegisterComponent,
    canActivate: [guestGuard],
  },
  {
    path: '',
    redirectTo: '/welcome',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: '/welcome',
  },
];
