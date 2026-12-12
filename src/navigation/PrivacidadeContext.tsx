import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Centavos } from '../types';
import { formatBRL } from '../utils/money';

const CHAVE = 'minhavida.ocultar_valores';
export const VALOR_OCULTO = 'R$ ••••';

interface Valor {
  ocultar: boolean;
  alternar: () => void;
}

const Contexto = createContext<Valor>({ ocultar: false, alternar: () => {} });

/** "Olho" das telas financeiras: esconde os valores em R$ e lembra a escolha no aparelho. */
export function ProvedorPrivacidade({ children }: { children: React.ReactNode }) {
  const [ocultar, setOcultar] = useState(false);
  // se a pessoa ja mexeu no olho, a leitura do que estava salvo nao pode sobrescrever
  const mexeuAgora = useRef(false);

  useEffect(() => {
    let ativo = true;
    AsyncStorage.getItem(CHAVE)
      .then((v) => {
        if (ativo && !mexeuAgora.current && v === '1') setOcultar(true);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  const alternar = useCallback(() => {
    mexeuAgora.current = true;
    setOcultar((atual) => {
      const novo = !atual;
      AsyncStorage.setItem(CHAVE, novo ? '1' : '0').catch(() => {});
      return novo;
    });
  }, []);

  const valor = useMemo(() => ({ ocultar, alternar }), [ocultar, alternar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const usePrivacidade = () => useContext(Contexto);

/** Como `formatBRL`, mas devolve "R$ ••••" quando os valores estao ocultos. */
export function useBRL(): (c: Centavos) => string {
  const { ocultar } = usePrivacidade();
  return useCallback((c: Centavos) => (ocultar ? VALOR_OCULTO : formatBRL(c)), [ocultar]);
}
