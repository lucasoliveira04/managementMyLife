# Política de segurança

Este é um projeto pessoal (app **Lucas Hub**), de um único usuário. Mesmo assim, ele guarda dados
financeiros e de carreira, então levo a segurança a sério.

## Versões com suporte

Só a versão mais recente da branch `master` recebe correções.

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** com detalhes de uma falha.

Use o relato privado do GitHub: aba **Security** do repositório → **Report a vulnerability**
(<https://github.com/lucasoliveira04/minhaVida/security/advisories/new>).

Inclua, se possível: o que você encontrou, passos para reproduzir, o impacto e a versão/commit.
Vou responder o mais rápido que conseguir e avisar quando houver correção. Por ser um projeto
pessoal, não há prazo contratual nem programa de recompensas.

## Como os dados são protegidos

- **Autenticação**: Firebase Authentication com e-mail e senha. O uso é **por convite**: só o dono do app cria contas
  (dentro do próprio app) e as regras do Firestore só liberam dados para quem está na lista de convidados ativos.
- **Autorização**: as regras do Firestore ([`firebase/firestore.rules`](firebase/firestore.rules)) só permitem
  leitura e escrita em `users/{uid}/...` quando `request.auth.uid == uid` **e** a conta é do dono ou de um convidado ativo.
  A lista `convidados` só é escrita pelo dono. Todo o resto é negado.
- **Biometria**: opcional, só desbloqueia o app neste aparelho (`expo-local-authentication`); o e-mail e a senha
  ficam no armazenamento seguro do sistema (`expo-secure-store`) e nunca em texto no código.
- **Segredos**: não há segredo no repositório. O `.env` está no `.gitignore`; os tokens de CI (Expo, conta de
  serviço do Firebase) ficam em **GitHub Secrets**.
- **Chaves do Firebase no app**: as variáveis `EXPO_PUBLIC_*` (apiKey, projectId etc.) são identificadores
  públicos do projeto e vão no bundle por design; a proteção real vem das regras do Firestore e da autenticação.
- **Dados pessoais no repositório**: testes e exemplos usam dados fictícios.

## Se algo vazar

Se uma credencial for exposta (por exemplo, a senha de uma conta ou um token):

1. Troque a senha da conta afetada no Firebase Authentication (ou desative/exclua a conta) e revogue os tokens/secrets afetados (Expo, GitHub, Firebase).
2. Remova o conteúdo do histórico do Git, se estiver versionado, e force a atualização do remoto.
3. Confira os acessos recentes no console do Firebase.

## Dependências

Mantenho as dependências compatíveis com o SDK do Expo (`npx expo install --fix`) e verifico `npm audit` de tempos em tempos.
