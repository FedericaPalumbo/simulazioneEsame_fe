import { Component, input, output } from '@angular/core';
import { ROLE_LABELS, User } from '../../entities';

// Utente loggato in navbar: avatar, nome, ruolo e pulsante di uscita.
@Component({
  selector: 'app-nav-user',
  templateUrl: './nav-user.component.html',
  styleUrl: './nav-user.component.css',
})
export class NavUserComponent {
  user = input.required<User>();

  logoutEvent = output({ alias: 'logout' });

  roleLabels = ROLE_LABELS;

  logout() {
    this.logoutEvent.emit();
  }
}
