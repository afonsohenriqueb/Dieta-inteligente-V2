# Plano de execução

1. Repositório independente no GitHub e importação deste starter.
2. Criar projeto Firebase Spark; configurar Google Auth, Firestore e domínios autorizados.
3. Validar regras de segurança com Firebase Emulator Suite.
4. Implementar adaptador OAuth Android nativo e validar builds Capacitor.
5. Portar a lógica do legado em módulos isolados, com testes para calorias, proteínas, fibras, quantidades, custos e lista semanal.
6. Implementar histórico paginado, edição/exclusão, exportação e exclusão de conta.
7. Fazer revisão nutricional, privacidade/LGPD, acessibilidade e testes em hardware modesto.
8. Deploy preview e produção na Vercel, respeitando os termos do plano gratuito.

Critérios de aceite: usuário A nunca lê dados do usuário B; histórico persiste após novo login; app funciona em telas pequenas e desktop; PWA instala e atualiza; build Android abre e autenticação nativa funciona; nenhuma funcionalidade exige serviço pago sem aprovação explícita.