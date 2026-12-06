import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Idioma } from '../utils/idiomas';

const CHAVE = 'minhavida.idioma_docs';

interface Valor {
  idioma: Idioma;
  definirIdioma: (i: Idioma) => void;
}

const Contexto = createContext<Valor>({ idioma: 'pt', definirIdioma: () => {} });

/** Idioma dos documentos (currículo e carta), igual nas duas abas e lembrado no aparelho. */
export function ProvedorIdiomaDoc({ children }: { children: React.ReactNode }) {
  const [idioma, setIdioma] = useState<Idioma>('pt');
  // se a pessoa já escolheu um idioma, a leitura do que estava salvo não pode sobrescrever
  const escolheuAgora = useRef(false);

  useEffect(() => {
    let ativo = true;
    AsyncStorage.getItem(CHAVE)
      .then((v) => {
        if (ativo && !escolheuAgora.current && (v === 'en' || v === 'es' || v === 'pt')) setIdioma(v);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  const definirIdioma = useCallback((i: Idioma) => {
    escolheuAgora.current = true;
    setIdioma(i);
    AsyncStorage.setItem(CHAVE, i).catch(() => {});
  }, []);

  const valor = useMemo(() => ({ idioma, definirIdioma }), [idioma, definirIdioma]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useIdiomaDoc = () => useContext(Contexto);
