import { Component, input, model } from '@angular/core';
import { User } from '../../entities';

/* Elenco di dipendenti con checkbox per sceglierne più di uno (con "Tutti" / "Nessuno").
Uso: <app-dipendenti-picker [dipendenti]="lista" [(selected)]="idSelezionati" />
dove idSelezionati è un signal<string[]> con gli id scelti. */
@Component({
  selector: 'app-dipendenti-picker',
  templateUrl: './dipendenti-picker.component.html',
})
export class DipendentiPickerComponent {
  dipendenti = input.required<User[]>();
  selected = model<string[]>([]);
  invalid = input(false);

  isSelected(id: string): boolean {
    return this.selected().includes(id);
  }

  toggle(id: string) {
    this.selected.update((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  }

  selectAll() {
    this.selected.set(this.dipendenti().map((d) => d.id));
  }

  clear() {
    this.selected.set([]);
  }
}
