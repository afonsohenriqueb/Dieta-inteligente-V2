# Planejador de Dieta Inteligente — V2

Aplicação independente em React + TypeScript + Vite, com PWA, Firebase Authentication/Firestore e preparação para Capacitor Android.

## Estado atual

Esta etapa já inclui interface, autenticação Google para web, perfil, histórico Firestore, gerador semanal de refeições e lista de compras estimada. O motor usa porções-base e valores aproximados; ainda precisa de validação nutricional e refinamento das substituições. Não define metas calóricas nem faz prescrição individual.

## Tecnologias

- React + TypeScript + Vite
- PWA com vite-plugin-pwa
- Firebase Authentication (Google) e Cloud Firestore\n- Motor inicial de cardápios semanais e consolidação da lista de compras\n- Vitest para testes do motor alimentar
- Capacitor para preparação Android
- Vercel como opção de hospedagem web

## Requisitos

- Node.js 20.19+ ou 22.12+
- npm
- Projeto Firebase configurado

## Executar localmente

1. Clone este repositório.
2. Execute `npm install`.
3. Copie `.env.example` para `.env.local`.
4. Siga o guia [Configuração do Firebase](docs/FIREBASE-SETUP.md) para criar o projeto no plano Spark e habilitar Authentication > Google e Cloud Firestore.
5. Preencha as variáveis públicas Firebase em `.env.local`.
6. Em Authentication > Settings, autorize `localhost` e os domínios de produção.
7. **Não publique ainda** as regras de `firestore.rules` no projeto real. Aguarde a revisão final, a validação da autenticação e a autorização explícita para produção.
8. Execute `npm run dev`.

As variáveis `VITE_*` são configurações públicas do cliente, não segredos administrativos. Nunca coloque service-account JSON ou credenciais privadas no frontend.

## Verificação e build

```bash
npm run typecheck
npm run build
npm run preview
```

## Android com Capacitor

```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

O login Google nativo dentro do APK ainda exige integração com plugin OAuth nativo compatível com Capacitor e configuração dos fingerprints SHA-1/SHA-256 e clientes OAuth no Google/Firebase. O login web por popup não deve ser considerado pronto para WebView Android. A PWA instalada pelo navegador usa o fluxo web.

## Segurança e privacidade

As regras em revisão isolam documentos pelo UID autenticado e são testadas no Firebase Emulator Suite. Ainda faltam validação real de autenticação e persistência, revisão final das regras, política de privacidade, exclusão integral da conta e revisão LGPD. Não publique as regras no projeto real antes da aprovação explícita. Dados pessoais alimentares e físicos exigem proteção e minimização.

## Custos

O projeto não habilita faturamento nem serviços pagos automaticamente. Firebase Spark tem cotas e limites; exceder limites pode interromper recursos. Vercel Hobby deve ser usado conforme seus termos. Domínio próprio, contas de publicação em lojas e eventuais excedentes podem custar.

## Próximas entregas

1. Completar autenticação mobile nativa.
2. Modelar histórico nutricional, peso, preferências e lista de compras.
3. Portar e testar a lógica original de alimentos, porções, nutrientes e preços.
4. Criar editor de cardápio semanal e lista de compras.
5. Adicionar testes, acessibilidade, desempenho e política LGPD.

Veja também [Arquitetura](docs/ARQUITETURA.md) e [Plano de execução](docs/PLANO-EXECUCAO.md).
