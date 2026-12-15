import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NavUserComponent } from '../nav-user/nav-user.component';
import { AuthService } from '../../services/auth.service';
import { IfAuthenticatedDirective } from '../../utils/if-authenticated.directive';
import { APP_NAME, HOME_ROUTE, NAV_LINKS } from '../../app.constants';

/* Navbar: logo, link di navigazione (solo da loggati) e a destra
l'utente loggato con il pulsante di logout, oppure il pulsante Login. */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, NavUserComponent, IfAuthenticatedDirective],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent {
  private authSrv = inject(AuthService);
  private router = inject(Router);

  appName = APP_NAME;
  homeRoute = HOME_ROUTE;
  currentUser = this.authSrv.currentUser;

  // solo i link compatibili con il ruolo dell'utente loggato
  links = computed(() =>
    NAV_LINKS.filter((link) => !link.roles || this.authSrv.hasRole(...link.roles)),
  );

  // url corrente senza query string (es. /login?dest=/users -> /login)
  private currentPath = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split('?')[0]),
    ),
    { initialValue: this.router.url.split('?')[0] },
  );

  // nelle pagine di benvenuto, login e registrazione il pulsante Login in navbar è superfluo
  showLoginBtn = computed(() => !['/welcome', '/login', '/register'].includes(this.currentPath()));

  logout() {
    // a logout completato vado direttamente alla pagina di benvenuto: la guard non verrebbe rieseguita
    // se restassi sulla stessa rotta e la pagina protetta resterebbe visibile
    this.authSrv.logout().subscribe(() => this.router.navigate(['/welcome']));
  }
}
