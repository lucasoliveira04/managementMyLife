import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppNavigator from '../AppNavigator';

// O banco e as atualizacoes OTA ficam fora do teste: so a navegacao importa aqui.
jest.mock('../../services/firestore', () => {
  const ouvir = (cb: (x: unknown[]) => void) => {
    cb([]);
    return () => {};
  };
  return {
    ouvirFontes: ouvir,
    ouvirTodosLancamentos: ouvir,
    ouvirReservaManual: ouvir,
    ouvirCompras: ouvir,
    ouvirCartoes: ouvir,
    ouvirChavesPix: ouvir,
    ouvirConvidados: ouvir,
    ouvirEssenciais: ouvir,
    ouvirLancamentos: (_mes: string, cb: (x: unknown[]) => void) => ouvir(cb),
    ouvirReceitasMes: (_mes: string, cb: (x: object) => void) => {
      cb({});
      return () => {};
    },
    ouvirConfig: (cb: (c: { metaReservaMeses: number }) => void) => {
      cb({ metaReservaMeses: 6 });
      return () => {};
    },
    ouvirTarefas: (_ini: string, _fim: string, cb: (x: unknown[]) => void) => ouvir(cb),
    atualizarTarefa: jest.fn(),
    adicionarTarefa: jest.fn(),
    removerTarefa: jest.fn(),
    ouvirPerfil: (cb: (p: object) => void) => {
      cb({});
      return () => {};
    },
    ouvirExperiencias: ouvir,
    ouvirFormacoes: ouvir,
    ouvirCarta: (cb: (c: object) => void) => {
      cb({});
      return () => {};
    },
    salvarPerfil: jest.fn(),
    testarConexao: jest.fn(),
  };
});
jest.mock('../../services/convites', () => ({ criarConvidado: jest.fn(), enviarRedefinicao: jest.fn() }));
jest.mock('../../services/pdf', () => ({ baixarPdf: jest.fn() }));
jest.mock('expo-updates', () => ({ isEnabled: false, updateId: null, channel: null }));
// Os icones dependem de fontes nativas; aqui basta um componente vazio.
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

function abrir() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <AppNavigator digitalAtiva={false} onDesativarDigital={() => {}} onSair={() => {}} />
    </SafeAreaProvider>,
  );
}

describe('AppNavigator', () => {
  beforeEach(() => AsyncStorage.clear());

  it('abre na tela inicial com as opções Financeiro e Carreira', () => {
    abrir();
    expect(screen.getByText('O que você quer acompanhar?')).toBeTruthy();
    expect(screen.getByLabelText('Financeiro')).toBeTruthy();
    expect(screen.getByLabelText('A fazeres')).toBeTruthy();
    expect(screen.getByLabelText('Carreira')).toBeTruthy();
    expect(screen.getByLabelText('Configurações')).toBeTruthy();
    // a navbar do financeiro nao aparece na tela inicial
    expect(screen.queryByLabelText('Lançamentos')).toBeNull();
  });

  it('Financeiro abre o resumo com a navbar e permite trocar de aba', () => {
    abrir();
    fireEvent.press(screen.getByLabelText('Financeiro'));
    expect(screen.getByText('Visão geral das suas finanças')).toBeTruthy();
    expect(screen.queryByText('O que você quer acompanhar?')).toBeNull();

    fireEvent.press(screen.getByLabelText('Mês'));
    expect(screen.getByText('Gestão do mês')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Lançamentos'));
    expect(screen.getByText('Receitas e fontes de renda')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Reserva'));
    expect(screen.getByText('Meta, aportes e cobertura')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Config'));
    expect(screen.getByText('Segurança')).toBeTruthy();
  });

  it('o olho oculta e mostra os valores em R$ nas telas financeiras', async () => {
    abrir();
    fireEvent.press(screen.getByLabelText('Financeiro'));
    fireEvent.press(screen.getByLabelText('Reserva'));
    expect(screen.getAllByText(/R\$\s0,00/).length).toBeGreaterThan(0);
    expect(screen.queryByText('R$ ••••')).toBeNull();

    fireEvent.press(screen.getByLabelText('Ocultar valores'));
    expect(screen.getAllByText('R$ ••••').length).toBeGreaterThan(0);
    expect(screen.queryByText(/R\$\s0,00/)).toBeNull();
    expect(await AsyncStorage.getItem('minhavida.ocultar_valores')).toBe('1');

    fireEvent.press(screen.getByLabelText('Mostrar valores'));
    expect(screen.getAllByText(/R\$\s0,00/).length).toBeGreaterThan(0);
  });

  it('a área de convidados só aparece para o dono do app', () => {
    const { unmount } = abrir();
    fireEvent.press(screen.getByLabelText('Configurações'));
    expect(screen.getByText('Segurança')).toBeTruthy();
    expect(screen.queryByText('Convidados')).toBeNull();
    unmount();

    render(
      <SafeAreaProvider
        initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}
      >
        <AppNavigator digitalAtiva={false} onDesativarDigital={() => {}} onSair={() => {}} admin />
      </SafeAreaProvider>,
    );
    fireEvent.press(screen.getByLabelText('Configurações'));
    expect(screen.getByText('Convidados')).toBeTruthy();
    expect(screen.getByText('+ Convidar pessoa')).toBeTruthy();
  });

  it('volta do Financeiro para a tela inicial', () => {
    abrir();
    fireEvent.press(screen.getByLabelText('Financeiro'));
    fireEvent.press(screen.getByLabelText('Voltar para o início'));
    expect(screen.getByText('O que você quer acompanhar?')).toBeTruthy();
    expect(screen.queryByLabelText('Lançamentos')).toBeNull();
  });

  it('Carreira abre o perfil com as abas e volta', () => {
    abrir();
    fireEvent.press(screen.getByLabelText('Carreira'));
    expect(screen.getByText('Seus dados para o currículo e o LinkedIn')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Experiências'));
    expect(screen.getByText('Seus trabalhos, do mais recente ao mais antigo')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Formação'));
    expect(screen.getByText('Graduação, cursos, certificações e idiomas')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Currículo'));
    expect(screen.getByText('Tudo organizado, pronto para baixar ou compartilhar')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Carta'));
    expect(screen.getByText('Carta de apresentação pronta para a vaga')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Voltar para o início'));
    expect(screen.getByText('O que você quer acompanhar?')).toBeTruthy();
  });

  it('A fazeres abre o calendário e volta', () => {
    abrir();
    fireEvent.press(screen.getByLabelText('A fazeres'));
    expect(screen.getByText('Suas tarefas por dia, semana e mês')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Voltar para o início'));
    expect(screen.getByText('O que você quer acompanhar?')).toBeTruthy();
  });

  it('a engrenagem da tela inicial abre as configurações e volta', () => {
    abrir();
    fireEvent.press(screen.getByLabelText('Configurações'));
    expect(screen.getByText('Segurança')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Voltar para o início'));
    expect(screen.getByText('O que você quer acompanhar?')).toBeTruthy();
  });

  it('entrar de novo no Financeiro volta para o Resumo', () => {
    abrir();
    fireEvent.press(screen.getByLabelText('Financeiro'));
    fireEvent.press(screen.getByLabelText('Reserva'));
    fireEvent.press(screen.getByLabelText('Voltar para o início'));
    fireEvent.press(screen.getByLabelText('Financeiro'));
    expect(screen.getByText('Visão geral das suas finanças')).toBeTruthy();
  });
});
