# Usuários (uso por convite)

O app é multiusuário, mas **só por convite**: não existe tela de cadastro para o público. Quem convida é o
**dono do app** (a conta definida em `src/config/admin.ts` e em `firebase/firestore.rules`), pelo próprio app.
Cada pessoa entra com e-mail e senha e enxerga somente os próprios dados (`users/{uid}/...`).

## Configuração (uma vez)

1. **Firebase Authentication**: mantenha o login por **e-mail/senha** ligado e a criação de contas (**Enable create (sign-up)**,
   em Authentication > Settings > User actions) **ligada**. O app cria a conta do convidado com o SDK; se isso estiver
   desligado, o convite falha com "O cadastro está desativado".
2. **Regras do Firestore**: publique as regras de `firebase/firestore.rules`:

   ```powershell
   npx firebase deploy --only firestore:rules
   ```

   Confira antes que o uid em `ehAdmin()` (nas regras) e em `src/config/admin.ts` é o da **sua** conta
   (Authentication > Users > coluna *User UID*). Se estiver errado, você perde o acesso aos próprios dados.

### Por que é seguro deixar o cadastro ligado?

Qualquer pessoa com a chave pública do app conseguiria criar uma conta no Firebase. Mas as regras só liberam os dados
de quem está na lista `convidados` com `ativo = true` (ou do dono). Uma conta criada por um estranho entra, não lê
nem grava nada e some de vista. Quem escreve em `convidados` é somente o dono.

## Convidar uma pessoa

1. No app: **Configurações** > **Convidados** > **+ Convidar pessoa** (só aparece para o dono).
2. Informe nome e e-mail. A senha temporária é gerada (ou digite uma, com 6+ caracteres).
3. Toque em **Compartilhar convite**: a mensagem já traz o **link para baixar o APK** (a release mais nova no GitHub), o e-mail e a senha.
   A senha só aparece naquele momento. Antes de convidar, confirme que a release mais nova tem o APK com o código atual
   (rode o workflow **Deploy** depois de mudanças nativas ou quando o app mudar muito).
4. A pessoa entra, pode trocar a senha em **Esqueci a senha** e ativar a digital. Ela começa com tudo vazio.

## Gerenciar o acesso

- **Link de senha:** manda para a pessoa o e-mail de nova senha.
- **Bloquear / Reativar:** bloqueia (ou volta a liberar) o acesso aos dados. A conta do Firebase continua existindo.
  Para apagá-la de vez: Authentication > Users > menu da conta > **Delete account**. Os dados em `users/{uid}`
  ficam no Firestore até você apagá-los no console.
- Esqueceu a senha: a própria pessoa usa **Esqueci a senha** na tela de login. O texto do e-mail pode ser traduzido em
  Authentication > **Templates** > *Password reset*.

## Cuidados

- Quem recebe o convite pode guardar CPF e chaves Pix no app: combine que os dados ficam no seu projeto Firebase.
- As cotas do plano gratuito do Firebase são compartilhadas por todos.
- Uma conta criada por estranho (sem convite) vê as telas sem dados e erros de carregamento; não tem acesso a nada.
