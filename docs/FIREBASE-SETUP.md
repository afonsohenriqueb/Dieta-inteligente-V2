# Configuração do Firebase — V2

Este guia prepara o Firebase no plano gratuito (Spark). A criação do projeto e a habilitação dos serviços precisam ocorrer na conta Google proprietária; este repositório não recebe credenciais administrativas.

## 1. Criar projeto

1. Acesse https://console.firebase.google.com/ com a conta Google que será proprietária do aplicativo.
2. Selecione **Adicionar projeto**.
3. Nome sugerido: `planejador-dieta-v2` (o identificador pode precisar de sufixo se já estiver ocupado).
4. Mantenha o plano **Spark (gratuito)**. Não associe faturamento nem atualize para Blaze nesta etapa.
5. Google Analytics é opcional; pode ficar desativado no MVP.
6. Ao criar o banco Firestore, escolha uma região próxima dos usuários. Para usuários no Brasil, considere **southamerica-east1 (São Paulo)** se estiver disponível no projeto. A localização do Firestore não pode ser alterada depois da criação.

## 2. Registrar o aplicativo Web

1. O app Web já está registrado no projeto: a captura enviada confirma o app **Prato leve web** e seu ID Web.
2. Em **Configurações do projeto → Geral → Seus aplicativos**, selecione esse app Web.
3. Em **Configuração do SDK**, selecione **Config** (não CDN) e copie os seis campos: `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId` e `appId`.
4. O app aparece com um site Firebase Hosting vinculado. Isso não exige publicar nem configurar Hosting agora; o deploy do V2 continua separado.

## 3. Habilitar login Google

1. Abra **Authentication → Começar → Sign-in method**.
2. Habilite **Google**.
3. Selecione o e-mail de suporte do projeto e salve.
4. Em **Authentication → Settings → Authorized domains**, confirme `localhost` e adicione o domínio HTTPS de produção quando ele existir.
5. Para Android nativo, ainda será necessário cadastrar app Android, fingerprints SHA-1/SHA-256 e configurar OAuth nativo. O login popup do navegador não basta para o APK.

## 4. Criar Firestore

1. Abra **Firestore Database → Criar banco de dados**.
2. Selecione modo de produção.
3. Escolha cuidadosamente a região (sugestão: `southamerica-east1`).
4. Depois de criado, mantenha as regras em modo de produção e aguarde a revisão final da branch V2. **Não publique `firestore.rules` no Firebase real antes da aprovação explícita da revisão e dos testes.**
5. Não use regras abertas como `allow read, write: if true`.

O aplicativo usa:
- `users/{uid}`: perfil.
- `users/{uid}/dietPlans/{planId}`: cardápios e registros.
- `users/{uid}/weightEntries/{entryId}`: pesagens.
- `users/{uid}/bodyMetrics/{recordId}`: avaliações e métricas corporais.

As regras testadas no emulador isolam documentos pelo UID autenticado. A validação estrutural dos cardápios foi simplificada para respeitar o limite de expressões do Firestore; a validação detalhada de receitas e ingredientes permanece no motor da aplicação. Isso ainda exige revisão antes de produção.

## 5. Configurar variáveis locais

1. Copie `.env.example` para `.env.local`.
2. Preencha os seis valores da configuração Web copiados no passo 2.
3. Reinicie o servidor Vite após alterar o arquivo.
4. Execute `npm ci`, `npm test`, `npm run test:rules`, `npm run typecheck` e `npm run build`.
5. Para a demo do GitHub Pages, cadastre os seis valores como **Repository variables** em GitHub → Settings → Secrets and variables → Actions → Variables. Use os nomes `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` e `VITE_FIREBASE_APP_ID`. São configurações públicas do cliente, não credenciais administrativas.

As variáveis `VITE_*` são entregues ao navegador e **não são segredos**. Nunca coloque JSON de service account, chave privada, senha ou token administrativo nelas ou no GitHub.

## 6. Configurar Authentication e deploy

1. Abra **Authentication → Sign-in method** e habilite o provedor **Google**, escolhendo o e-mail de suporte.
2. Em **Authentication → Settings → Authorized domains**, confirme `localhost` e adicione `afonsohenriqueb.github.io` para a demo do Pages. Adicione também o domínio Vercel quando ele existir.
3. No Vercel, quando configurado, cadastre as mesmas seis variáveis como Environment Variables para Production, Preview e Development.
4. Não considere o login validado até testar redirecionamento, retorno e persistência com uma conta de teste.

## 7. Custos e limites

- Mantenha o plano Spark; não habilite faturamento nesta etapa.
- O plano gratuito tem cotas e limites. Não significa uso ilimitado.
- Não habilite Cloud Functions, extensões pagas ou serviços que exijam Blaze sem uma decisão explícita.
- A região escolhida e os limites de cota devem ser conferidos na tela do Firebase antes de confirmar a criação.

## Dados que podem ser compartilhados para concluir a integração

Depois de criar o projeto, envie somente:
- Project ID.
- Os seis campos de configuração do app Web (podem ser tratados como configuração pública).
- Domínio Vercel, quando houver.

Não envie senha Google, códigos de verificação, cookies, arquivo de service account ou credenciais privadas.
