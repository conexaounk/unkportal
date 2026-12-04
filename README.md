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

## API do portal

O frontend usa `https://api.sejaunk.app` como URL padrão do Worker por meio de
`VITE_UNK_API_URL`. O token Bearer é obtido da sessão do Supabase; o Supabase
permanece somente como provedor de autenticação nesta integração.

Projetos podem ser lidos e criados no D1 quando `VITE_UNK_WORKER_RESOURCES`
contém `projects`. Sem essa configuração, a tela mantém o fallback compatível
com o Supabase. Um exemplo completo está em `.env.example`.

As áreas de artistas, Creative Studio, arquivos/comentários/decisões, tarefas,
marcos, agenda e conteúdo do artista, propostas, contratos, dossiês, agenda
operacional, produtores, configurações, DJs, presskit e áudio permanecem
intencionalmente no Supabase DB/Storage nesta etapa da migração, conforme o
contrato do produto.

## Backend de artistas (Cloudflare Pages)

As Pages Functions ficam em `functions/api/` e usam D1/R2. As operações de
gestão exigem `Authorization: Bearer <access token do Supabase>`; o Worker
valida a sessão e confere a permissão administrativa no D1. Os fluxos públicos
de questionário e proposta usam seus tokens próprios.

Rotas de propostas e dossiês:

- `POST /api/artist-intakes/:intakeId/request` prepara a solicitação a partir
  de um questionário concluído.
- `POST /api/artist-proposals/draft` cria ou atualiza um rascunho.
- `POST /api/artist-proposals/:proposalId/send` envia uma proposta válida.
- `POST /api/artist-proposals/public` recebe `action: "get"` ou
  `action: "respond"` junto ao token privado da proposta.
- `GET` e `PUT /api/artist-intakes/:intakeId/dossier` leem e salvam o dossiê;
  `POST /api/artist-intakes/:intakeId/dossier/unpublish` retira sua publicação.

As migrations D1 estão em `worker/migrations/`. A primeira recria o schema
atual sem dados; a segunda adiciona índices e tabelas de notificações/auditoria
usados pelas regras de proposta e dossiê. O dump legado em `worker/legacy/` é
apenas arquivo de referência e não deve ser aplicado. A UI continua usando
Supabase até o Worker ser implantado e validado.

A migration `0003` acrescenta ao catálogo os equivalentes D1 de `kind`,
`requires_ids` e `includes_ids` (`tipo`, `ids_requeridos` e `ids_incluidos`);
arrays UUID são armazenados como JSON. A migration `0004` sincroniza o snapshot
atual dos 10 serviços do Supabase, mantendo os UUIDs e sem remover registros.
