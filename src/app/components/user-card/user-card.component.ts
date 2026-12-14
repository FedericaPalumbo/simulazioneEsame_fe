import { Component, input } from '@angular/core';
import { ROLE_LABELS, User } from '../../entities';

// Card di un utente: avatar, nome e ruolo.
// Per renderla cliccabile (dettaglio) aggiungi un output e, nel template, (click) come in una card
// con output onDetail: la pagina che la usa decide poi dove navigare.
@Component({
  selector: 'app-user-card',
  templateUrl: './user-card.component.html',
  styleUrl: './user-card.component.css',
})
export class UserCardComponent {
  user = input.required<User>();

  roleLabels = ROLE_LABELS;
}
