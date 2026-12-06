import { duracaoTexto, rotuloMesCurto, rotuloPeriodo } from '../carreira';
import { dataPorExtensoDoc, emIdioma, IDIOMAS, textosDe, traduzirTipo } from '../idiomas';

describe('idiomas', () => {
  it('oferece PT-BR, EN-US e ES', () => {
    expect(IDIOMAS.map((i) => i.rotulo)).toEqual(['PT-BR', 'EN-US', 'ES']);
  });

  it('todos os idiomas têm 12 meses e os mesmos títulos de seção preenchidos', () => {
    for (const { id } of IDIOMAS) {
      const t = textosDe(id);
      expect(t.mesesCurtos).toHaveLength(12);
      expect(Object.values(t).every((v) => (Array.isArray(v) ? v.length > 0 : String(v).trim() !== ''))).toBe(true);
    }
  });

  it('escreve o mês e a duração em cada idioma', () => {
    expect(rotuloMesCurto('2023-03', 'pt')).toBe('mar/2023');
    expect(rotuloMesCurto('2023-03', 'en')).toBe('Mar/2023');
    expect(rotuloMesCurto('2023-12', 'es')).toBe('dic/2023');
    expect(duracaoTexto(21, 'pt')).toBe('1 ano e 9 meses');
    expect(duracaoTexto(21, 'en')).toBe('1 year and 9 months');
    expect(duracaoTexto(21, 'es')).toBe('1 año y 9 meses');
    expect(duracaoTexto(1, 'en')).toBe('1 month');
    expect(duracaoTexto(24, 'es')).toBe('2 años');
  });

  it('o trabalho atual aparece como "atual", "present" ou "actual"', () => {
    expect(rotuloPeriodo('2025-01', null, true, '2026-12', 'pt')).toBe('jan/2025 – atual · 2 anos');
    expect(rotuloPeriodo('2025-01', null, true, '2026-12', 'en')).toBe('Jan/2025 – present · 2 years');
    expect(rotuloPeriodo('2025-01', null, true, '2026-12', 'es')).toBe('ene/2025 – actual · 2 años');
  });

  it('traduz os tipos escolhidos em português', () => {
    expect(traduzirTipo('Estágio', 'en')).toBe('Internship');
    expect(traduzirTipo('Estágio', 'es')).toBe('Prácticas');
    expect(traduzirTipo('Graduação', 'en')).toBe("Bachelor's degree");
    expect(traduzirTipo('Estágio', 'pt')).toBe('Estágio');
    expect(traduzirTipo('CLT', 'en')).toBe('CLT'); // sigla: fica como está
  });

  it('escreve a data por extenso em cada idioma', () => {
    expect(dataPorExtensoDoc('2026-12-06', 'pt')).toBe('6 de dezembro de 2026');
    expect(dataPorExtensoDoc('2026-12-06', 'en')).toBe('December 6, 2026');
    expect(dataPorExtensoDoc('2026-12-06', 'es')).toBe('6 de diciembre de 2026');
  });

  it('usa a tradução do campo e cai no português quando ela falta', () => {
    const e = { cargo: 'Desenvolvedor', cargo_en: 'Developer', cargo_es: '   ' };
    expect(emIdioma(e, 'cargo', 'pt')).toBe('Desenvolvedor');
    expect(emIdioma(e, 'cargo', 'en')).toBe('Developer');
    expect(emIdioma(e, 'cargo', 'es')).toBe('Desenvolvedor');
    expect(emIdioma(e, 'inexistente', 'en')).toBe('');
  });
});
