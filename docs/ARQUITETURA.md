# Arquitetura da V2

## Decisões
- Repositório independente, sem fork e sem alteração do original.
- React + TypeScript + Vite: interface modular e build estático.
- PWA para instalação via navegador.
- Capacitor para empacotamento Android.
- Firebase Authentication para identidade Google.
- Cloud Firestore para perfis e histórico por UID.
- Vercel Hobby como opção de hospedagem web, condicionada aos termos do plano.
- Railway e Supabase fora do MVP para evitar backend duplicado e custos desnecessários.

## Modelo de dados
- `users/{uid}`: dados do perfil e preferências.
- `users/{uid}/dietPlans/{planId}`: planejamentos salvos.
- `users/{uid}/weightEntries/{entryId}`: evolução de peso, se o usuário optar por registrar.
- `users/{uid}/shoppingLists/{listId}`: listas de compras.

Dados de saúde e alimentação devem ser minimizados, protegidos, exportáveis e apagáveis. Nunca usar email como chave de autorização: usar UID Firebase.

## Mobile
PWA e Android compartilham a camada de domínio. A autenticação web e a autenticação nativa devem ser separadas por adaptador. Para Android empacotado, integrar OAuth nativo via plugin compatível e validar assinatura/certificados. Não depender de popup em WebView.

## Desempenho
- Evitar bibliotecas pesadas e imagens remotas obrigatórias.
- Paginar histórico; evitar listeners contínuos sem necessidade.
- Lazy load por rota quando houver múltiplas áreas.
- Cache PWA de assets estáticos; dados pessoais em cache local apenas com política explícita.
- Limpar cache local no logout e tratar conflitos offline.
- Testar em aparelhos Android de entrada.

## Segurança
Regras Firestore com negação por padrão e UID. Adicionar testes automatizados de regras para acesso cruzado entre usuários. Não incluir credenciais administrativas no bundle.