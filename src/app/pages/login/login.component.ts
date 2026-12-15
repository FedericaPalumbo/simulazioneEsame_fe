import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { catchError, EMPTY } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { AuthBrandPanelComponent } from '../../components/auth-brand-panel/auth-brand-panel.component';
import { errorMessage } from '../../utils/http-error';
import { EMAIL_PATTERN } from '../../utils/validators';
import { HOME_ROUTE } from '../../app.constants';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterModule, AuthBrandPanelComponent],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  protected fb = inject(FormBuilder);
  protected authSrv = inject(AuthService);
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);

  loginForm = this.fb.nonNullable.group({
    email: ['', { validators: [Validators.required, Validators.pattern(EMAIL_PATTERN)] }],
    password: ['', { validators: [Validators.required] }],
  });

  errorMessage = signal<string | null>(null);

  ngOnInit() {
    // appena l'utente riscrive qualcosa l'errore precedente sparisce
    this.loginForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.errorMessage.set(null));
  }

  login() {
    if (this.loginForm.invalid) return;

    const { email, password } = this.loginForm.getRawValue();
    this.authSrv
      .login(email, password)
      .pipe(
        catchError((response) => {
          // credenziali errate (400: "Email o password non corretti") oppure server non raggiungibile
          this.errorMessage.set(errorMessage(response));
          return EMPTY;
        }),
      )
      .subscribe(() => {
        // se la guard ci ha mandato qui da una pagina protetta, torno a quella (?dest=...)
        const dest = this.activatedRoute.snapshot.queryParams['dest'] || HOME_ROUTE;
        this.router.navigateByUrl(dest);
      });
  }
}
