import { formatarChavePix, normalizarChavePix, validarChavePix } from '../pix';

describe('validarChavePix', () => {
  it('valida CPF e CNPJ pela quantidade de numeros', () => {
    expect(validarChavePix('CPF', '123.456.789-09')).toBeNull();
    expect(validarChavePix('CPF', '123')).not.toBeNull();
    expect(validarChavePix('CNPJ', '12.345.678/0001-95')).toBeNull();
    expect(validarChavePix('CNPJ', '1234')).not.toBeNull();
  });
  it('valida e-mail, telefone e chave aleatoria', () => {
    expect(validarChavePix('E-mail', 'ana@exemplo.com')).toBeNull();
    expect(validarChavePix('E-mail', 'ana@')).not.toBeNull();
    expect(validarChavePix('Telefone', '(11) 91234-5678')).toBeNull();
    expect(validarChavePix('Telefone', '1234')).not.toBeNull();
    expect(validarChavePix('Aleatória', '123e4567-e89b-12d3-a456-426614174000')).toBeNull();
    expect(validarChavePix('Aleatória', 'abc')).not.toBeNull();
  });
  it('exige um tipo valido', () => expect(validarChavePix('', 'x')).not.toBeNull());
});

describe('normalizarChavePix / formatarChavePix', () => {
  it('normaliza por tipo', () => {
    expect(normalizarChavePix('CPF', '123.456.789-09')).toBe('12345678909');
    expect(normalizarChavePix('E-mail', ' Ana@Exemplo.COM ')).toBe('ana@exemplo.com');
    expect(normalizarChavePix('Telefone', '(11) 91234-5678')).toBe('+5511912345678');
    expect(normalizarChavePix('Telefone', '+55 11 91234-5678')).toBe('+5511912345678');
  });
  it('formata CPF e CNPJ para exibir', () => {
    expect(formatarChavePix('CPF', '12345678909')).toBe('123.456.789-09');
    expect(formatarChavePix('CNPJ', '12345678000195')).toBe('12.345.678/0001-95');
    expect(formatarChavePix('E-mail', 'ana@exemplo.com')).toBe('ana@exemplo.com');
  });
});
