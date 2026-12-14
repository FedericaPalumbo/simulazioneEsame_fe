// Messaggio di errore da mostrare all'utente a partire da una risposta HTTP in errore.
// Il backend risponde { error, message }: se manca (server spento, status 0) uso un testo generico.
export function errorMessage(
  response: { error?: { message?: string } } | null | undefined,
  fallback = 'Si è verificato un errore, riprova più tardi',
): string {
  return response?.error?.message ?? fallback;
}
