import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { WelcomeComponent } from './pages/welcome/welcome.component';
import { UserListComponent } from './pages/user-list/user-list.component';
import { HomeComponent } from './pages/home/home.component';
import { authGuard } from './utils/auth.guard';
import { roleGuard } from './utils/role.guard';

// Le rotte più specifiche vanno PRIMA di quelle generiche
// (es. 'products/:productId/items/:id' prima di 'products/:id' prima di 'products').
// Pagina nuova? Aggiungi anche il link in NAV_LINKS (app.constants.ts).
// Pagina riservata a un ruolo? canActivate: [authGuard, roleGuard('referente_academy')] (e `roles` nel link).
export const routes: Routes = [
  // TODO: qui le rotte delle nuove risorse, tutte con canActivate: [authGuard]
  {
    path: 'home',
    component: HomeComponent,
    canActivate: [authGuard],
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
  },
  {
    path: 'register',
    component: RegisterComponent,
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
