# Build e deploy na Cloudflare

Atualizado em 2026-12-13.

## Alvo

O alvo definido é **Cloudflare Workers com assets estáticos**, usando Nitro `cloudflare-module`. A documentação atual da Cloudflare recomenda Workers para novos aplicativos estáticos e full-stack ([Cloudflare Pages](https://developers.cloudflare.com/pages/)); o produto Workers oferece o binding de assets usado pelo build ([Static Assets](https://developers.cloudflare.com/workers/static-assets/)).

O contrato observado ao executar `pnpm build` é:

- `.output/server/index.mjs`: entry point do Worker;
- `.output/server/wrangler.json`: configuração pronta para deploy, com `main: "index.mjs"`, binding `ASSETS` apontando para `../public` e `nodejs_compat`;
- `.output/public/`: arquivos estáticos, incluindo os assets do app e PWA;
- `.output/nitro.json`: preset `cloudflare-module`, `serverEntry: "server/index.mjs"`, `publicDir: "public"` e comandos Nitro de preview/deploy.

O `wrangler.jsonc` do repositório não usa `pages_build_output_dir`; Nitro combina a configuração de Worker com o `main` e o binding `ASSETS` na configuração gerada. D1 e R2 permanecem como bindings existentes. A opção `cloudflare.nodeCompat` fica explícita na configuração Nitro, e o artefato gerado inclui `nodejs_compat` para acesso a `process.env` nas server functions.

Use `pnpm deploy:preview` para publicar um Worker separado chamado `unkportal-preview` (com URL `workers.dev`, conforme a conta) ou `pnpm deploy` para publicar o Worker `unkportal`. Ambos compilam antes de chamar Wrangler. As credenciais de Cloudflare e os valores de runtime necessários precisam estar configurados no ambiente/Worker; a conta não foi consultada nesta execução, então domínio e configurações do painel não foram presumidos.

## Variáveis de ambiente

| Variável | Leitura | Onde definir | Observação |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Build, navegador | Ambiente de build ou `.env` local | Pública por desenho; obrigatória pelo client. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Build, navegador | Ambiente de build ou `.env` local | Chave publishable pública por desenho; obrigatória pelo client. |
| `SUPABASE_URL` | Execução, server functions | `vars` do Worker ou painel Cloudflare | Já declarada em `wrangler.jsonc`; usada por `requireSupabaseAuth`. |
| `SUPABASE_PUBLISHABLE_KEY` | Execução, server functions | `vars` do Worker ou painel Cloudflare | Exigida junto com `SUPABASE_URL` por `requireSupabaseAuth`. |
| `VITE_UNK_API_URL` | Build | Ambiente de build ou `.env` local | Padrão `https://api.sejaunk.app`. |
| `VITE_UNK_WORKER_RESOURCES` | Build | Ambiente de build ou `.env` local | Exemplo `projects`. |
| `UNK_API_URL` | Execução, server functions | Opcional; `vars` do Worker ou painel Cloudflare | Sobrescreve a URL da API nas server functions. |

O CI usa valores fictícios para `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`, apenas para permitir o build. O deploy real deve usar as variáveis de build e runtime próprias do ambiente. Não há uso de `LOVABLE_API_KEY` no repositório.

## Verificação

`pnpm build` gerou os artefatos acima. Ainda é necessário publicar `unkportal-preview` com as variáveis de runtime reais e validar login e uma server function autenticada; isso requer credenciais e configuração de Worker da conta, indisponíveis nesta execução.

O lint inicialmente falhava por formatação preexistente. O formatter foi aplicado aos arquivos sob ESLint, e os erros restantes foram corrigidos sem mudança de regra de negócio; `pnpm lint` agora passa com 3 avisos não bloqueantes. `pnpm test` passou com 13 arquivos e 76 testes. `pnpm build` e `wrangler deploy --dry-run --config .output/server/wrangler.json` também passaram. O deploy real de preview e a validação de login/server function continuam pendentes de credenciais e variáveis de runtime da conta Cloudflare.
