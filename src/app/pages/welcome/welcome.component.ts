import { Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { HOME_ROUTE } from '../../app.constants';

@Component({
  selector: 'app-welcome',
  imports: [RouterModule],
  templateUrl: './welcome.component.html',
  styleUrl: './welcome.component.css',
})
export class WelcomeComponent {
  protected authSrv = inject(AuthService);
  private router = inject(Router);

  ngOnInit() {
    // Se l'utente è già autenticato non ha senso mostrare la scelta login/registrazione
    if (this.authSrv.isAuthenticated()) {
      this.router.navigate([HOME_ROUTE]);
    }
  }
}
