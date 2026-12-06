import React from 'react';
import { Linking, Share } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import PerfilScreen from '../PerfilScreen';
import ExperienciasScreen from '../ExperienciasScreen';
import FormacaoScreen from '../FormacaoScreen';
import CurriculoScreen from '../CurriculoScreen';

// Pessoa FICTICIA (o repositorio e publico).
const mockSalvarPerfil = jest.fn(() => Promise.resolve());
const mockAddExp = jest.fn(() => Promise.resolve());
const mockAddForm = jest.fn(() => Promise.resolve());

jest.mock('../../services/firestore', () => ({
  ouvirPerfil: (cb: (p: object) => void) => {
    cb({
      nome: 'Ana Exemplo',
      titulo: 'Desenvolvedora Mobile',
      email: 'ana@exemplo.com',
      linkedin: 'linkedin.com/in/ana-exemplo',
      habilidades: 'React Native, TypeScript',
    });
    return () => {};
  },
  ouvirExperiencias: (cb: (l: object[]) => void) => {
    cb([
      {
        id: 'e1', empresa: 'Empresa X', cargo: 'Dev Júnior', tipo: 'CLT', local: 'Remoto',
        inicio: '2023-03', fim: '2024-02', atual: false, descricao: 'Criei telas do app',
      },
    ]);
    return () => {};
  },
  ouvirFormacoes: (cb: (l: object[]) => void) => {
    cb([
      { id: 'f1', tipo: 'Graduação', titulo: 'Sistemas de Informação', instituicao: 'Universidade Y', inicio: '2021-02', fim: '2024-12', concluido: false, link: '' },
      { id: 'f2', tipo: 'Curso', titulo: 'React Native', instituicao: 'Plataforma W', inicio: null, fim: '2023-05', concluido: true, link: 'plataforma.com/cert/1' },
    ]);
    return () => {};
  },
  salvarPerfil: (...a: unknown[]) => (mockSalvarPerfil as (...x: unknown[]) => unknown)(...a),
  adicionarExperiencia: (...a: unknown[]) => (mockAddExp as (...x: unknown[]) => unknown)(...a),
  adicionarFormacao: (...a: unknown[]) => (mockAddForm as (...x: unknown[]) => unknown)(...a),
  atualizarExperiencia: jest.fn(() => Promise.resolve()),
  atualizarFormacao: jest.fn(() => Promise.resolve()),
  removerExperiencia: jest.fn(() => Promise.resolve()),
  removerFormacao: jest.fn(() => Promise.resolve()),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

function abrir(tela: React.ReactElement) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      {tela}
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('PerfilScreen', () => {
  it('mostra os dados, os links e a força do perfil', () => {
    abrir(<PerfilScreen />);
    expect(screen.getByText('Ana Exemplo')).toBeTruthy();
    expect(screen.getByText('Desenvolvedora Mobile')).toBeTruthy();
    expect(screen.getByText('linkedin.com/in/ana-exemplo')).toBeTruthy();
    expect(screen.getByText('Força do perfil')).toBeTruthy();
    expect(screen.getByText('Resumo com pelo menos 150 caracteres')).toBeTruthy();
    expect(screen.getByText('Habilidades (2)')).toBeTruthy();
  });

  it('abre o LinkedIn com https://', () => {
    const abrirUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    abrir(<PerfilScreen />);
    fireEvent.press(screen.getByLabelText('Abrir LinkedIn'));
    expect(abrirUrl).toHaveBeenCalledWith('https://linkedin.com/in/ana-exemplo');
  });

  it('edita e salva o perfil', async () => {
    abrir(<PerfilScreen />);
    fireEvent.press(screen.getByText('Editar perfil'));
    fireEvent.changeText(screen.getByPlaceholderText('Como aparece no currículo'), '  Ana Silva Exemplo ');
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() => expect(mockSalvarPerfil).toHaveBeenCalledTimes(1));
    expect(mockSalvarPerfil).toHaveBeenCalledWith(
      expect.objectContaining({ nome: 'Ana Silva Exemplo', email: 'ana@exemplo.com' }),
    );
  });
});

describe('ExperienciasScreen', () => {
  it('lista as experiencias com o periodo e as entregas', () => {
    abrir(<ExperienciasScreen />);
    expect(screen.getByText('Dev Júnior')).toBeTruthy();
    expect(screen.getByText('Empresa X · CLT')).toBeTruthy();
    expect(screen.getByText(/mar\/2023 – fev\/2024 · 1 ano/)).toBeTruthy();
    expect(screen.getByText('• Criei telas do app')).toBeTruthy();
  });

  it('cadastra o trabalho atual sem data de fim', async () => {
    abrir(<ExperienciasScreen />);
    fireEvent.press(screen.getByText('+ Nova experiência'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Desenvolvedor Mobile'), 'Dev Pleno');
    fireEvent.changeText(screen.getByPlaceholderText('Nome da empresa'), 'Empresa Z');
    fireEvent.changeText(screen.getAllByPlaceholderText('MM/AAAA')[0], '03/2024');
    fireEvent(screen.getByLabelText('Trabalho aqui atualmente'), 'valueChange', true);
    // o campo "Fim" some quando e o trabalho atual
    expect(screen.getAllByPlaceholderText('MM/AAAA')).toHaveLength(1);
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() => expect(mockAddExp).toHaveBeenCalledTimes(1));
    expect(mockAddExp).toHaveBeenCalledWith(
      expect.objectContaining({ cargo: 'Dev Pleno', empresa: 'Empresa Z', inicio: '2024-03', atual: true, fim: null }),
    );
  });

  it('exige o fim quando nao e o trabalho atual', async () => {
    abrir(<ExperienciasScreen />);
    fireEvent.press(screen.getByText('+ Nova experiência'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Desenvolvedor Mobile'), 'Dev');
    fireEvent.changeText(screen.getByPlaceholderText('Nome da empresa'), 'Empresa');
    fireEvent.changeText(screen.getAllByPlaceholderText('MM/AAAA')[0], '03/2024');
    fireEvent.press(screen.getByText('Salvar'));
    expect(await screen.findByText('Informe o fim ou marque "Trabalho aqui atualmente".')).toBeTruthy();
    expect(mockAddExp).not.toHaveBeenCalled();
  });

  it('recusa um mes fora do formato e um fim antes do inicio', async () => {
    abrir(<ExperienciasScreen />);
    fireEvent.press(screen.getByText('+ Nova experiência'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Desenvolvedor Mobile'), 'Dev');
    fireEvent.changeText(screen.getByPlaceholderText('Nome da empresa'), 'Empresa');
    fireEvent.changeText(screen.getAllByPlaceholderText('MM/AAAA')[0], 'março');
    fireEvent.press(screen.getByText('Salvar'));
    expect(await screen.findByText(/use o formato MM\/AAAA/)).toBeTruthy();

    fireEvent.changeText(screen.getAllByPlaceholderText('MM/AAAA')[0], '06/2024');
    fireEvent.changeText(screen.getAllByPlaceholderText('MM/AAAA')[1], '01/2024');
    fireEvent.press(screen.getByText('Salvar'));
    expect(await screen.findByText('O fim não pode ser antes do início.')).toBeTruthy();
    expect(mockAddExp).not.toHaveBeenCalled();
  });
});

describe('FormacaoScreen', () => {
  it('agrupa por formacao academica e cursos, com o status', () => {
    abrir(<FormacaoScreen />);
    expect(screen.getByText('Formação acadêmica (1)')).toBeTruthy();
    expect(screen.getByText('Cursos e certificações (1)')).toBeTruthy();
    expect(screen.getByText('Sistemas de Informação')).toBeTruthy();
    expect(screen.getByText(/Em andamento/)).toBeTruthy();
    expect(screen.getByText(/Concluído/)).toBeTruthy();
  });

  it('cadastra um curso concluido', async () => {
    abrir(<FormacaoScreen />);
    fireEvent.press(screen.getByText('+ Nova formação ou curso'));
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Curso de React Native'), 'Firebase na prática');
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Universidade, plataforma, escola'), 'Plataforma W');
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() => expect(mockAddForm).toHaveBeenCalledTimes(1));
    expect(mockAddForm).toHaveBeenCalledWith(
      expect.objectContaining({ tipo: 'Curso', titulo: 'Firebase na prática', instituicao: 'Plataforma W', concluido: true }),
    );
  });
});

describe('CurriculoScreen', () => {
  it('monta o texto com perfil, experiencias e formacao', () => {
    abrir(<CurriculoScreen />);
    expect(screen.getByText(/ANA EXEMPLO/)).toBeTruthy();
    expect(screen.getByText(/EXPERIÊNCIA PROFISSIONAL/)).toBeTruthy();
    expect(screen.getByText(/FORMAÇÃO ACADÊMICA/)).toBeTruthy();
    expect(screen.getByText(/HABILIDADES/)).toBeTruthy();
  });

  it('compartilha o texto do curriculo', async () => {
    const compartilhar = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    abrir(<CurriculoScreen />);
    fireEvent.press(screen.getByText('Compartilhar ou copiar o currículo'));
    await waitFor(() => expect(compartilhar).toHaveBeenCalledTimes(1));
    expect(compartilhar.mock.calls[0][0].message).toContain('ANA EXEMPLO');
  });
});
