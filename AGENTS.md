<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## UNK Portal migration
- Non-artist migrated screens live in `src/views/` and are mounted by thin route files in `src/routes/`; all routes use `ssr: false` because the original code reads browser APIs during render.
- `src/lib/router-compat.tsx` adapts the original react-router-style `Link`/`useNavigate`/`useParams` calls to TanStack Router; use TanStack APIs directly in new code.
- The database is the user's own Supabase project (UNK Music); its existing schema is the source of truth, so no migrations were replayed.

## Artist management
- All artist flows, including the direction-invite questionnaire, live in `src/features/artists`; keep route files thin and put artist UI, hooks, domain data access, and models in that feature.
- Keep shared UI primitives in `src/components/ui`; do not put artist-specific components or styles in shared component folders.
- Proposal sharing uses proposal tokens and the existing read/respond RPCs, never intake tokens; drafts remain unshareable.
- AI summaries run through authenticated server functions with the existing artist-admin check; reviewed text updates only dossier `summary` through the revision-aware draft RPC, preserving all other fields and publication.
- Full AI dossier generation runs through `@lovable.dev/ai-gateway` (`generateResponse` with strict `json_schema` on `openai/gpt-6-astra`) inside an authenticated artist-admin server function, merging generated sections into an unpublished draft while preserving existing cover, links, and social audit until explicitly saved or published via `unk_save_artist_dossier`.
- Server-function bearer attachment is centralized in `src/start.ts`; authentication is revalidated server-side for every AI request.
- Manager-entered questionnaires use a shared validator and authenticated RLS writes; preserve consent and access fields because staff entry must not impersonate artist consent or activate contracts.
- The internal artist workspace uses the editor and intake-scoped data layer in `src/features/artists`; creating an intake prepares internal work without creating login accounts or releasing artist access.
- Creative Studio uses typed intake-scoped queries for the existing workspace files, file comments and decisions, and signed URLs from the existing studio-files bucket; replacements increment versions without deleting old objects, preserving portal references.
- Artist content uses existing intake-scoped workspace posts for manual editorial planning; exclude social credentials from reads, preserve artist feedback/approval timestamps on writes, and interpret planning times in America/Sao_Paulo to keep the calendar consistent with the portal.
