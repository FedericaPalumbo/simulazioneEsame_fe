import { Component, computed, input, output } from '@angular/core';

// quanti numeri di pagina mostrare al massimo (la pagina attuale sta al centro)
const WINDOW_SIZE = 5;

/* PaginationComponent mostra le frecce e i numeri delle pagine. Non sa nulla delle classi:
riceve la pagina attuale e il numero di pagine, e quando si clicca emette onPageChange con la nuova pagina.
Fino a 3 pagine: < 1 2 3 >. Con più di 3 pagine: << < ... 4 5 6 7 8 ... > >> */
@Component({
  selector: 'app-pagination',
  imports: [],
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.css',
})
export class PaginationComponent {
  page = input.required<number>();
  totalPages = input.required<number>();

  onPageChange = output<number>();

  // le frecce << e >> (prima/ultima pagina) compaiono solo con più di 3 pagine
  showBoundary = computed(() => this.totalPages() > 3);

  // numeri mostrati: tutti se sono pochi, altrimenti la finestra di 5 attorno alla pagina attuale
  pages = computed(() => {
    const total = this.totalPages();
    const size = Math.min(WINDOW_SIZE, total);
    const start = Math.min(Math.max(this.page() - Math.floor(size / 2), 1), total - size + 1);
    return Array.from({ length: size }, (_, i) => start + i);
  });

  // i puntini compaiono se prima/dopo la finestra ci sono altre pagine
  hasPrevious = computed(() => this.pages()[0] > 1);
  hasNext = computed(() => this.pages()[this.pages().length - 1] < this.totalPages());

  goTo(page: number) {
    this.onPageChange.emit(page);
  }
}
