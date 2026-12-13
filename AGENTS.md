## UNK Portal migration
- Non-artist migrated screens live in `src/views/` and are mounted by thin route files in `src/routes/`; all routes use `ssr: false` because the original code reads browser APIs during render.
- `src/lib/router-compat.tsx` adapts the original react-router-style `Link`/`useNavigate`/`useParams` calls to TanStack Router; use TanStack APIs directly in new code.
- The database is the user's own Supabase project (UNK Music); its existing schema is the source of truth, so no migrations were replayed.

## Artist management
- All artist flows, including the direction-invite questionnaire, live in `src/features/artists`; keep route files thin and put artist UI, hooks, domain data access, and models in that feature.
- Keep shared UI primitives in `src/components/ui`; do not put artist-specific components or styles in shared component folders.
- Proposal sharing uses proposal tokens and the existing read/respond RPCs, never intake tokens; drafts remain unshareable.
- AI summaries run through authenticated server functions with the existing artist-admin check; reviewed text updates only dossier `summary` through the revision-aware draft RPC, preserving all other fields and publication.
- Full AI dossier generation runs through the authenticated artist-admin server function and existing Worker, merging generated sections into an unpublished draft while preserving existing cover, links, and social audit until explicitly saved or published via `unk_save_artist_dossier`.
- Server-function bearer attachment is centralized in `src/start.ts`; authentication is revalidated server-side for every AI request.
- Manager-entered questionnaires use a shared validator and authenticated RLS writes; preserve consent and access fields because staff entry must not impersonate artist consent or activate contracts.
- The internal artist workspace uses the editor and intake-scoped data layer in `src/features/artists`; creating an intake prepares internal work without creating login accounts or releasing artist access.
- Creative Studio uses typed intake-scoped queries for the existing workspace files, file comments and decisions, and signed URLs from the existing studio-files bucket; replacements increment versions without deleting old objects, preserving portal references.
- Artist content uses existing intake-scoped workspace posts for manual editorial planning; exclude social credentials from reads, preserve artist feedback/approval timestamps on writes, and interpret planning times in America/Sao_Paulo to keep the calendar consistent with the portal.
