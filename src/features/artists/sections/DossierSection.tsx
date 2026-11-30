import { useEffect, useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Eye, FileEdit, Globe, Save, Sparkles, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BrandDossier } from "../components/BrandDossier";
import { DossierEditor } from "../components/DossierEditor";
import type { Dossier } from "../lib/artist-program";
import { answersQuery } from "../hooks/useAnswers";
import { useArtist } from "../hooks/useArtist";
import { dossierQuery, useDossierActions } from "../hooks/useDossier";
import {
  formatAnswersForDossier,
  mergeGeneratedDossier,
  type GeneratedDossier,
} from "../lib/dossier";
import { DossierGeneratorPanel } from "../components/DossierGeneratorPanel";
import "../artist-program.css";

export type DossierTab = "generate" | "edit" | "preview";

export function DossierSection({
  intakeId,
  initialTab = "generate",
}: {
  intakeId: string;
  initialTab?: DossierTab;
}) {
  const { artist } = useArtist(intakeId);
  const artistName = artist?.artist_name ?? "";
  const artistGenre = artist?.genre ?? "";
  const { data: saved } = useSuspenseQuery(dossierQuery(intakeId, artistName));
  const { data: answersData } = useSuspenseQuery(answersQuery(intakeId));
  const actions = useDossierActions(intakeId);
  const navigate = useNavigate();

  const [tab, setTab] = useState<DossierTab>(initialTab);
  const [doc, setDoc] = useState<Dossier>(saved.document);
  const [dirty, setDirty] = useState(false);
  const [justGenerated, setJustGenerated] = useState(false);
  const [previewSource, setPreviewSource] = useState<"draft" | "published">("draft");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!dirty) setDoc(saved.document);
  }, [saved.document, dirty]);

  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  const initialAnswers = useMemo(() => formatAnswersForDossier(answersData), [answersData]);

  const switchTab = (next: DossierTab) => {
    setTab(next);
    void navigate({
      to: "/admin/artistas/$intakeId/dossie",
      params: { intakeId },
      search: { tab: next },
      replace: true,
    });
  };

  const updateField = <K extends keyof Dossier>(key: K, value: Dossier[K]) => {
    setDoc((curr) => ({ ...curr, [key]: value }));
    setDirty(true);
  };

  const handleGenerated = (generated: GeneratedDossier) => {
    setDoc((curr) => mergeGeneratedDossier(curr, generated, { artistName, genre: artistGenre }));
    setDirty(true);
    setJustGenerated(true);
    setPreviewSource("draft");
    toast.success("Dossiê gerado em rascunho! Revise na prévia ou no editor antes de salvar.");
    switchTab("preview");
  };

  const handleSave = async (publish: boolean) => {
    setActionError("");
    try {
      await actions.save.mutateAsync({
        document: doc,
        publish,
        expectedRevision: saved.revision,
      });
      setDirty(false);
      toast.success(
        publish
          ? "Dossiê publicado para o artista."
          : "Rascunho do dossiê salvo. A versão publicada permanece inalterada.",
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Não foi possível salvar o dossiê.");
    }
  };

  const handleUnpublish = async () => {
    setActionError("");
    try {
      await actions.unpublish.mutateAsync(saved.revision);
      setPreviewSource("draft");
      toast.success("Publicação retirada. O rascunho foi preservado.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Não foi possível retirar a publicação.");
    }
  };

  const handleCoverUpload = async (file: File) => {
    setActionError("");
    try {
      const url = await actions.uploadCover.mutateAsync(file);
      updateField("coverUrl", url);
      toast.success("Capa enviada. Salve o rascunho ou publique para concluir.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Não foi possível enviar a capa.");
    }
  };

  const busy = actions.save.isPending || actions.unpublish.isPending;
  const previewDoc =
    previewSource === "published" && saved.publishedDocument ? saved.publishedDocument : doc;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Modos do dossiê">
          {(
            [
              { id: "generate", label: "Gerar com IA", Icon: Sparkles },
              { id: "edit", label: "Editar dossiê", Icon: FileEdit },
              { id: "preview", label: "Prévia do artista", Icon: Eye },
            ] as const
          ).map(({ id, label, Icon }) => (
            <Button
              key={id}
              type="button"
              size="sm"
              role="tab"
              aria-selected={tab === id}
              variant={tab === id ? "default" : "ghost"}
              onClick={() => switchTab(id)}
            >
              <Icon size={15} className="mr-1.5" />
              {label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {dirty
              ? "Alterações não salvas"
              : saved.publishedAt
                ? `Publicado · rev. ${saved.revision}`
                : saved.exists
                  ? `Rascunho · rev. ${saved.revision}`
                  : "Ainda não salvo"}
          </span>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => void handleSave(false)}
          >
            <Save size={15} className="mr-1.5" />
            {actions.save.isPending ? "Salvando…" : "Salvar rascunho"}
          </Button>
          <Button type="button" size="sm" disabled={busy} onClick={() => void handleSave(true)}>
            <Globe size={15} className="mr-1.5" />
            Publicar
          </Button>
          {saved.publishedAt && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => void handleUnpublish()}
            >
              <Undo2 size={15} className="mr-1.5" />
              Despublicar
            </Button>
          )}
        </div>
      </div>

      {actionError && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {actionError}
        </p>
      )}

      {tab === "generate" && (
        <DossierGeneratorPanel
          key={intakeId}
          intakeId={intakeId}
          initialAnswers={initialAnswers}
          hasGenerated={justGenerated || saved.exists}
          onGenerated={handleGenerated}
          onOpenPreview={() => switchTab("preview")}
          onOpenEditor={() => switchTab("edit")}
        />
      )}

      {tab === "edit" && (
        <div className="unk-program-surface">
          <DossierEditor
            value={doc}
            onChange={updateField}
            onCoverUpload={handleCoverUpload}
            coverUploading={actions.uploadCover.isPending}
          />
        </div>
      )}

      {tab === "preview" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/70 px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              Visualização exata do documento de marca como o artista vê no portal.
            </span>
            {saved.publishedDocument && (
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant={previewSource === "draft" ? "secondary" : "ghost"}
                  onClick={() => setPreviewSource("draft")}
                >
                  Rascunho atual
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={previewSource === "published" ? "secondary" : "ghost"}
                  onClick={() => setPreviewSource("published")}
                >
                  Versão publicada
                </Button>
              </div>
            )}
          </div>
          <BrandDossier document={previewDoc} />
        </section>
      )}
    </div>
  );
}
