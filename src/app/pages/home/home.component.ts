import { Component, inject } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ROLE_LABELS } from '../../entities';

// Pagina di arrivo dopo il login. Per ora è solo un saluto: qui andranno i collegamenti
// alle funzionalità del ruolo (corsi assegnati per il dipendente, catalogo e statistiche per il referente).
@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
})
export class HomeComponent {
  protected authSrv = inject(AuthService);
  currentUser = this.authSrv.currentUser;
  roleLabels = ROLE_LABELS;
}
