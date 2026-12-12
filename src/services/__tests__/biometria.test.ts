jest.mock('expo-local-authentication', () => ({}));
jest.mock('expo-secure-store', () => ({}));

import { lerCredencialGuardada } from '../biometria';

describe('lerCredencialGuardada', () => {
  it('lê o formato novo (e-mail e senha)', () => {
    expect(lerCredencialGuardada(JSON.stringify({ email: 'a@b.com', senha: 'x' }))).toEqual({
      email: 'a@b.com',
      senha: 'x',
    });
  });
  it('sem nada guardado devolve null', () => expect(lerCredencialGuardada(null)).toBeNull());
  it('formato antigo (só a senha) sem e-mail conhecido devolve null', () => {
    expect(lerCredencialGuardada('so-a-senha')).toBeNull();
  });
});
