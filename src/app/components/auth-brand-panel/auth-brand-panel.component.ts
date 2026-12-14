import { Component, input } from '@angular/core';

// Pannello blu a sinistra di login e registrazione (nascosto sotto lg dalla pagina che lo usa).
@Component({
  selector: 'app-auth-brand-panel',
  templateUrl: './auth-brand-panel.component.html',
  styleUrl: './auth-brand-panel.component.css',
})
export class AuthBrandPanelComponent {
  title = input.required<string>();
  text = input.required<string>();
  quote = input<string>('');
}
