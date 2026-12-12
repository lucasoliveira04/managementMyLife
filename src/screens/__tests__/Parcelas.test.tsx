import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ParcelasScreen from '../ParcelasScreen';
import { mesAtual, deslocarMes } from '../../utils/mes';

const mockAtualizarCompra = jest.fn((..._a: unknown[]) => Promise.resolve());
const mockAdicionarCompra = jest.fn((..._a: unknown[]) => Promise.resolve());

jest.mock('../../services/firestore', () => {
  const { mesAtual: atual, deslocarMes: desloca } = require('../../utils/mes');
  const hoje = atual();
  return {
    ouvirFontes: (cb: (x: unknown[]) => void) => {
      cb([{ id: 'f1', nome: 'Salário', tipo: 'Renda', valorPadrao: 500000 }]);
      return () => {};
    },
    ouvirCartoes: (cb: (x: unknown[]) => void) => {
      cb([{ id: 'k1', nome: 'Cartão Azul', limite: 200000, diaFechamento: 10, diaVencimento: 17 }]);
      return () => {};
    },
    ouvirCompras: (cb: (x: unknown[]) => void) => {
      cb([
        {
          id: 'c1',
          descricao: 'Notebook',
          valorTotal: 120000,
          parcelas: 4,
          mesesParcelas: [desloca(hoje, -1), hoje, desloca(hoje, 1), desloca(hoje, 2)],
          fonteId: 'f1',
          cartaoId: 'k1',
          criadoEm: '2026-01-01T10:00:00.000Z',
        },
      ]);
      return () => {};
    },
    atualizarCompra: (...a: unknown[]) => mockAtualizarCompra(...a),
    adicionarCompra: (...a: unknown[]) => mockAdicionarCompra(...a),
    removerCompra: jest.fn(() => Promise.resolve()),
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
      <ParcelasScreen />
    </SafeAreaProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

describe('ParcelasScreen', () => {
  it('lista a compra com cartão, parcelas pagas e o que falta', () => {
    abrir();
    expect(screen.getByText('Notebook')).toBeTruthy();
    expect(screen.getByText(/Cartão Azul · 4x de/)).toBeTruthy();
    expect(screen.getByText(/1 de 4 pagas/)).toBeTruthy();
  });

  it('adia a parcela e as seguintes em 1 mês', async () => {
    abrir();
    fireEvent.press(screen.getByLabelText('Abrir parcelas de Notebook'));
    // a 1a parcela (mes passado) ja foi paga: sem botao de adiar
    expect(screen.queryByLabelText('Adiar parcela 1 de Notebook')).toBeNull();
    fireEvent.press(screen.getByLabelText('Adiar parcela 2 de Notebook'));
    fireEvent.press(screen.getByText('Salvar'));
    const hoje = mesAtual();
    await waitFor(() =>
      expect(mockAtualizarCompra).toHaveBeenCalledWith('c1', {
        mesesParcelas: [deslocarMes(hoje, -1), deslocarMes(hoje, 1), deslocarMes(hoje, 2), deslocarMes(hoje, 3)],
      }),
    );
  });

  it('cria uma compra parcelada ligada ao cartão', async () => {
    abrir();
    fireEvent.press(screen.getByText('+ Nova compra parcelada'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Internet'), 'Geladeira');
    fireEvent.changeText(screen.getByPlaceholderText('0,00'), '1.200,00');
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: 6'), '6');
    expect(screen.getByText('6x de R$ 200,00', { exact: false })).toBeTruthy();
    fireEvent.press(screen.getByText('Cartão Azul'));
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() => expect(mockAdicionarCompra).toHaveBeenCalledTimes(1));
    const c = mockAdicionarCompra.mock.calls[0][0] as { valorTotal: number; parcelas: number; cartaoId: string; mesesParcelas: string[] };
    expect(c).toMatchObject({ valorTotal: 120000, parcelas: 6, cartaoId: 'k1' });
    expect(c.mesesParcelas).toHaveLength(6);
  });
});
