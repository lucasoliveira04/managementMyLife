import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import ConvitesCard from '../ConvitesCard';

const mockCriar = jest.fn((..._a: unknown[]) => Promise.resolve('uid-novo'));
const mockAtualizar = jest.fn((..._a: unknown[]) => Promise.resolve());
const mockRedefinir = jest.fn((..._a: unknown[]) => Promise.resolve());

jest.mock('../../services/firestore', () => ({
  ouvirConvidados: (cb: (x: unknown[]) => void) => {
    cb([
      { id: 'u1', nome: 'Maria Silva', email: 'maria@exemplo.com', ativo: true, criadoEm: '2026-12-01T10:00:00.000Z' },
      { id: 'u2', nome: 'João Souza', email: 'joao@exemplo.com', ativo: false, criadoEm: '2026-12-02T10:00:00.000Z' },
    ]);
    return () => {};
  },
  atualizarConvidado: (...a: unknown[]) => mockAtualizar(...a),
}));
jest.mock('../../services/convites', () => ({
  criarConvidado: (...a: unknown[]) => mockCriar(...a),
  enviarRedefinicao: (...a: unknown[]) => mockRedefinir(...a),
}));
jest.mock('../../services/compartilhar', () => ({ copiarOuCompartilhar: jest.fn(() => Promise.resolve('copiado')) }));

beforeEach(() => jest.clearAllMocks());

describe('ConvitesCard', () => {
  it('lista os convidados com o estado do acesso', () => {
    render(<ConvitesCard />);
    expect(screen.getByText('Maria Silva')).toBeTruthy();
    expect(screen.getByText('Acesso liberado')).toBeTruthy();
    expect(screen.getByText('Acesso bloqueado')).toBeTruthy();
  });

  it('bloqueia, reativa e manda o link de senha', async () => {
    render(<ConvitesCard />);
    fireEvent.press(screen.getByLabelText('Bloquear Maria Silva'));
    await waitFor(() => expect(mockAtualizar).toHaveBeenCalledWith('u1', { ativo: false }));
    fireEvent.press(screen.getByLabelText('Reativar João Souza'));
    await waitFor(() => expect(mockAtualizar).toHaveBeenCalledWith('u2', { ativo: true }));
    fireEvent.press(screen.getByLabelText('Enviar link de senha para Maria Silva'));
    await waitFor(() => expect(mockRedefinir).toHaveBeenCalledWith('maria@exemplo.com'));
    expect(await screen.findByText('Link de nova senha enviado para maria@exemplo.com.')).toBeTruthy();
  });

  it('cria a conta com senha gerada e mostra o convite', async () => {
    render(<ConvitesCard />);
    fireEvent.press(screen.getByText('+ Convidar pessoa'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Maria Silva'), 'Ana Costa');
    fireEvent.changeText(screen.getByPlaceholderText('maria@exemplo.com'), 'Ana@Exemplo.com');
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() => expect(mockCriar).toHaveBeenCalledTimes(1));
    const [nome, email, senha] = mockCriar.mock.calls[0] as string[];
    expect(nome).toBe('Ana Costa');
    expect(email).toBe('Ana@Exemplo.com');
    expect(senha).toHaveLength(12);
    expect(await screen.findByText('Conta criada')).toBeTruthy();
    expect(screen.getByText('E-mail: ana@exemplo.com')).toBeTruthy();
    expect(screen.getByText(`Senha: ${senha}`)).toBeTruthy();
  });

  it('mostra o erro quando o e-mail já tem conta', async () => {
    mockCriar.mockRejectedValueOnce({ code: 'auth/email-already-in-use' });
    render(<ConvitesCard />);
    fireEvent.press(screen.getByText('+ Convidar pessoa'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Maria Silva'), 'Ana Costa');
    fireEvent.changeText(screen.getByPlaceholderText('maria@exemplo.com'), 'ana@exemplo.com');
    fireEvent.press(screen.getByText('Salvar'));
    expect(await screen.findByText(/Esse e-mail já tem conta/)).toBeTruthy();
  });
});
