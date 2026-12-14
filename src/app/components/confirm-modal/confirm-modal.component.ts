import { Component, inject } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';

/* Modal di conferma generico (es. "Vuoi eliminare ...?"). Non va nel template di nessuna pagina:
si apre con NgbModal tramite il metodo statico open(), che restituisce una Promise
(risolta se l'utente conferma, rifiutata se annulla o chiude il modal):

  ConfirmModalComponent.open(this.modalService, { message: 'Eliminare il prodotto?' })
    .then(() => this.service.delete(id).subscribe(...), () => {}); */
export type ConfirmOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
};

@Component({
  selector: 'app-confirm-modal',
  templateUrl: './confirm-modal.component.html',
})
export class ConfirmModalComponent {
  activeModal = inject(NgbActiveModal);

  title = 'Sei sicuro?';
  message = '';
  confirmLabel = 'Conferma';

  static open(modalService: NgbModal, options: ConfirmOptions): Promise<unknown> {
    const modalRef = modalService.open(ConfirmModalComponent, {
      centered: true,
      modalDialogClass: 'modal-brand modal-brand-narrow',
    });
    const instance = modalRef.componentInstance as ConfirmModalComponent;
    instance.message = options.message;
    if (options.title) instance.title = options.title;
    if (options.confirmLabel) instance.confirmLabel = options.confirmLabel;
    return modalRef.result;
  }
}
