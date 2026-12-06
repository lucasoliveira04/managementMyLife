import React from 'react';
import { Pressable, Text } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { claro, escuro, ProvedorTema, useTema, type Cores } from '../theme';

// Luminancia e contraste conforme a WCAG 2.1.
function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

describe.each([
  ['claro', claro],
  ['escuro', escuro],
])('paleta %s', (_nome, c: Cores) => {
  it('o texto principal é bem legível sobre o fundo e os cartões (7:1)', () => {
    expect(contraste(c.texto, c.bg)).toBeGreaterThanOrEqual(7);
    expect(contraste(c.texto, c.card)).toBeGreaterThanOrEqual(7);
  });

  it('o texto secundário e os links são legíveis (4,5:1)', () => {
    expect(contraste(c.suave, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.suave, c.card)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.primaria, c.card)).toBeGreaterThanOrEqual(3.5);
  });

  it('valores positivos e negativos aparecem bem nos cartões (3:1)', () => {
    expect(contraste(c.ok, c.card)).toBeGreaterThanOrEqual(3);
    expect(contraste(c.ruim, c.card)).toBeGreaterThanOrEqual(3);
  });

  it('o texto branco dos botões é legível sobre a cor primária e a de perigo (3:1)', () => {
    expect(contraste('#FFFFFF', c.primaria)).toBeGreaterThanOrEqual(3);
    expect(contraste('#FFFFFF', c.ruim)).toBeGreaterThanOrEqual(3);
  });

  it('o texto dos selos e botões suaves é legível sobre o próprio fundo (3:1)', () => {
    expect(contraste(c.seloTexto, c.seloFundo)).toBeGreaterThanOrEqual(3);
    expect(contraste(c.primaria, c.destaqueFundo)).toBeGreaterThanOrEqual(3);
  });
});

it('as duas paletas definem exatamente as mesmas cores', () => {
  expect(Object.keys(escuro).sort()).toEqual(Object.keys(claro).sort());
});

function Sonda() {
  const { escuro: e, cores, definirEscuro } = useTema();
  return (
    <Pressable onPress={() => definirEscuro(!e)} accessibilityLabel="alternar">
      <Text testID="estado">{e ? 'escuro' : 'claro'}</Text>
      <Text testID="fundo">{cores.bg}</Text>
    </Pressable>
  );
}

describe('ProvedorTema', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('começa no tema claro quando nada foi salvo', async () => {
    render(
      <ProvedorTema>
        <Sonda />
      </ProvedorTema>,
    );
    expect(await screen.findByTestId('estado')).toHaveTextContent('claro');
    expect(screen.getByTestId('fundo')).toHaveTextContent(claro.bg);
  });

  it('restaura o tema escuro salvo', async () => {
    await AsyncStorage.setItem('minhavida.tema', 'escuro');
    render(
      <ProvedorTema>
        <Sonda />
      </ProvedorTema>,
    );
    await waitFor(() => expect(screen.getByTestId('estado')).toHaveTextContent('escuro'));
    expect(screen.getByTestId('fundo')).toHaveTextContent(escuro.bg);
  });

  it('alterna o tema e guarda a escolha no aparelho', async () => {
    render(
      <ProvedorTema>
        <Sonda />
      </ProvedorTema>,
    );
    await screen.findByTestId('estado');

    fireEvent.press(screen.getByLabelText('alternar'));
    await waitFor(() => expect(screen.getByTestId('estado')).toHaveTextContent('escuro'));
    expect(await AsyncStorage.getItem('minhavida.tema')).toBe('escuro');

    fireEvent.press(screen.getByLabelText('alternar'));
    await waitFor(() => expect(screen.getByTestId('estado')).toHaveTextContent('claro'));
    expect(await AsyncStorage.getItem('minhavida.tema')).toBe('claro');
  });
});
