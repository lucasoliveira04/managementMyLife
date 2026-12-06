import { contagemPorDia, ordenarTarefas, tarefasDoDia } from '../tarefas';
import type { Tarefa } from '../../types';

const t = (id: string, data: string, feita = false, criadoEm = `2026-12-01T10:0${id}:00.000Z`): Tarefa => ({
  id,
  titulo: `tarefa ${id}`,
  data,
  feita,
  criadoEm,
});

describe('tarefas', () => {
  const lista = [t('1', '2026-12-05', true), t('2', '2026-12-05'), t('3', '2026-12-06'), t('4', '2026-12-05')];

  it('ordena as pendentes antes das feitas, pela ordem de criacao', () => {
    expect(ordenarTarefas(lista.filter((x) => x.data === '2026-12-05')).map((x) => x.id)).toEqual(['2', '4', '1']);
  });

  it('filtra as tarefas de um dia', () => {
    expect(tarefasDoDia(lista, '2026-12-05').map((x) => x.id)).toEqual(['2', '4', '1']);
    expect(tarefasDoDia(lista, '2026-12-07')).toEqual([]);
  });

  it('conta total e pendentes por dia', () => {
    expect(contagemPorDia(lista)).toEqual({
      '2026-12-05': { total: 3, pendentes: 2 },
      '2026-12-06': { total: 1, pendentes: 1 },
    });
  });

  it('nao quebra sem tarefas nem sem data de criacao', () => {
    expect(contagemPorDia([])).toEqual({});
    const sem = [{ id: 'a', titulo: 'x', data: '2026-12-05', feita: false }];
    expect(ordenarTarefas(sem)).toHaveLength(1);
  });
});
