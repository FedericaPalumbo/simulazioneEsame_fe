import { Component, computed, input, model } from '@angular/core';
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
  // id dei dipendenti già assegnati: appaiono spuntati ma non si possono cambiare e non finiscono in `selected`
  locked = input<string[]>([]);

  // quanti risultano spuntati (nuovi + già assegnati)
  count = computed(() => new Set([...this.selected(), ...this.locked()]).size);

  isLocked(id: string): boolean {
    return this.locked().includes(id);
  }

  isSelected(id: string): boolean {
    return this.isLocked(id) || this.selected().includes(id);
  }

  toggle(id: string) {
    if (this.isLocked(id)) return;
    this.selected.update((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  }

  selectAll() {
    this.selected.set(this.dipendenti().map((d) => d.id).filter((id) => !this.isLocked(id)));
  }

  clear() {
    this.selected.set([]);
  }
}
