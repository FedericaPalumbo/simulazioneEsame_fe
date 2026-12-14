import { FormControl } from '@angular/forms';
import { passwordValidator, urlValidator } from './validators';

describe('validators', () => {
  it('passwordValidator accetta una password forte', () => {
    expect(passwordValidator(new FormControl('Abcdef1!'))).toBeNull();
  });

  it('passwordValidator elenca cosa manca', () => {
    const result = passwordValidator(new FormControl('abc'));
    expect(result?.['password']).toContain('8 caratteri');
    expect(result?.['password']).toContain('una lettera maiuscola');
  });

  it('urlValidator accetta solo http/https', () => {
    expect(urlValidator(new FormControl('https://sito.it/foto.png'))).toBeNull();
    expect(urlValidator(new FormControl('ftp://sito.it'))).toEqual({ url: true });
    expect(urlValidator(new FormControl('non-un-url'))).toEqual({ url: true });
  });
});
