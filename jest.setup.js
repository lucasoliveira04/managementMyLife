// O armazenamento do aparelho nao existe no ambiente de teste: usa o mock oficial.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
