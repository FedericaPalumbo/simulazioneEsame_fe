import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterModule } from '@angular/router';
import { catchError, EMPTY, switchMap } from 'rxjs';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AuthService } from '../../services/auth.service';
import { ROLE_LABELS, USER_ROLES, UserRole } from '../../entities';
import { AuthBrandPanelComponent } from '../../components/auth-brand-panel/auth-brand-panel.component';
import { RegisterSuccessComponent } from '../../components/register-success/register-success.component';
import { EMAIL_PATTERN, passwordValidator } from '../../utils/validators';
import { errorMessage } from '../../utils/http-error';
import { HOME_ROUTE } from '../../app.constants';

// messaggio mostrato sotto il campo quando è vuoto
const REQUIRED_MESSAGES: Record<string, string> = {
  firstName: 'Inserisci il tuo nome.',
  lastName: 'Inserisci il tuo cognome.',
  email: 'Inserisci la tua email.',
  password: 'Inserisci una password.',
};

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterModule, AuthBrandPanelComponent],
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  protected fb = inject(FormBuilder);
  protected authSrv = inject(AuthService);
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);
  private modalService = inject(NgbModal);

  // ruoli tra cui scegliere (uno per pulsante): vengono da entities.ts
  roles = USER_ROLES;
  roleLabels = ROLE_LABELS;

  registerForm = this.fb.nonNullable.group({
    role: new FormControl<UserRole>(USER_ROLES[0], {
      nonNullable: true,
      validators: [Validators.required],
    }),
    firstName: ['', { validators: [Validators.required] }],
    lastName: ['', { validators: [Validators.required] }],
    // il pattern richiede anche il punto dopo la @ (Validators.email accetterebbe "mario@azienda"),
    // come @IsEmail del backend
    email: ['', { validators: [Validators.required, Validators.pattern(EMAIL_PATTERN)] }],
    password: ['', { validators: [Validators.required, passwordValidator] }],
  });

  errorMessage = signal<string | null>(null);
  // errori di un campo specifico restituiti dal backend (es. { email: 'Esiste già un account...' })
  serverErrors = signal<Record<string, string>>({});

  ngOnInit() {
    this.registerForm.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.errorMessage.set(null);
      this.serverErrors.set({});
    });
  }

  // messaggio di errore da mostrare sotto il campo (null = nessun errore).
  // Gli errori di validazione compaiono solo dopo che l'utente ha toccato il campo
  // o ha premuto "Crea account"
  fieldError(name: string): string | null {
    const serverError = this.serverErrors()[name];
    if (serverError) {
      return serverError;
    }

    const control = this.registerForm.get(name)!;
    if (!control.touched || !control.errors) {
      return null;
    }
    if (control.errors['required']) {
      return REQUIRED_MESSAGES[name];
    }
    if (control.errors['password']) {
      return control.errors['password'];
    }
    return "Inserisci un'email valida (es. nome@azienda.it).";
  }

  register() {
    if (this.registerForm.invalid) {
      // mostra subito gli errori di tutti i campi non validi
      this.registerForm.markAllAsTouched();
      return;
    }

    const data = this.registerForm.getRawValue();
    this.authSrv
      .register(data)
      .pipe(
        // registrazione riuscita: faccio subito il login con le stesse credenziali,
        // così l'utente entra senza passare dalla pagina di login
        switchMap(() => this.authSrv.login(data.email, data.password)),
        catchError((response) => {
          // 'UserExists' è l'errore previsto dal backend (400) quando l'email è già registrata
          if (response.error?.error === 'UserExists') {
            this.serverErrors.set({ email: 'Esiste già un account con questa email.' });
          } else {
            this.errorMessage.set(
              errorMessage(response, 'Impossibile contattare il server, riprova più tardi.'),
            );
          }
          return EMPTY;
        }),
      )
      .subscribe(() => this.openSuccessModal());
  }

  // mostra il modal di successo e, alla chiusura ("Continua" o click fuori), porta l'utente alla home
  private openSuccessModal() {
    const modalRef = this.modalService.open(RegisterSuccessComponent, { centered: true });
    const goHome = () => this.router.navigate([HOME_ROUTE]);
    modalRef.result.then(goHome, goHome);
  }
}
