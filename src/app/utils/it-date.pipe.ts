import { Pipe, PipeTransform } from '@angular/core';

// {{ assegnazione.dataScadenza | itDate }} -> 31/03/2027 (— se manca la data)
@Pipe({ name: 'itDate' })
export class ItDatePipe implements PipeTransform {
  transform(value?: string | null): string {
    if (!value) return '—';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
}
