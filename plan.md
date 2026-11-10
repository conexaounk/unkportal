# Plano — Gestão de produtores

## Implementação
- Criar a tela `ProducersPage` para buscar `public.producers` no Supabase, com busca por nome, empresa, cidade, estado e contato.
- Exibir métricas rápidas e uma lista de produtores; cada item abre um perfil individual sem abandonar o workspace.
- Criar o perfil individual com resumo cadastral, dados comerciais, endereço, dados financeiros e observações.
- Permitir editar os campos editáveis da tabela `producers`, salvar via `update`, atualizar `updated_at` e refletir a alteração na listagem.
- Permitir excluir o produtor via `delete` com confirmação explícita, retornando para a listagem após sucesso.
- Reutilizar o cliente Supabase tipado e os componentes visuais existentes, sem criar credenciais ou tabelas novas.

## Estrutura
- `src/pages/ProducersPage.tsx`: listagem, perfil individual e formulário de edição/exclusão.
- `src/App.tsx`: roteamento lógico da navegação “Produtores”.
- `src/App.css`: estilos da gestão e do perfil de produtores.
- `public/manus-routes.json`: manifesto das rotas estáticas da aplicação.

## Design
- **Direções consideradas:** painel editorial escuro (0,04), backoffice claro de alta densidade (0,06), workspace noturno com cartões suaves (0,90).
- **Escolha:** workspace noturno com cartões suaves.
- **Movimento:** continuidade com o dashboard atual, com superfícies escuras, bordas discretas, lavanda como ação principal e cabeçalhos compactos.
- **Princípios:** leitura rápida, dados agrupados por contexto, ações destrutivas isoladas e responsividade sem esconder campos importantes no perfil.
- **Paleta:** fundo quase preto para dar foco aos dados; lavanda para ações e estados ativos; tons neutros para hierarquia e coral apenas para exclusão/alertas.
- **Layout:** listagem em painel lateral/linhas no desktop e cartões empilhados no mobile; perfil com cabeçalho de identidade e seções de dados.
- **Assinaturas:** avatar circular/monograma, métricas compactas e etiquetas de localização/status.
- **Interação:** clicar na linha abre o perfil; editar alterna para formulário no mesmo contexto; cancelar preserva os dados carregados; exclusão exige confirmação.
- **Tipografia e voz:** Manrope e microcopy direta em português brasileiro — “Editar cadastro”, “Salvar alterações”, “Excluir produtor”.
- **Essência:** o lugar central para manter cada parceiro comercial pronto para operar; claro, cuidadoso, operacional.
