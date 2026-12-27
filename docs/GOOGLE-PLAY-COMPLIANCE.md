# Checklist de conformidade — Google Play

Atualizado em 27/12/2026. Este documento é um plano de trabalho, não uma declaração de conformidade já aprovada.

## Perfil de publicação
- Tipo de conta informado pelo responsável: pessoal.
- Verificar no Play Console a data de criação da conta. A regra de 12 testadores por 14 dias aplica-se a contas pessoais criadas após 13/11/2023.
- Categoria funcional: saúde e fitness / nutrição e planejamento alimentar.
- Nome de produto a padronizar: PratoLeve.

## Requisitos oficiais a acompanhar
- Novos apps e atualizações devem direcionar para Android 16 / API 36 ou superior a partir de 31/08/2026.
- Preencher a declaração de apps de saúde no Play Console.
- Política de privacidade em URL HTTPS pública, acessível globalmente e também dentro do app.
- Preencher Data safety com base no comportamento real do app e de todos os SDKs.
- Implementar solicitação de exclusão de conta dentro do app e um recurso web externo; excluir os dados associados, salvo retenções legalmente necessárias devidamente informadas.
- Completar classificação indicativa, público-alvo, anúncios, acesso do app e demais declarações do Play Console.
- Para conta pessoal criada após 13/11/2023: teste fechado com pelo menos 12 testadores inscritos continuamente por 14 dias antes de solicitar acesso à produção.

## Inventário de dados conhecido no código atual
- Firebase Authentication: login Google e UID/e-mail/nome do perfil de autenticação.
- Cloud Firestore: perfil básico e documentos de planejamento alimentar sob users/{uid}.
- Conteúdo do perfil: nome de exibição, objetivo alimentar, número de refeições e data de atualização.
- Planejamentos: título, observações, data, número de refeições e menu salvo.
- Exportação: JSON com perfil e planejamentos carregados na sessão.
- Exclusão atual: permite excluir um planejamento individual; exclusão integral de conta/dados ainda não implementada.
- SDKs: Firebase, React, Capacitor e bibliotecas de interface; confirmar comportamento de telemetria/diagnóstico e dependências transitivas antes da declaração Data safety.
- O código atual não mostra anúncios nem integração de publicidade. Reconfirmar antes do lançamento.

## Avisos de saúde
- O app fornece sugestões gerais e estimativas alimentares de energia, proteína, fibras e custo.
- Não deve afirmar que diagnostica, trata, cura ou previne doenças.
- Não deve apresentar resultados como prescrição clínica ou substituto de nutricionista/médico.
- A declaração de apps de saúde e os avisos exigidos devem refletir as funcionalidades efetivamente publicadas.

## Pendências de implementação
- [ ] Corrigir CI, atualizar dependências e eliminar vulnerabilidades conhecidas.
- [ ] Confirmar Project ID e configuração Firebase real.
- [ ] Testar regras Firestore com Firebase Emulator Suite.
- [ ] Implementar exclusão integral de conta e dados.
- [ ] Criar página web pública de solicitação de exclusão.
- [ ] Publicar política de privacidade baseada no fluxo real de dados e vinculá-la no app.
- [ ] Criar tela de privacidade/termos e avisos de saúde.
- [ ] Fazer inventário final de SDKs e preencher Data safety.
- [ ] Configurar Capacitor Android e validar targetSdk 36+.
- [ ] Testar login Google nativo, permissões, acessibilidade e funcionamento offline.
- [ ] Preparar ficha da loja, ícones, screenshots e classificação indicativa.
- [ ] Confirmar data de criação da conta Play e planejar teste fechado quando aplicável.

## Fontes oficiais
- Target API: https://support.google.com/googleplay/android-developer/answer/11926878
- Testes de contas pessoais: https://support.google.com/googleplay/android-developer/answer/14151465
- Dados do usuário e privacidade: https://support.google.com/googleplay/android-developer/answer/10144311
- Apps de saúde: https://support.google.com/googleplay/android-developer/answer/16679511
