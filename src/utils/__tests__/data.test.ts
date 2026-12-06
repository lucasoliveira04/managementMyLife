import {
  diasDaSemana,
  formatarData,
  hojeISO,
  inicioDaSemana,
  mesmoMes,
  paraISO,
  rotuloDia,
  rotuloDiaCompleto,
  rotuloMesAno,
  rotuloSemana,
  semanasDoMes,
  somarDias,
  somarMeses,
} from '../data';

// 5 de dezembro de 2026 e um sabado.
describe('data', () => {
  it('formata a data no fuso local, sem saltar de dia a noite', () => {
    expect(paraISO(new Date(2026, 11, 5, 23, 59))).toBe('2026-12-05');
    expect(hojeISO(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
  });

  it('soma dias atravessando mes e ano', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
    expect(somarDias('2026-12-05', 0)).toBe('2026-12-05');
  });

  it('soma meses mantendo o dia ou o ultimo dia do mes', () => {
    expect(somarMeses('2026-12-05', 1)).toBe('2027-01-05');
    expect(somarMeses('2026-01-31', 1)).toBe('2026-02-28');
    expect(somarMeses('2026-03-31', -1)).toBe('2026-02-28');
    expect(somarMeses('2026-01-15', -1)).toBe('2025-12-15');
  });

  it('a semana comeca no domingo', () => {
    expect(inicioDaSemana('2026-12-05')).toBe('2026-11-29');
    expect(inicioDaSemana('2026-11-29')).toBe('2026-11-29');
    expect(diasDaSemana('2026-12-05')).toEqual([
      '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05',
    ]);
  });

  it('monta as semanas do mes com os dias vizinhos nas pontas', () => {
    const semanas = semanasDoMes('2026-12-10');
    expect(semanas.every((s) => s.length === 7)).toBe(true);
    expect(semanas[0][0]).toBe('2026-11-29');
    expect(semanas[0]).toContain('2026-12-01');
    expect(semanas[semanas.length - 1]).toContain('2026-12-31');
    expect(semanas).toHaveLength(5);
  });

  it('um mes que cabe em 4 semanas e outro que precisa de 6', () => {
    expect(semanasDoMes('2026-02-10')).toHaveLength(4); // fev/2026: domingo 1 a sabado 28
    expect(semanasDoMes('2026-08-10')).toHaveLength(6); // ago/2026 comeca num sabado
  });

  it('compara o mes de duas datas', () => {
    expect(mesmoMes('2026-12-01', '2026-12-31')).toBe(true);
    expect(mesmoMes('2026-12-01', '2027-12-01')).toBe(false);
  });

  it('gera os rotulos em portugues', () => {
    expect(rotuloDia('2026-12-05')).toBe('Sáb, 5 dez');
    expect(rotuloDiaCompleto('2026-12-05')).toBe('sábado, 5 de dezembro');
    expect(rotuloSemana('2026-12-05')).toBe('29 nov – 5 dez');
    expect(rotuloMesAno('2026-12-05')).toBe('dezembro de 2026');
    expect(formatarData('2026-12-05')).toBe('05/12/2026');
  });
});
