import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Corso, CorsoInput, User } from '../../entities';
import { DipendentiPickerComponent } from '../dipendenti-picker/dipendenti-picker.component';
import { today } from '../../utils/date';

// risultato del modal: il corso e, se richiesto, i dipendenti a cui assegnarlo subito
export interface CorsoFormResult {
  corso: CorsoInput;
  assegna?: { dipendenti: string[]; dataScadenza: string };
}

// la durata deve essere maggiore di zero (come la validazione del backend)
const positiveValidator = (control: AbstractControl): ValidationErrors | null =>
  Number(control.value) > 0 ? null : { positive: true };

/* Contenuto del modal "Nuovo corso" / "Modifica corso". Si apre con CorsoFormComponent.open():
la Promise restituita si risolve con i valori del form, si rifiuta se l'utente annulla. */
@Component({
  selector: 'app-corso-form',
  imports: [ReactiveFormsModule, DipendentiPickerComponent],
  templateUrl: './corso-form.component.html',
})
export class CorsoFormComponent {
  activeModal = inject(NgbActiveModal);
  private fb = inject(NonNullableFormBuilder);

  editing = signal(false);
  submitted = signal(false);
  categories = signal<string[]>([]);
  dipendenti = signal<User[]>([]);
  selected = signal<string[]>([]);
  minDate = today();

  // l'assegnazione immediata c'è solo alla creazione (per un corso esistente si usa la pagina Assegnazioni)
  canAssign = computed(() => !this.editing() && this.dipendenti().length > 0);

  form = this.fb.group({
    titolo: ['', Validators.required],
    descrizione: [''],
    categoria: ['', Validators.required],
    durataOre: [1, [Validators.required, positiveValidator]],
    obbligatorio: [false],
    attivo: [true],
    dataScadenza: [''], // serve solo se si scelgono dipendenti
  });

  constructor() {
    // corso obbligatorio => tutti i dipendenti selezionati; tolto il flag => selezione azzerata
    this.form.controls.obbligatorio.valueChanges.pipe(takeUntilDestroyed()).subscribe((obbligatorio) => {
      if (this.editing()) return;
      this.selected.set(obbligatorio ? this.dipendenti().map((d) => d.id) : []);
    });
  }

  static open(
    modalService: NgbModal,
    categories: string[],
    corso?: Corso,
    dipendenti: User[] = [],
  ): Promise<CorsoFormResult> {
    const modalRef = modalService.open(CorsoFormComponent, {
      centered: true,
      scrollable: true,
      modalDialogClass: 'modal-brand',
    });
    const instance = modalRef.componentInstance as CorsoFormComponent;
    instance.categories.set(categories);
    instance.dipendenti.set(dipendenti);
    if (corso) {
      instance.editing.set(true);
      instance.form.patchValue({
        titolo: corso.titolo,
        descrizione: corso.descrizione ?? '',
        categoria: corso.categoria,
        durataOre: corso.durataOre,
        obbligatorio: corso.obbligatorio,
        attivo: corso.attivo,
      });
    }
    return modalRef.result;
  }

  invalid(name: keyof CorsoFormComponent['form']['controls']): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  // errore dell'assegnazione immediata (null se va bene o se non si è scelto nessun dipendente)
  assignError(): string | null {
    if (!this.canAssign() || this.selected().length === 0) return null;
    const { attivo, dataScadenza } = this.form.getRawValue();
    if (!attivo) {
      return 'Un corso non attivo non può essere assegnato: attivalo oppure deseleziona i dipendenti.';
    }
    if (!dataScadenza) return 'Indica la data di scadenza.';
    if (dataScadenza < this.minDate) return 'La scadenza non può essere nel passato.';
    return null;
  }

  submit() {
    this.submitted.set(true);
    if (this.form.invalid || this.assignError()) {
      this.form.markAllAsTouched();
      return;
    }
    const { dataScadenza, ...value } = this.form.getRawValue();
    const result: CorsoFormResult = {
      corso: {
        ...value,
        titolo: value.titolo.trim(),
        categoria: value.categoria.trim(),
        durataOre: Number(value.durataOre),
      },
    };
    if (this.canAssign() && this.selected().length) {
      result.assegna = { dipendenti: this.selected(), dataScadenza };
    }
    this.activeModal.close(result);
  }
}
