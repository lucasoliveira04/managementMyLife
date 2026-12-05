import { createContext } from 'react';

/**
 * Quando existe, a tela está dentro de uma área (Financeiro, Carreira, Configurações)
 * e deve mostrar o link "‹ Início" que volta para a tela inicial.
 */
export const VoltarContext = createContext<(() => void) | null>(null);
