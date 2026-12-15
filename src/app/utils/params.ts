// Toglie dai filtri i valori vuoti, così non finiscono nella query string (?categoria=&attivo=).
export function toParams(filters: object): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== null && value !== undefined && value !== '') {
      params[key] = String(value);
    }
  }
  return params;
}
