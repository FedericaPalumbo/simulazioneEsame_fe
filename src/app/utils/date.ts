const pad = (n: number) => String(n).padStart(2, '0');

const MONTHS = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

// Da data ISO (o Date) a 'yyyy-MM-dd', il formato di <input type="date">. Stringa vuota se non valida.
export function toDateInput(value?: string | Date | null): string {
  if (!value) return '';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function today(): string {
  return toDateInput(new Date());
}

// '2026-05' -> 'Maggio 2026'
export function monthLabel(mese: string): string {
  const [year, month] = mese.split('-');
  const name = MONTHS[Number(month) - 1];
  return name ? `${name} ${year}` : mese;
}
