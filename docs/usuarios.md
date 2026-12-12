# Usuários (uso por convite)

O app é multiusuário, mas **só por convite**: não existe tela de cadastro. Cada pessoa entra com
um e-mail e uma senha criados por quem administra o projeto, e enxerga somente os próprios dados
(`users/{uid}/...`, protegido pelas regras do Firestore em `firebase/firestore.rules`).

## Convidar uma pessoa

1. Console do Firebase > **Authentication** > **Users** > **Add user**.
2. Informe o e-mail e uma senha (de preferência temporária e forte) e salve.
3. Envie o e-mail e a senha por um canal seguro, junto com o APK (ou o link da web).
4. A pessoa entra com e-mail e senha e pode ativar a digital nas Configurações. Ela começa com tudo vazio.

## Trocar a senha / remover alguém

- **Esqueceu a senha:** a própria pessoa toca em **Esqueci a senha** na tela de login (com o e-mail preenchido) e recebe um
  link por e-mail para criar uma senha nova. O texto do e-mail pode ser ajustado em Authentication > **Templates** > *Password reset*.
- **Você redefinir por ela:** Authentication > Users > menu da conta > **Reset password** (envia o e-mail de redefinição)
  ou apague e recrie a conta.
- **Remover o acesso:** Authentication > Users > menu da conta > **Disable account** (bloqueia o login) ou **Delete account**.
  Os dados da pessoa continuam no Firestore (`users/{uid}`) até serem apagados no console.

## Cuidados

- O app não cria contas, mas o Firebase só impede cadastros de estranhos se isso estiver desativado no projeto.
  Em Authentication > **Settings** > **User actions**, desative a criação de contas (**Enable create (sign-up)**), se a opção
  estiver disponível no seu projeto.
- As cotas do plano gratuito do Firebase são compartilhadas por todos os usuários.
- Quem recebe o convite guarda CPF e chaves Pix no app: combine com a pessoa que os dados dela ficam no seu projeto Firebase.
