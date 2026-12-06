import React from 'react';
import { Linking, Share } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ProvedorIdiomaDoc } from '../../navigation/IdiomaDocContext';
import PerfilScreen from '../PerfilScreen';
import ExperienciasScreen from '../ExperienciasScreen';
import FormacaoScreen from '../FormacaoScreen';
import CurriculoScreen from '../CurriculoScreen';
import CartaScreen from '../CartaScreen';

// Pessoa FICTICIA (o repositorio e publico).
const mockSalvarPerfil = jest.fn(() => Promise.resolve());
const mockAddExp = jest.fn(() => Promise.resolve());
const mockAddForm = jest.fn(() => Promise.resolve());
const mockSalvarCarta = jest.fn(() => Promise.resolve());
const mockBaixarPdf = jest.fn(() => Promise.resolve('celular'));
let mockCartaSalva: Record<string, string> = {};

jest.mock('../../services/firestore', () => ({
  ouvirPerfil: (cb: (p: object) => void) => {
    cb({
      nome: 'Ana Exemplo',
      titulo: 'Desenvolvedora Mobile',
      titulo_en: 'Mobile Developer',
      email: 'ana@exemplo.com',
      cidade: 'São Paulo, SP',
      linkedin: 'linkedin.com/in/ana-exemplo',
      habilidades: 'React Native, TypeScript',
    });
    return () => {};
  },
  ouvirExperiencias: (cb: (l: object[]) => void) => {
    cb([
      {
        id: 'e1', empresa: 'Empresa X', cargo: 'Dev Júnior', cargo_en: 'Junior Developer', tipo: 'CLT', local: 'Remoto',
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
  ouvirCarta: (cb: (c: object) => void) => {
    cb(mockCartaSalva);
    return () => {};
  },
  salvarPerfil: (...a: unknown[]) => (mockSalvarPerfil as (...x: unknown[]) => unknown)(...a),
  salvarCarta: (...a: unknown[]) => (mockSalvarCarta as (...x: unknown[]) => unknown)(...a),
  adicionarExperiencia: (...a: unknown[]) => (mockAddExp as (...x: unknown[]) => unknown)(...a),
  adicionarFormacao: (...a: unknown[]) => (mockAddForm as (...x: unknown[]) => unknown)(...a),
  atualizarExperiencia: jest.fn(() => Promise.resolve()),
  atualizarFormacao: jest.fn(() => Promise.resolve()),
  removerExperiencia: jest.fn(() => Promise.resolve()),
  removerFormacao: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../services/pdf', () => ({
  baixarPdf: (...a: unknown[]) => (mockBaixarPdf as (...x: unknown[]) => unknown)(...a),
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
      <ProvedorIdiomaDoc>{tela}</ProvedorIdiomaDoc>
    </SafeAreaProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  mockCartaSalva = {};
  await AsyncStorage.clear(); // o idioma escolhido fica salvo no aparelho; cada teste começa do zero
});

describe('PerfilScreen', () => {
  it('mostra os dados, os links e a força do perfil', async () => {
    abrir(<PerfilScreen />);
    expect(await screen.findByText('Ana Exemplo')).toBeTruthy();
    expect(screen.getByText('Desenvolvedora Mobile')).toBeTruthy();
    expect(screen.getByText('linkedin.com/in/ana-exemplo')).toBeTruthy();
    expect(screen.getByText('Força do perfil')).toBeTruthy();
    expect(screen.getByText('Resumo com pelo menos 150 caracteres')).toBeTruthy();
    expect(screen.getByText('Habilidades (2)')).toBeTruthy();
  });

  it('abre o LinkedIn com https://', async () => {
    const abrirUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    abrir(<PerfilScreen />);
    fireEvent.press(await screen.findByLabelText('Abrir LinkedIn'));
    expect(abrirUrl).toHaveBeenCalledWith('https://linkedin.com/in/ana-exemplo');
  });

  it('edita e salva o perfil', async () => {
    abrir(<PerfilScreen />);
    fireEvent.press(await screen.findByText('Editar perfil'));
    fireEvent.changeText(screen.getByPlaceholderText('Como aparece no currículo'), '  Ana Silva Exemplo ');
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() => expect(mockSalvarPerfil).toHaveBeenCalledTimes(1));
    expect(mockSalvarPerfil).toHaveBeenCalledWith(
      expect.objectContaining({ nome: 'Ana Silva Exemplo', email: 'ana@exemplo.com', titulo_en: 'Mobile Developer' }),
    );
  });

  it('guarda a tradução em inglês sem mexer nos dados em português', async () => {
    abrir(<PerfilScreen />);
    fireEvent.press(await screen.findByText('Editar perfil'));
    fireEvent.press(screen.getByText('EN-US'));
    // na visão em inglês os campos em português somem
    expect(screen.queryByPlaceholderText('Como aparece no currículo')).toBeNull();
    fireEvent.changeText(screen.getByDisplayValue('Mobile Developer'), 'Senior Mobile Developer');
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() => expect(mockSalvarPerfil).toHaveBeenCalledTimes(1));
    expect(mockSalvarPerfil).toHaveBeenCalledWith(
      expect.objectContaining({ nome: 'Ana Exemplo', titulo: 'Desenvolvedora Mobile', titulo_en: 'Senior Mobile Developer' }),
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

  it('não deixa salvar sem o cargo mesmo estando na visão em inglês', async () => {
    abrir(<ExperienciasScreen />);
    fireEvent.press(screen.getByText('+ Nova experiência'));
    fireEvent.press(screen.getByText('EN-US'));
    fireEvent.changeText(screen.getByPlaceholderText('Uma entrega por linha, em inglês'), 'Did things');
    fireEvent.press(screen.getByText('Salvar'));
    expect(await screen.findByText('Informe o cargo (na visão PT-BR).')).toBeTruthy();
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

  it('troca o idioma do documento e avisa o que falta traduzir', async () => {
    abrir(<CurriculoScreen />);
    fireEvent.press(screen.getByText('EN-US'));
    expect(await screen.findByText(/PROFESSIONAL EXPERIENCE/)).toBeTruthy();
    expect(screen.getByText(/Junior Developer — Empresa X/)).toBeTruthy();
    expect(screen.getByText(/Sem tradução para este idioma/)).toBeTruthy();
    // título já tem tradução; faltam as habilidades, as entregas da experiência e os dois cursos
    expect(screen.getByText(/habilidades, 1 experiência, 2 formações/)).toBeTruthy();

    fireEvent.press(screen.getByText('ES'));
    expect(await screen.findByText(/EXPERIENCIA PROFESIONAL/)).toBeTruthy();
  });

  it('baixa o PDF no idioma escolhido, com nome de arquivo seguro', async () => {
    abrir(<CurriculoScreen />);
    fireEvent.press(screen.getByText('EN-US'));
    fireEvent.press(await screen.findByText('Baixar currículo em PDF'));
    await waitFor(() => expect(mockBaixarPdf).toHaveBeenCalledTimes(1));
    const [html, nome] = mockBaixarPdf.mock.calls[0] as unknown as [string, string];
    expect(html).toContain('PROFESSIONAL EXPERIENCE');
    expect(html).toContain('lang="en-US"');
    expect(nome).toBe('Curriculo-Ana-Exemplo-EN');
  });

  it('avisa quando o PDF falha', async () => {
    mockBaixarPdf.mockRejectedValueOnce(new Error('falhou'));
    abrir(<CurriculoScreen />);
    fireEvent.press(screen.getByText('Baixar currículo em PDF'));
    expect(await screen.findByText(/Não foi possível gerar o PDF/)).toBeTruthy();
  });

  it('compartilha o texto do curriculo', async () => {
    const compartilhar = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    abrir(<CurriculoScreen />);
    fireEvent.press(screen.getByText('Compartilhar o texto'));
    await waitFor(() => expect(compartilhar).toHaveBeenCalledTimes(1));
    expect(compartilhar.mock.calls[0][0].message).toContain('ANA EXEMPLO');
  });
});

describe('CartaScreen', () => {
  it('mostra uma carta montada com os dados do perfil e pede empresa e vaga', () => {
    abrir(<CartaScreen />);
    expect(screen.getByText(/Preencha a empresa e a vaga/)).toBeTruthy();
    expect(screen.getByText(/\[vaga\] na \[empresa\]/)).toBeTruthy();
    expect(screen.getByText(/Ana Exemplo/)).toBeTruthy();
    expect(screen.getByText(/Modelo montado com os seus dados em PT-BR/)).toBeTruthy();
  });

  it('preenche a empresa, a vaga e o destinatário na carta', () => {
    abrir(<CartaScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Acme'), 'Acme');
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Desenvolvedor Back-End'), 'Dev Mobile');
    expect(screen.getByText(/Dev Mobile na Acme/)).toBeTruthy();
    expect(screen.getByText(/À equipe de recrutamento da Acme,/)).toBeTruthy();
    expect(screen.queryByText(/Preencha a empresa/)).toBeNull();

    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Maria Silva'), 'Maria Silva');
    expect(screen.getByText(/Prezado\(a\) Maria Silva,/)).toBeTruthy();
  });

  it('muda o idioma da carta', () => {
    abrir(<CartaScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Acme'), 'Acme');
    fireEvent.press(screen.getByText('EN-US'));
    expect(screen.getByText(/Dear Acme Hiring Team,/)).toBeTruthy();
    expect(screen.getByText(/Sincerely,/)).toBeTruthy();
  });

  it('usa o modelo salvo no idioma, quando existe', () => {
    mockCartaSalva = { texto_pt: 'Meu modelo para {{empresa}} e {{vaga}}.' };
    abrir(<CartaScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Acme'), 'Acme');
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Desenvolvedor Back-End'), 'Dev');
    expect(screen.getByText('Meu modelo para Acme e Dev.')).toBeTruthy();
    expect(screen.getByText(/Usando o seu modelo salvo em PT-BR/)).toBeTruthy();
  });

  it('baixa a carta em PDF no idioma escolhido', async () => {
    abrir(<CartaScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('Ex.: Acme'), 'Acme');
    fireEvent.press(screen.getByText('ES'));
    fireEvent.press(screen.getByText('Baixar carta em PDF'));
    await waitFor(() => expect(mockBaixarPdf).toHaveBeenCalledTimes(1));
    const [html, nome] = mockBaixarPdf.mock.calls[0] as unknown as [string, string];
    expect(html).toContain('lang="es-ES"');
    expect(html).toContain('Estimado equipo de selección de Acme:');
    expect(nome).toBe('Carta-Ana-Exemplo-ES');
  });

  it('salva o modelo editado no idioma atual', async () => {
    abrir(<CartaScreen />);
    fireEvent.press(screen.getByText('Editar o modelo'));
    fireEvent.changeText(screen.getByDisplayValue(/\{\{cidade\}\}, \{\{data\}\}/), '  Novo modelo {{empresa}}  ');
    fireEvent.press(screen.getByText('Salvar'));
    await waitFor(() => expect(mockSalvarCarta).toHaveBeenCalledTimes(1));
    expect(mockSalvarCarta).toHaveBeenCalledWith({ texto_pt: 'Novo modelo {{empresa}}' });
  });
});
