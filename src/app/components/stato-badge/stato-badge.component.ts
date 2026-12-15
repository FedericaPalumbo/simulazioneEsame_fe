import { Component, computed, input } from '@angular/core';
import { AssignmentState, STATE_LABELS } from '../../entities';

const STATE_CLASSES: Record<AssignmentState, string> = {
  assegnato: 'text-bg-primary',
  completato: 'text-bg-success',
  scaduto: 'text-bg-danger',
  annullato: 'text-bg-secondary',
};

/* Badge colorato con lo stato di un'assegnazione: <app-stato-badge [stato]="a.stato" /> */
@Component({
  selector: 'app-stato-badge',
  template: `<span class="badge" [class]="cssClass()">{{ label() }}</span>`,
})
export class StatoBadgeComponent {
  stato = input.required<AssignmentState>();

  label = computed(() => STATE_LABELS[this.stato()]);
  cssClass = computed(() => STATE_CLASSES[this.stato()]);
}
