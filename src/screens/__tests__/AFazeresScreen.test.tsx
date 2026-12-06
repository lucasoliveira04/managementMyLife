import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AFazeresScreen from '../AFazeresScreen';

const mockAtualizar = jest.fn(() => Promise.resolve());
const mockAdicionar = jest.fn(() => Promise.resolve());

jest.mock('../../services/firestore', () => ({
  // Duas tarefas de hoje, filtradas pela faixa que a tela pediu (como o banco faria).
  ouvirTarefas: (ini: string, fim: string, cb: (t: unknown[]) => void) => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const hoje = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const todas = [
      { id: '1', titulo: 'Pagar cartão', data: hoje, feita: false, criadoEm: '2026-01-01T10:00:00.000Z' },
      { id: '2', titulo: 'Ligar para o banco', data: hoje, feita: true, criadoEm: '2026-01-01T11:00:00.000Z' },
    ];
    cb(todas.filter((t) => t.data >= ini && t.data <= fim));
    return () => {};
  },
  atualizarTarefa: (...args: unknown[]) => (mockAtualizar as (...a: unknown[]) => unknown)(...args),
  adicionarTarefa: (...args: unknown[]) => (mockAdicionar as (...a: unknown[]) => unknown)(...args),
  removerTarefa: jest.fn(() => Promise.resolve()),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

function abrir() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <AFazeresScreen />
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  mockAtualizar.mockClear();
  mockAdicionar.mockClear();
});

describe('AFazeresScreen', () => {
  it('abre no dia de hoje com as tarefas e o resumo', () => {
    abrir();
    expect(screen.getByText('Pagar cartão')).toBeTruthy();
    expect(screen.getByText('Ligar para o banco')).toBeTruthy();
    expect(screen.getByText('1 de 2 feitas')).toBeTruthy();
    expect(screen.getByText(/^Hoje · /)).toBeTruthy();
  });

  it('marca e desmarca uma tarefa', () => {
    abrir();
    fireEvent.press(screen.getByLabelText('Marcar Pagar cartão'));
    expect(mockAtualizar).toHaveBeenCalledWith('1', { feita: true });
    fireEvent.press(screen.getByLabelText('Desmarcar Ligar para o banco'));
    expect(mockAtualizar).toHaveBeenCalledWith('2', { feita: false });
  });

  it('a semana mostra os 7 dias, cada um com o seu botão de adicionar', () => {
    abrir();
    fireEvent.press(screen.getByText('Semana'));
    expect(screen.getAllByLabelText(/^Adicionar tarefa em /)).toHaveLength(7);
    expect(screen.getByText('Pagar cartão')).toBeTruthy();
  });

  it('o mês mostra o calendário e as tarefas do dia selecionado', () => {
    abrir();
    fireEvent.press(screen.getByText('Mês'));
    expect(screen.getByText('Dom')).toBeTruthy();
    expect(screen.getByText('Sáb')).toBeTruthy();
    expect(screen.getByText('Pagar cartão')).toBeTruthy();
  });

  it('criar uma tarefa grava com o dia mostrado e sem estar feita', async () => {
    abrir();
    fireEvent.press(screen.getByText('+ Nova tarefa'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Pagar o cartão'), '  Comprar pão  ');
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() => expect(mockAdicionar).toHaveBeenCalledTimes(1));
    expect(mockAdicionar).toHaveBeenCalledWith(
      expect.objectContaining({ titulo: 'Comprar pão', feita: false, data: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) }),
    );
  });

  it('não salva uma tarefa sem texto', async () => {
    abrir();
    fireEvent.press(screen.getByText('+ Nova tarefa'));
    fireEvent.press(screen.getByText('Salvar'));
    expect(await screen.findByText('Escreva o que você precisa fazer.')).toBeTruthy();
    expect(mockAdicionar).not.toHaveBeenCalled();
  });
});
