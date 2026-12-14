# UNK Portal

Portal de gestão da UNK Music.

## Requisitos

- Node.js
- pnpm

## Desenvolvimento

```sh
pnpm install
pnpm dev
```

## Comandos

```sh
pnpm build
pnpm test
pnpm lint
```

Use pnpm para instalar dependências e executar os scripts do projeto. O arquivo
`pnpm-lock.yaml` deve permanecer atualizado junto com alterações em
`package.json`.

## Deploy no Cloudflare Pages

O frontend é uma SPA estática. Configure o projeto Pages `unkportal` com o comando
`pnpm build` e diretório de saída `dist`. Sem um arquivo `404.html`, o Pages
serve `index.html` para rotas client-side desconhecidas, incluindo acessos diretos
a `/login` e outras rotas.
Os scripts `deploy` e `deploy:preview` usam `wrangler pages deploy`; eles não
publicam o frontend como Worker.

## API do portal

O frontend usa `https://api.sejaunk.app` como URL padrão do Worker por meio de
`VITE_UNK_API_URL`. O token Bearer é obtido da sessão do Supabase; o Supabase
permanece somente como provedor de autenticação nesta integração.

As variáveis públicas `VITE_SUPABASE_URL`, uma das chaves
`VITE_SUPABASE_PUBLISHABLE_KEY` ou `VITE_SUPABASE_ANON_KEY`, e
`VITE_UNK_API_URL` são validadas em `src/lib/env.ts`. As duas opções de chave
são compatíveis com as configurações existentes do Cloudflare Pages; não coloque
segredos de servidor no frontend. Um exemplo está em `.env.example`.

As quatro operações administrativas de artistas que antes dependiam de server
functions agora chamam `api-unk-music` diretamente do navegador por meio de
`artistWorkerRequest`, enviando o access token da sessão Supabase. A validação de
autorização e permissões continua sendo responsabilidade do Worker. O frontend
não contém rotas de API próprias.

## Fontes oficiais por domínio

| Domínio | Fonte oficial | Observação |
| --- | --- | --- |
| Autenticação e sessão | Supabase Auth | O token Bearer autentica chamadas ao Worker. |
| Projetos e agenda operacional | Worker/D1 | As telas usam o Worker diretamente; não há fallback de projetos para Supabase. |
| DJs, agenda de eventos e produtores | Worker/D1 | Os serviços de UI usam endpoints do Worker; serviços sem call sites permanecem sem uso. |
| Configurações e áudio de login | Worker/D1 e R2 | Metadados no D1; arquivos de áudio no R2 via Worker. |
| Presskit público | Worker/D1 e R2 | Metadados e links no D1; arquivos servidos pelo Worker/R2. |
| Portal de artistas e Creative Studio | Worker/D1 e R2 | O navegador chama a API Worker autenticada; o Supabase permanece como provedor de autenticação. |

## API e migrações de artistas

As operações administrativas exigem `Authorization: Bearer <access token do
Supabase>`; o Worker valida a sessão e confere a permissão administrativa no
D1. Os fluxos públicos de questionário e proposta usam seus tokens próprios.

Rotas de propostas e dossiês:

- `POST /api/artist-intakes/:intakeId/request` prepara a solicitação a partir
  de um questionário concluído.
- `POST /api/artist-proposals/draft` cria ou atualiza um rascunho.
- `POST /api/artist-proposals/:proposalId/send` envia uma proposta válida.
- `POST /api/artist-proposals/public` recebe `action: "get"` ou
  `action: "respond"` junto ao token privado da proposta.
- `GET` e `PUT /api/artist-intakes/:intakeId/dossier` leem e salvam o dossiê;
  `POST /api/artist-intakes/:intakeId/dossier/unpublish` retira sua publicação.

As migrations D1 existentes estão em `worker/migrations/`; não devem ser
reaplicadas como parte da reorganização de front-end. O dump legado em
`worker/legacy/` é apenas arquivo de referência e não deve ser aplicado.

A migration `0003` acrescenta ao catálogo os equivalentes D1 de `kind`,
`requires_ids` e `includes_ids` (`tipo`, `ids_requeridos` e `ids_incluidos`);
arrays UUID são armazenados como JSON. A migration `0004` sincroniza o snapshot
atual dos 10 serviços do Supabase, mantendo os UUIDs e sem remover registros.
