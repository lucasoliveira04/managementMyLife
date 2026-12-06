import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Paleta clara (padrão). */
export const claro = {
  bg: '#F4F6FA',
  card: '#FFFFFF',
  texto: '#1B2430',
  suave: '#5E6A7C',
  primaria: '#2F6FED',
  ok: '#1F9D63',
  ruim: '#D64545',
  borda: '#E2E7EF',
  // fundos suaves de botões, chips e selos
  destaqueFundo: '#E8EFFD',
  seloFundo: '#EFE8FC',
  seloTexto: '#7A4FE0',
  carreira: '#7A4FE0',
  primariaDesativada: '#A9BFEF',
  placeholder: '#8A94A6',
};

export type Cores = typeof claro;

/** Paleta escura. */
export const escuro: Cores = {
  bg: '#0E1218',
  card: '#161C25',
  texto: '#E8EDF4',
  suave: '#98A4B5',
  primaria: '#4F83F0',
  ok: '#3DBE85',
  ruim: '#EF6B6B',
  borda: '#263041',
  destaqueFundo: '#1D2A44',
  seloFundo: '#2B2342',
  seloTexto: '#B49AF5',
  carreira: '#8B5CF6',
  primariaDesativada: '#2A3B63',
  placeholder: '#6F7B8E',
};

const CHAVE = 'minhavida.tema';

interface ValorTema {
  cores: Cores;
  escuro: boolean;
  definirEscuro: (v: boolean) => void;
}

// Sem provedor (ex.: testes), vale o tema claro.
const TemaContext = createContext<ValorTema>({
  cores: claro,
  escuro: false,
  definirEscuro: () => {},
});

/** Guarda a escolha de tema no aparelho e a entrega a todo o app. */
export function ProvedorTema({ children }: { children: React.ReactNode }) {
  const [modoEscuro, setModoEscuro] = useState(false);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    let ativo = true;
    AsyncStorage.getItem(CHAVE)
      .then((v) => {
        if (ativo && v === 'escuro') setModoEscuro(true);
      })
      .catch(() => {})
      .finally(() => ativo && setCarregado(true));
    return () => {
      ativo = false;
    };
  }, []);

  const definirEscuro = useCallback((v: boolean) => {
    setModoEscuro(v);
    AsyncStorage.setItem(CHAVE, v ? 'escuro' : 'claro').catch(() => {});
  }, []);

  const valor = useMemo<ValorTema>(
    () => ({ cores: modoEscuro ? escuro : claro, escuro: modoEscuro, definirEscuro }),
    [modoEscuro, definirEscuro],
  );

  // Espera ler a escolha salva (milissegundos) para não piscar o tema errado.
  if (!carregado) return null;
  return <TemaContext.Provider value={valor}>{children}</TemaContext.Provider>;
}

export const useTema = () => useContext(TemaContext);
export const useCores = () => useContext(TemaContext).cores;

/**
 * Cria os estilos a partir da paleta atual: `const useEstilos = criarEstilos((cores) => StyleSheet.create({...}))`
 * e, no componente, `const s = useEstilos()`. Recalcula só quando o tema muda.
 */
export function criarEstilos<T>(fabrica: (cores: Cores) => T): () => T {
  return function useEstilos() {
    const cores = useCores();
    return useMemo(() => fabrica(cores), [cores]);
  };
}
