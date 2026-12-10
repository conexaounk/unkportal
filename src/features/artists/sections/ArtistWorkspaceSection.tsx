import ArtistWorkspaceAdmin from "../components/ArtistWorkspaceAdmin";
import { modulesFrom, PORTAL_MODULES } from "../lib/artist-program";
import { useArtist } from "../hooks/useArtist";
import "../artist-program.css";

export function ArtistWorkspaceSection({ intakeId }: { intakeId: string }) {
  const { artist } = useArtist(intakeId);
  if (!artist) return <p role="alert">Artista não encontrado.</p>;
  return (
    <div className="space-y-5">
      <header className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold">Espaço de trabalho</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {artist.contract?.status === "active"
            ? "Contrato ativo. O artista acessa os módulos liberados."
            : "Preparação interna. O acesso do artista depende de contrato e liberação."}
        </p>
      </header>
      <div className="unk-program">
        <ArtistWorkspaceAdmin
          intakeId={intakeId}
          artistUserId={artist.artist_user_id}
          modules={
            artist.contract?.status === "active"
              ? modulesFrom(artist.contract.modules)
              : modulesFrom(PORTAL_MODULES.map((m) => m.key))
          }
        />
      </div>
    </div>
  );
}
