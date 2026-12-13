# Fase 0 — Diagnóstico e linha de base

Data do diagnóstico: 2026-12-13.

## Estado do Git

- Branch de trabalho: `chore/arquitetura-sem-lovable`.
- Tag de segurança: `pre-migracao`.
- Commit de referência: `954a327bad26573d9ae35717729128473b41e94c`.
- A branch e a tag foram criadas sem reescrever o histórico de `main`.

## Linha de base

A instalação congelada foi executada com `pnpm install --frozen-lockfile`.

| Comando | Resultado | Observação |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | passou | Lockfile consistente. |
| `pnpm lint` | falhou | Falha preexistente: 1816 problemas (1813 erros e 3 avisos), principalmente regras `prettier/prettier`; também há `no-empty` em `src/views/SettingsPage.tsx:171`. |
| `pnpm test` | passou | 13 arquivos e 73 testes passaram. |
| `pnpm build` | passou | Vite/Nitro gerou `.output/public` e `.output/server` para o preset Cloudflare. |

O lint foi registrado antes de qualquer alteração da migração. A Fase 1 não deve atribuir esses problemas de formatação às mudanças arquiteturais.

## Deploy identificado no repositório

O projeto tem configuração `wrangler.jsonc` com:

- nome declarado: `unkportal`;
- `pages_build_output_dir: ".output/public"`;
- `compatibility_date: "2026-11-30"`;
- build executado por `pnpm build`, que usa Vite/TanStack Start e Nitro com preset `cloudflare-module`;
- bindings D1 e R2 presentes na configuração local;
- somente `SUPABASE_URL` definido em `vars` no arquivo versionado.

Há uma divergência que precisa ser resolvida na Fase 3: a configuração declara Cloudflare Pages por causa de `pages_build_output_dir`, enquanto o build também gera um Worker Nitro em `.output/server` e a configuração Vite informa que o Nitro usa Cloudflare. O repositório não contém workflow em `.github/workflows` nem comando de deploy versionado no `package.json`.

Não foi possível consultar a conta Cloudflare nesta execução porque o ambiente não possui `CLOUDFLARE_API_TOKEN`. Portanto, não foi possível confirmar o projeto existente, o método efetivo de deploy ou as variáveis configuradas no painel. Esses pontos permanecem pendentes para confirmação antes da Fase 3; não serão inventados valores no repositório.

## Variáveis e onde aparecem

| Variável | Localização observada | Estado na Fase 0 |
| --- | --- | --- |
| `VITE_UNK_API_URL` | `.env.example`, `src/features/artists/lib/workerApi.ts` | Configuração de build/client; fallback para `https://api.sejaunk.app`. |
| `VITE_UNK_WORKER_RESOURCES` | `.env.example`, `src/features/app/lib/workerApi.ts` | Configuração de build/client; controla recursos D1 expostos no app. |
| `UNK_API_URL` | `src/features/artists/lib/workerServer.ts`, `src/features/artists/lib/managedIntake.functions.ts` | Variável server-side opcional, com fallback para `VITE_UNK_API_URL`. |
| `SUPABASE_URL` | `wrangler.jsonc`, `src/integrations/supabase/auth-middleware.ts`, tipos do Worker | Declarada em `wrangler.jsonc`; a presença no painel não foi confirmada. |
| `SUPABASE_PUBLISHABLE_KEY` | `src/integrations/supabase/auth-middleware.ts`, tipos do Worker | Exigida pelo middleware server-side, mas não está declarada em `wrangler.jsonc`; precisa ser configurada no deploy. |
| `LOVABLE_API_KEY` | `src/features/artists/lib/summary.functions.ts`, `AGENTS.md` | Ainda referenciada pelo fluxo de resumo e será tratada na Fase 1. |

A chave publishable/anon embutida em `src/integrations/supabase/client.ts` é pública por desenho e não foi classificada como segredo. Não foram encontrados valores de `service_role`, `sb_secret_` ou `OPENROUTER_API_KEY` no código da aplicação. As ocorrências de `service_role` e `sb_secret_` retornadas pela busca estão em documentação de segurança e validação de formato, não em credenciais.

## Endpoint Hermes

O endpoint existe no Worker `api-unk-music`, em `POST /api/hermes/generate`; portanto, a hipótese de endpoint ausente não se confirma.

Contrato observado:

- autenticação: administrador de intake via Bearer token;
- entrada JSON: `{ intakeId: string UUID, task: "instagram" | "branding", answers?: string com até 30000 caracteres, notes?: string com até 4000 caracteres }`;
- `task: "instagram"`: saída `{ idea: { title, description, caption, script, hashtags } }`;
- `task: "branding"`: saída `{ dossier: object }`, limitada a 120.000 bytes;
- o Worker consulta o artista, contrato e dossiê no D1, remove dados de contato do contexto e chama o serviço Hermes configurado no próprio Worker.

## Divergências registradas

- O prompt informa que o deploy é ambíguo; o código confirma a ambiguidade entre `pages_build_output_dir` e o Worker Nitro Cloudflare.
- O prompt informa que o endpoint Hermes precisa ser descoberto; ele está implementado no Worker associado.
- O prompt informa que há 15 arquivos com Lovable; a busca atual encontrou referências em 15 arquivos de código/configuração, além do lockfile. A contagem exata depende de incluir ou excluir arquivos gerados e documentação.
- O prompt informa que o shim é usado por três arquivos específicos. Isso será confirmado por importações reais na Fase 1, sem alterar `src/routeTree.gen.ts` nem `src/integrations/supabase/types.ts` manualmente.
