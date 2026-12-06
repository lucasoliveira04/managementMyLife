import type { Tarefa } from '../types';

/** Pendentes primeiro; dentro de cada grupo, na ordem em que foram criadas. */
export function ordenarTarefas(tarefas: Tarefa[]): Tarefa[] {
  return [...tarefas].sort((a, b) => {
    if (a.feita !== b.feita) return a.feita ? 1 : -1;
    return (a.criadoEm ?? '').localeCompare(b.criadoEm ?? '');
  });
}

export function tarefasDoDia(tarefas: Tarefa[], data: string): Tarefa[] {
  return ordenarTarefas(tarefas.filter((t) => t.data === data));
}

export interface ContagemDia {
  total: number;
  pendentes: number;
}

/** Por dia: quantas tarefas existem e quantas ainda faltam (para os pontinhos do calendario). */
export function contagemPorDia(tarefas: Tarefa[]): Record<string, ContagemDia> {
  const r: Record<string, ContagemDia> = {};
  for (const t of tarefas) {
    const c = (r[t.data] ??= { total: 0, pendentes: 0 });
    c.total += 1;
    if (!t.feita) c.pendentes += 1;
  }
  return r;
}
