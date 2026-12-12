import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from '../LoginScreen';

const mockEntrar = jest.fn((..._a: unknown[]) => Promise.resolve());
const mockReset = jest.fn((..._a: unknown[]) => Promise.resolve());
jest.mock('firebase/auth', () => ({
  sendPasswordResetEmail: (...a: unknown[]) => mockReset(...a),
  signInWithEmailAndPassword: (...a: unknown[]) => mockEntrar(...a),
}));
jest.mock('../../config/firebase', () => ({ auth: { nome: 'auth' } }));
jest.mock('../../services/biometria', () => ({
  biometriaAtiva: jest.fn(() => Promise.resolve(false)),
  lerCredencialComBiometria: jest.fn(() => Promise.resolve(null)),
}));

beforeEach(async () => {
  mockEntrar.mockClear();
  mockReset.mockClear();
  await AsyncStorage.clear();
});

describe('LoginScreen', () => {
  it('só habilita o botão com e-mail e senha e entra com os dois', async () => {
    const aoLogar = jest.fn();
    render(<LoginScreen onLoginComSenha={aoLogar} />);
    fireEvent.changeText(screen.getByPlaceholderText('E-mail'), '  Ana@Exemplo.com ');
    fireEvent.press(screen.getByText('Entrar'));
    expect(mockEntrar).not.toHaveBeenCalled(); // falta a senha

    fireEvent.changeText(screen.getByPlaceholderText('Senha'), 'minha-senha');
    fireEvent.press(screen.getByText('Entrar'));
    await waitFor(() =>
      expect(mockEntrar).toHaveBeenCalledWith({ nome: 'auth' }, 'ana@exemplo.com', 'minha-senha'),
    );
    await waitFor(() => expect(aoLogar).toHaveBeenCalledWith({ email: 'ana@exemplo.com', senha: 'minha-senha' }));
    expect(await AsyncStorage.getItem('minhavida.ultimo_email')).toBe('ana@exemplo.com');
  });

  it('lembra o último e-mail usado', async () => {
    await AsyncStorage.setItem('minhavida.ultimo_email', 'ana@exemplo.com');
    render(<LoginScreen />);
    await waitFor(() => expect(screen.getByDisplayValue('ana@exemplo.com')).toBeTruthy());
  });

  it('mostra erro de credencial inválida', async () => {
    mockEntrar.mockRejectedValueOnce({ code: 'auth/invalid-credential' });
    render(<LoginScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('E-mail'), 'ana@exemplo.com');
    fireEvent.changeText(screen.getByPlaceholderText('Senha'), 'errada');
    fireEvent.press(screen.getByText('Entrar'));
    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeTruthy();
  });

  it('esqueci a senha: pede o e-mail e depois envia o link', async () => {
    render(<LoginScreen />);
    fireEvent.press(screen.getByText('Esqueci a senha'));
    expect(await screen.findByText(/Digite o seu e-mail acima/)).toBeTruthy();
    expect(mockReset).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByPlaceholderText('E-mail'), ' Ana@Exemplo.com ');
    fireEvent.press(screen.getByText('Esqueci a senha'));
    await waitFor(() => expect(mockReset).toHaveBeenCalledWith({ nome: 'auth' }, 'ana@exemplo.com'));
    expect(await screen.findByText(/Se esse e-mail tiver conta, enviamos um link/)).toBeTruthy();
  });

  it('esqueci a senha: e-mail inválido mostra erro', async () => {
    mockReset.mockRejectedValueOnce({ code: 'auth/invalid-email' });
    render(<LoginScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('E-mail'), 'ana');
    fireEvent.press(screen.getByText('Esqueci a senha'));
    expect(await screen.findByText('E-mail inválido.')).toBeTruthy();
  });
});
