import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import CarteiraScreen from '../CarteiraScreen';
import { mesAtual } from '../../utils/mes';

const mockAdicionarCartao = jest.fn((..._a: unknown[]) => Promise.resolve());
const mockAdicionarPix = jest.fn((..._a: unknown[]) => Promise.resolve());

jest.mock('../../services/firestore', () => {
  const { mesAtual: atual } = require('../../utils/mes');
  return {
    ouvirCartoes: (cb: (x: unknown[]) => void) => {
      cb([{ id: 'k1', nome: 'Cartão Azul', limite: 200000, diaFechamento: 10, diaVencimento: 17 }]);
      return () => {};
    },
    ouvirCompras: (cb: (x: unknown[]) => void) => {
      cb([
        {
          id: 'c1',
          descricao: 'Notebook',
          valorTotal: 100000,
          parcelas: 2,
          mesesParcelas: [atual(), atual()],
          fonteId: 'f1',
          cartaoId: 'k1',
          criadoEm: '2026-01-01T10:00:00.000Z',
        },
      ]);
      return () => {};
    },
    ouvirChavesPix: (cb: (x: unknown[]) => void) => {
      cb([{ id: 'p1', apelido: 'Meu CPF', tipo: 'CPF', chave: '12345678909', banco: 'Banco X' }]);
      return () => {};
    },
    adicionarCartao: (...a: unknown[]) => mockAdicionarCartao(...a),
    atualizarCartao: jest.fn(() => Promise.resolve()),
    removerCartao: jest.fn(() => Promise.resolve()),
    adicionarChavePix: (...a: unknown[]) => mockAdicionarPix(...a),
    atualizarChavePix: jest.fn(() => Promise.resolve()),
    removerChavePix: jest.fn(() => Promise.resolve()),
  };
});
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

function abrir() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <CarteiraScreen />
    </SafeAreaProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

describe('CarteiraScreen', () => {
  it('mostra os cartões com a fatura do mês e o limite disponível', () => {
    abrir();
    expect(screen.getByText('Cartão Azul')).toBeTruthy();
    expect(screen.getByText(/Fecha dia 10 · vence dia 17/)).toBeTruthy();
    expect(screen.getByText('Limite disponível')).toBeTruthy();
    expect(screen.getByText(/1 compra parcelada em aberto/)).toBeTruthy();
    expect(mesAtual()).toBeTruthy();
  });

  it('cadastra um cartão novo', async () => {
    abrir();
    fireEvent.press(screen.getByText('+ Novo cartão'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Nubank'), 'Roxinho');
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: 10'), '5');
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() =>
      expect(mockAdicionarCartao).toHaveBeenCalledWith({
        nome: 'Roxinho',
        limite: 0,
        diaFechamento: 5,
        diaVencimento: undefined,
      }),
    );
  });

  it('lista as chaves Pix formatadas', () => {
    abrir();
    fireEvent.press(screen.getByText('Chaves Pix'));
    expect(screen.getByText('Meu CPF')).toBeTruthy();
    expect(screen.getByText('123.456.789-09')).toBeTruthy();
    expect(screen.getByText('CPF')).toBeTruthy();
    expect(screen.getByText('Banco X')).toBeTruthy();
  });

  it('valida e salva uma chave Pix nova', async () => {
    abrir();
    fireEvent.press(screen.getByText('Chaves Pix'));
    fireEvent.press(screen.getByText('+ Nova chave Pix'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Meu CPF'), 'Pessoal');
    fireEvent.press(screen.getByText('E-mail'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: 123.456.789-09'), 'invalido');
    fireEvent.press(screen.getByText('Salvar'));
    expect(await screen.findByText('Informe um e-mail válido.')).toBeTruthy();
    expect(mockAdicionarPix).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByPlaceholderText('Ex.: 123.456.789-09'), 'Ana@Exemplo.com');
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() =>
      expect(mockAdicionarPix).toHaveBeenCalledWith({
        apelido: 'Pessoal',
        tipo: 'E-mail',
        chave: 'ana@exemplo.com',
        banco: undefined,
      }),
    );
  });
});
