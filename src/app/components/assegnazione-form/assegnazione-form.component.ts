import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap } from 'rxjs';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Assegnazione, Corso, ModificaAssegnazione, User } from '../../entities';
import { DipendentiPickerComponent } from '../dipendenti-picker/dipendenti-picker.component';
import { toDateInput, today } from '../../utils/date';
import { AssegnazioneService } from '../../services/assegnazione.service';

// risultato del modal "Assegna un corso": lo stesso corso a uno o più dipendenti
export interface NuovaAssegnazioneMultipla {
  corso: string;
  dipendenti: string[];
  dataAssegnazione?: string;
  dataScadenza: string;
}

/* Modal per assegnare un corso (openNew) o spostare le date di un'assegnazione in corso (openEdit).
Le Promise si risolvono con i valori del form, si rifiutano se l'utente annulla. */
@Component({
  selector: 'app-assegnazione-form',
  imports: [ReactiveFormsModule, DipendentiPickerComponent],
  templateUrl: './assegnazione-form.component.html',
})
export class AssegnazioneFormComponent {
  activeModal = inject(NgbActiveModal);
  private fb = inject(NonNullableFormBuilder);
  private assegnazioneSrv = inject(AssegnazioneService);

  mode = signal<'new' | 'edit'>('new');
  submitted = signal(false);
  corsi = signal<Corso[]>([]);
  dipendenti = signal<User[]>([]);
  current = signal<Assegnazione | null>(null);
  selected = signal<string[]>([]);
  // dipendenti che partecipano già al corso scelto (appaiono spuntati e bloccati)
  locked = signal<string[]>([]);
  maxDate = today();

  form = this.fb.group(
    {
      corso: [''],
      dataAssegnazione: [''],
      dataScadenza: ['', Validators.required],
    },
    { validators: [(group: AbstractControl) => this.checkDates(group)] },
  );

  constructor() {
    // scelto un corso: carico chi lo sta già seguendo e lo mostro già selezionato
    this.form.controls.corso.valueChanges
      .pipe(
        switchMap((corsoId) => {
          this.locked.set([]);
          this.selected.set([]);
          if (!corsoId) return of([] as Assegnazione[]);
          return this.assegnazioneSrv.find({ corso: corsoId }).pipe(catchError(() => of([] as Assegnazione[])));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((list) =>
        this.locked.set([
          ...new Set(list.filter((a) => a.stato !== 'annullato').map((a) => a.dipendente.id)),
        ]),
      );
  }

  // la scadenza non può precedere la data di assegnazione (default: oggi)
  private checkDates(group: AbstractControl): ValidationErrors | null {
    const from =
      (group.get('dataAssegnazione')?.value as string) || (this.mode() === 'new' ? today() : '');
    const to = group.get('dataScadenza')?.value as string;
    return from && to && to < from ? { scadenzaPrecedente: true } : null;
  }

  static openNew(
    modalService: NgbModal,
    corsi: Corso[],
    dipendenti: User[],
  ): Promise<NuovaAssegnazioneMultipla> {
    const modalRef = modalService.open(AssegnazioneFormComponent, {
      centered: true,
      modalDialogClass: 'modal-brand',
    });
    const instance = modalRef.componentInstance as AssegnazioneFormComponent;
    instance.corsi.set(corsi);
    instance.dipendenti.set(dipendenti);
    instance.form.controls.corso.addValidators(Validators.required);
    instance.form.updateValueAndValidity();
    return modalRef.result;
  }

  static openEdit(modalService: NgbModal, assegnazione: Assegnazione): Promise<ModificaAssegnazione> {
    const modalRef = modalService.open(AssegnazioneFormComponent, {
      centered: true,
      modalDialogClass: 'modal-brand',
    });
    const instance = modalRef.componentInstance as AssegnazioneFormComponent;
    instance.mode.set('edit');
    instance.current.set(assegnazione);
    instance.form.patchValue({
      dataAssegnazione: toDateInput(assegnazione.dataAssegnazione),
      dataScadenza: toDateInput(assegnazione.dataScadenza),
    });
    return modalRef.result;
  }

  invalid(name: keyof AssegnazioneFormComponent['form']['controls']): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  dipendentiInvalid(): boolean {
    return this.mode() === 'new' && this.submitted() && this.selected().length === 0;
  }

  datesInvalid(): boolean {
    return !!this.form.errors?.['scadenzaPrecedente'];
  }

  submit() {
    this.submitted.set(true);
    if (this.form.invalid || this.dipendentiInvalid()) {
      this.form.markAllAsTouched();
      return;
    }
    const { corso, dataAssegnazione, dataScadenza } = this.form.getRawValue();
    const dates = {
      ...(dataAssegnazione ? { dataAssegnazione } : {}),
      dataScadenza,
    };
    this.activeModal.close(
      this.mode() === 'new' ? { corso, dipendenti: this.selected(), ...dates } : dates,
    );
  }
}
