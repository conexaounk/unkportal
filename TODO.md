# TODO

- [ ] **Conectar a página de Produtores ao Supabase** — carregar os registros reais da tabela `public.producers`, ordenar por atualização/criação, tratar carregamento, vazio e erro, e permitir busca por dados principais do produtor.
- [ ] **Criar perfil individual de cada produtor** — abrir um cadastro específico a partir da listagem, mostrar identidade, contato, localização, dados bancários, comissão, website e observações.
- [ ] **Editar dados do produtor** — disponibilizar formulário com os campos editáveis da tabela, preservar `id` e `profile_id`, validar campos obrigatórios `company_name`, `fantasy_name`, `city`, `state` e `contact_person`, salvar alterações no Supabase e atualizar a tela.
- [ ] **Excluir produtor** — solicitar confirmação antes da exclusão, executar `delete` pelo `id`, exibir erro caso falhe e voltar à lista após sucesso.
- [ ] **Manter integração visual e responsiva** — usar o layout existente do portal, com navegação desktop/mobile e comportamento adequado em telas menores.
